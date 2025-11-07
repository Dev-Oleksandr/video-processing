import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Kafka, Consumer } from 'kafkajs';
import Redis from 'ioredis';

@Injectable()
export class EventProcessorService implements OnModuleInit {
  private readonly logger = new Logger(EventProcessorService.name);
  private kafka: Kafka;
  private consumer: Consumer;
  private redis: Redis;

  constructor() {
    this.kafka = new Kafka({
      clientId: 'event-processor',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });
    this.consumer = this.kafka.consumer({ groupId: 'event-processor-group' });
    this.redis = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
    });
  }

  async onModuleInit() {
    await this.consumer.connect();
    this.logger.log('Connected to Kafka and Redis');
  }

  async consume() {
    const topics = ['video.processing.started', 'video.processed', 'video.processing.failed', 'ai.processing.started', 'ai.processed', 'ai.processing.failed'];
    await this.consumer.subscribe({ topics, fromBeginning: false });

    await this.consumer.run({
      eachMessage: async ({ topic, message }) => {
        const event = JSON.parse(message.value.toString());
        const currentState = await this.getJobState(event.jobId);
        let updatedState = { ...currentState, updatedAt: new Date().toISOString() };

        switch (topic) {
          case 'video.processing.started':
            updatedState = { ...updatedState, status: 'processing', stage: event.stage || 'Video processing', progress: event.progress || 10 };
            break;
          case 'video.processed':
            updatedState = { ...updatedState, status: 'processing', stage: 'Waiting for AI', progress: 55, videoPath: event.compressedVideoPath, audioPath: event.audioPath, metadata: event.metadata };
            break;
          case 'ai.processing.started':
            updatedState = { ...updatedState, status: 'processing', stage: 'AI transcription', progress: 60 };
            break;
          case 'ai.processed':
            updatedState = { ...updatedState, status: 'completed', stage: 'Completed', progress: 100, transcription: event.transcription, videoPath: event.videoPath, audioPath: event.audioPath, metadata: event.metadata };
            break;
          case 'video.processing.failed':
          case 'ai.processing.failed':
            updatedState = { ...updatedState, status: 'failed', error: event.error };
            break;
        }

        await this.updateJobState(event.jobId, updatedState);
      },
    });
  }

  private async getJobState(jobId: string) {
    const data = await this.redis.get(`job:${jobId}`);
    return data ? JSON.parse(data) : { jobId, status: 'pending', stage: 'Queued', progress: 0, createdAt: new Date().toISOString() };
  }

  private async updateJobState(jobId: string, state: any) {
    await this.redis.set(`job:${jobId}`, JSON.stringify(state), 'EX', 86400);
  }
}
