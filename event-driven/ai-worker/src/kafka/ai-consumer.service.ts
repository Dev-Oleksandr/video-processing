import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Kafka, Consumer, Producer } from 'kafkajs';
import { WhisperService } from '../services/whisper.service';

@Injectable()
export class AIConsumerService implements OnModuleInit {
  private readonly logger = new Logger(AIConsumerService.name);
  private kafka: Kafka;
  private consumer: Consumer;
  private producer: Producer;

  constructor(private readonly whisperService: WhisperService) {
    this.kafka = new Kafka({
      clientId: 'ai-worker',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });
    this.consumer = this.kafka.consumer({ groupId: 'ai-processing-group' });
    this.producer = this.kafka.producer();
  }

  async onModuleInit() {
    await this.consumer.connect();
    await this.producer.connect();
  }

  async consume() {
    await this.consumer.subscribe({ topic: 'video.processed', fromBeginning: false });
    await this.consumer.run({
      eachMessage: async ({ message }) => {
        const event = JSON.parse(message.value.toString());
        this.logger.log(`AI processing for job ${event.jobId}`);
        try {
          await this.publishEvent('ai.processing.started', event.jobId, { jobId: event.jobId, stage: 'AI transcription', progress: 60 });
          const result = await this.whisperService.transcribe(event.audioPath);
          await this.publishEvent('ai.processed', event.jobId, {
            jobId: event.jobId,
            transcription: result.text,
            language: result.language,
            segments: result.segments,
            videoPath: event.compressedVideoPath,
            audioPath: event.audioPath,
            metadata: event.metadata,
          });
        } catch (error) {
          await this.publishEvent('ai.processing.failed', event.jobId, { jobId: event.jobId, error: error.message });
        }
      },
    });
  }

  private async publishEvent(topic: string, key: string, data: any) {
    await this.producer.send({
      topic,
      messages: [{ key, value: JSON.stringify({ ...data, timestamp: new Date().toISOString() }) }],
    });
  }
}
