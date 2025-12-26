import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions } from '@nestjs/microservices';
import { GCPubSubServer } from 'nestjs-google-pubsub-microservice';

import { AppModule } from './app.module';
import { GoogleCloudPubSubServer } from './gcp-server.strategy';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.connectMicroservice<MicroserviceOptions>({
    // strategy: new GCPubSubServer({
    //   subscription: 'subscription_raw_telemetry',
    //   client: {
    //     projectId: 'formal-cabinet-479320-b4',
    //     keyFilename: 'formal-cabinet-479320-b4-4f848233c055.json',
    //   },
    // }),

    strategy: new GoogleCloudPubSubServer({
      projectId: 'formal-cabinet-479320-b4',
      subscriptions: ['send_messages-sub'],
      keyFilename: 'formal-cabinet-479320-b4-4f848233c055.json',
      maxMessages: 10,
      ackDeadline: 60,
    }),
  });

  await app.startAllMicroservices();
  await app.listen(process.env.PORT ?? 4000);
}
bootstrap();
