import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ClientsModule } from '@nestjs/microservices';
import { GoogleCloudPubSubClient } from './gcp-client.strategy';
import { WhatsappService } from './whatsapp.service';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'PUBSUB_CLIENT',
        customClass: GoogleCloudPubSubClient,
        options: {
          projectId: 'formal-cabinet-479320-b4',
          keyFilename: 'formal-cabinet-479320-b4-4f848233c055.json',
        },
      },
    ]),
  ],
  controllers: [AppController],
  exports: [WhatsappService],
  providers: [WhatsappService],
})
export class AppModule {}
