import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqp from 'amqplib';

export type Operation = 'CREATE' | 'UPDATE' | 'DELETE';

@Injectable()
export class RabbitmqService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitmqService.name);
  private connection: amqp.ChannelModel;
  private channel: amqp.Channel;
  private queue: string;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    const host = this.config.get<string>('RABBITMQ_HOST', 'localhost');
    const port = parseInt(this.config.get<string>('RABBITMQ_PORT', '5672'), 10);
    this.queue = this.config.get<string>('RABBITMQ_QUEUE', 'plan_queue');

    this.connection = await amqp.connect(`amqp://${host}:${port}`);
    this.channel = await this.connection.createChannel();
    // durable queue — survives broker restarts, matches the Python consumer
    await this.channel.assertQueue(this.queue, { durable: true });
    this.logger.log(`Connected to RabbitMQ, queue: ${this.queue}`);
  }

  /**
   * Publish a change event. Message shape is identical to the Python producer:
   * { operation: "CREATE" | "UPDATE" | "DELETE", data: {...} }
   * so the existing Python consumer drains it unchanged.
   */
  publish(operation: Operation, data: Record<string, any>): void {
    const body = Buffer.from(JSON.stringify({ operation, data }));
    this.channel.sendToQueue(this.queue, body, { persistent: true });
    this.logger.log(`Published ${operation} message to queue`);
  }

  async onModuleDestroy(): Promise<void> {
    await this.channel?.close();
    await this.connection?.close();
  }
}
