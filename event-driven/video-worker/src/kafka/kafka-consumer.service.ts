import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Kafka, Consumer, Producer } from 'kafkajs';
import { FFmpegService } from '../services/ffmpeg.service';
import * as path from 'path';

@Injectable()
export class KafkaConsumerService implements OnModuleInit {
  private readonly logger = new Logger(KafkaConsumerService.name);
  private kafka: Kafka;
  private consumer: Consumer;
  private producer: Producer;

  constructor(private readonly ffmpegService: FFmpegService) {
    this.kafka = new Kafka({
      clientId: 'video-worker',
      brokers: (process.env.KAFKA_BROKERS || 'localhost:9092').split(','),
    });
    this.consumer = this.kafka.consumer({ groupId: 'video-processing-group' });
    this.producer = this.kafka.producer();
  }

  async onModuleInit() {
    await this.consumer.connect();
    await this.producer.connect();
    this.logger.log('Kafka connected');
  }

  async consume() {
    await this.consumer.subscribe({ topic: 'video.uploaded', fromBeginning: false });
    await this.consumer.run({
      eachMessage: async ({ message }) => {
        const event = JSON.parse(message.value.toString());
        this.logger.log(`Processing video for job ${event.jobId}`);
        try {
          await this.publishEvent('video.processing.started', event.jobId, { jobId: event.jobId, stage: 'Video processing', progress: 10 });
          const metadata = await this.ffmpegService.getVideoMetadata(event.filePath);
          const outputDir = process.env.OUTPUT_DIR || './outputs';
          const baseName = path.parse(event.filename).name;
          const compressedVideoPath = path.join(outputDir, `${baseName}_compressed.mp4`);
          const audioPath = path.join(outputDir, `${baseName}_audio.mp3`);

          await this.publishEvent('video.processing.started', event.jobId, { stage: 'Compressing', progress: 30 });
          await this.ffmpegService.compressVideo(event.filePath, compressedVideoPath);

          await this.publishEvent('video.processing.started', event.jobId, { stage: 'Extracting audio', progress: 50 });
          await this.ffmpegService.extractAudio(event.filePath, audioPath);

          await this.publishEvent('video.processed', event.jobId, {
            jobId: event.jobId,
            compressedVideoPath,
            audioPath,
            metadata: { duration: metadata.duration, resolution: metadata.resolution, format: metadata.format },
          });
        } catch (error) {
          this.logger.error(`Error: ${error.message}`);
          await this.publishEvent('video.processing.failed', event.jobId, { jobId: event.jobId, error: error.message });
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

  async onModuleDestroy() {
    await this.consumer.disconnect();
    await this.producer.disconnect();
  }
}
