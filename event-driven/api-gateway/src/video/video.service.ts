import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { KafkaProducerService } from '../kafka/kafka-producer.service';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class VideoService {
  private readonly logger = new Logger(VideoService.name);

  constructor(
    private readonly kafkaProducer: KafkaProducerService,
    private readonly redisService: RedisService,
  ) {}

  async initiateVideoProcessing(filename: string, filePath: string) {
    const jobId = uuidv4();
    await this.redisService.setJobState(jobId, { jobId, status: 'pending', stage: 'Queued', progress: 0 });
    await this.kafkaProducer.publishVideoUploadedEvent(jobId, filename, filePath);
    return { jobId };
  }

  async getJobStatus(jobId: string) {
    const state = await this.redisService.getJobState(jobId);
    if (!state) throw new NotFoundException(`Job ${jobId} not found`);
    return state;
  }

  async getJobResult(jobId: string) {
    const state = await this.redisService.getJobState(jobId);
    if (!state) throw new NotFoundException(`Job ${jobId} not found`);
    if (state.status !== 'completed') throw new NotFoundException(`Job ${jobId} not completed`);
    return {
      jobId: state.jobId,
      videoPath: state.videoPath,
      audioPath: state.audioPath,
      transcription: state.transcription,
      metadata: state.metadata,
    };
  }
}
