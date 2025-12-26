import { Controller, Get, Inject } from '@nestjs/common';
import { Ctx, MessagePattern, Payload } from '@nestjs/microservices';
import { PubSubContext } from './gcp-server.strategy';
import { GoogleCloudPubSubClient } from './gcp-client.strategy';
import { WhatsappService } from './whatsapp.service';

export interface MessagesDTO {
  message: string;
  messageTemplateId: string;
  phoneNumber: string;
}

export interface UserNotificationDto {
  id: string;
}

export enum TypeNotificationDto {
  ALERT = 'ALERT',
  STOP = 'STOP',
}

export enum TypeAlert {
  HARVESTER_LOW_SPEED = 'HARVESTER_LOW_SPEED',
}

export interface AlertNotificationDto {
  workflowId: string;
  type: TypeNotificationDto.ALERT;
  alert: {
    type: TypeAlert;
    metricId: string;
    ruleId: string;
    assetId: string;
    assetSnapshotId: string;
  };
  users: UserNotificationDto[];
}

export enum TypeStop {
  INITIAL = 'INITIAL',
}

export interface StopNotificationDto {
  workflowId: string;
  type: TypeNotificationDto.STOP;
  stop: {
    type: TypeStop;
    stopId: string;
  };
  users: UserNotificationDto[];
}

export type NotificationDto = AlertNotificationDto | StopNotificationDto;

@Controller()
export class AppController {
  constructor(
    @Inject('PUBSUB_CLIENT')
    private readonly pubSubClient: GoogleCloudPubSubClient,
    @Inject()
    private readonly whatsappService: WhatsappService,
  ) {
    this.pubSubClient.connect();
  }

  @Get()
  async getHello() {
    const obj = {
      id: '00fef834-0e88-462c-95cf-2cb83323eb46',
      title: 'Moenda Parada',
      description: 'RPM igual a 0 por mais de 2 minutos.',
      ruleId: 'K9axPz48RSkvaQJJKpTn',
      assetSnapshotId: 'EMzbkRRJtAkbhljqyYnR',
      operatorId: 'Y6xEXHcEXjZHBliq1R3O',
      assetId: 'igRrPkMJkLUlF1f9UidL',
      metricId: 'mNXyHX8dZidHQz0u4yrv',
      createdAt: new Date(),
      assetIsOnExpectedValue: false,
    };

    this.pubSubClient.sendToTopic({
      pattern: 'new_alert',
      topicName: 'raw_telemetry',
      data: obj,
    });

    return {
      message: 'Hello World',
    };
  }

  @Get('/stop')
  async getStop() {
    const notificationDto: NotificationDto = {
      workflowId: '1c39ed02-b9b6-4a83-ad6c-d8c20e561c84',
      type: TypeNotificationDto.STOP,
      stop: {
        stopId: 'e2d4cdfb-f317-4fe0-8268-80c72bcefda3',
        type: TypeStop.INITIAL,
      },
      users: [{ id: 'txbZGvfgnv5WkvdAQCqr' }],
    };

    this.pubSubClient.sendToTopic({
      pattern: 'new_notification',
      topicName: 'send_notification',
      data: notificationDto,
    });

    return {
      message: 'Hello World',
    };
  }

  @MessagePattern('new_messages')
  async handleNewEvent(
    @Payload() data: MessagesDTO[],
    @Ctx() context: PubSubContext,
  ) {
    for (const notification of data) {
      await this.whatsappService.sendMessage(notification.message);
    }
  }
}
