import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Kafka, Producer } from 'kafkajs';

@Injectable()
export class KafkaProducerService implements OnModuleInit {
  private readonly logger = new Logger(KafkaProducerService.name);
  private kafka: Kafka;
  private producer: Producer;

  constructor() {
    this.kafka = new Kafka({
      clientId: 'api-gateway',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });
    this.producer = this.kafka.producer();
  }

  async onModuleInit() {
    await this.producer.connect();
    this.logger.log('Kafka Producer connected');
  }

  async publishVideoUploadedEvent(jobId: string, filename: string, filePath: string) {
    await this.producer.send({
      topic: 'video.uploaded',
      messages: [{
        key: jobId,
        value: JSON.stringify({ jobId, filename, filePath, timestamp: new Date().toISOString() }),
      }],
    });
  }

  async onModuleDestroy() {
    await this.producer.disconnect();
  }
}
