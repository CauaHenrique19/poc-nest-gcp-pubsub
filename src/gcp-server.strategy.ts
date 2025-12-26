import { CustomTransportStrategy, Server } from '@nestjs/microservices';
import {
  PubSub,
  Subscription,
  Message,
  ClientConfig,
} from '@google-cloud/pubsub';

export interface PubSubServerOptions {
  projectId: string;
  subscriptions: string[];
  keyFilename?: string;
  maxMessages?: number;
  ackDeadline?: number;
}

export interface PubSubContext {
  subscriptionName: string;
  messageId: string;
  publishTime: Date;
  attributes: Record<string, string>;
  pattern: string;
}

export class GoogleCloudPubSubServer
  extends Server
  implements CustomTransportStrategy
{
  private pubsubClient: PubSub;
  private subscriptionInstances: Map<string, Subscription> = new Map();
  private options: PubSubServerOptions;

  constructor(options: PubSubServerOptions) {
    super();
    this.options = options;
    this.initializePubSubClient();
  }

  private initializePubSubClient(): void {
    const config: ClientConfig = {
      projectId: this.options.projectId,
    };

    if (this.options.keyFilename) {
      config.keyFilename = this.options.keyFilename;
    }

    this.pubsubClient = new PubSub(config);
  }

  async listen(callback: () => void): Promise<void> {
    try {
      await this.bindSubscriptions();
      callback();
    } catch (error) {
      this.logger.error('Failed to start Pub/Sub server', error);
      throw error;
    }
  }

  private async bindSubscriptions(): Promise<void> {
    const subscriptions = this.options.subscriptions || [];

    for (const subscriptionName of subscriptions) {
      await this.bindSubscription(subscriptionName);
    }
  }

  private async bindSubscription(subscriptionName: string): Promise<void> {
    try {
      const subscription = this.pubsubClient.subscription(subscriptionName, {
        flowControl: {
          maxMessages: this.options.maxMessages || 10,
        },
        ackDeadline: this.options.ackDeadline || 60,
      });

      const [exists] = await subscription.exists();
      if (!exists) {
        this.logger.warn(
          `Subscription ${subscriptionName} does not exist. Skipping...`,
        );
        return;
      }

      subscription.on('message', (message: Message) => {
        this.handleMessage(message, subscriptionName);
      });

      subscription.on('error', (error: Error) => {
        this.logger.error(`Error in subscription ${subscriptionName}:`, error);
      });

      this.subscriptionInstances.set(subscriptionName, subscription);
      this.logger.log(`Listening to subscription: ${subscriptionName}`);
    } catch (error) {
      this.logger.error(
        `Failed to bind subscription ${subscriptionName}`,
        error,
      );
      throw error;
    }
  }

  private async handleMessage(
    message: Message,
    subscriptionName: string,
  ): Promise<void> {
    try {
      const rawMessageData = message.data.toString();
      const parsedData = JSON.parse(rawMessageData);
      const { data } = parsedData;

      const finalPattern = parsedData?.pattern || subscriptionName;

      const context: PubSubContext = {
        subscriptionName,
        messageId: message.id,
        publishTime: message.publishTime,
        attributes: message.attributes,
        pattern: finalPattern,
      };

      const handler = this.getHandlerByPattern(finalPattern);

      if (!handler) {
        this.logger.warn(`No handler found for pattern: ${finalPattern}`);
        message.nack();
        return;
      }

      await handler(data, context);
      message.ack();
      this.logger.log(`Message ${message.id} processed successfully`);
    } catch (error) {
      this.logger.error('Error processing message:', error);
      message.nack();
    }
  }

  async close(): Promise<void> {
    this.logger.log('Closing Pub/Sub subscriptions...');

    for (const [name, subscription] of this.subscriptionInstances) {
      try {
        await subscription.close();
        this.logger.log(`Subscription ${name} closed`);
      } catch (error) {
        this.logger.error(`Error closing subscription ${name}:`, error);
      }
    }

    this.subscriptionInstances.clear();
    await this.pubsubClient.close();
  }

  on() {
    throw new Error('Method not implemented.');
  }

  unwrap<T = never>(): T {
    throw new Error('Method not implemented.');
  }
}
