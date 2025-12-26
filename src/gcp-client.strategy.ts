import { PubSub, ClientConfig } from '@google-cloud/pubsub';
import { Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';

export interface PubSubClientOptions {
  projectId: string;
  keyFilename?: string;
}

export interface SendToTopicParams {
  pattern: string;
  topicName: string;
  data: unknown;
}

export class GoogleCloudPubSubClient extends ClientProxy {
  private logger: Logger = new Logger(GoogleCloudPubSubClient.name);
  private pubsubClient: PubSub;

  constructor(options: PubSubClientOptions) {
    super();

    const config: ClientConfig = {
      projectId: options.projectId,
    };

    if (options.keyFilename) {
      config.keyFilename = options.keyFilename;
    }

    this.pubsubClient = new PubSub(config);
  }

  async sendToTopic(params: SendToTopicParams) {
    const topic = this.pubsubClient.topic(params.topicName);
    const bufferData = Buffer.from(
      JSON.stringify({ pattern: params.pattern, data: params.data }),
    );

    this.logger.log(`Sending message directly to topic: ${params.topicName}`);
    await topic.publishMessage({ data: bufferData });
  }

  public publish(): () => void {
    throw new Error('Method not implemented');
  }

  async dispatchEvent<T>(): Promise<T> {
    throw new Error('Method not implemented');
  }

  unwrap<T = never>(): T {
    throw new Error('Method not implemented');
  }

  async connect(): Promise<void> {}

  async close(): Promise<void> {
    await this.pubsubClient.close();
  }
}
