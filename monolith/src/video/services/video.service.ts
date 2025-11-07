import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bull';
import { Queue, Job } from 'bull';

export interface VideoProcessingData {
  filename: string;
  filePath: string;
}

export interface ProcessingResult {
  videoPath: string;
  audioPath: string;
  transcription: string;
  metadata: {
    duration: number;
    resolution: string;
    format: string;
  };
}

@Injectable()
export class VideoService {
  constructor(
    @InjectQueue('video-processing')
    private videoQueue: Queue<VideoProcessingData>,
  ) {}

  async processVideo(filename: string, filePath: string): Promise<Job<VideoProcessingData>> {
    const job = await this.videoQueue.add(
      'process-video',
      {
        filename,
        filePath,
      },
      {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
        removeOnComplete: false,
        removeOnFail: false,
      },
    );

    return job;
  }

  async getJobStatus(jobId: string) {
    const job = await this.videoQueue.getJob(jobId);

    if (!job) {
      throw new NotFoundException(`Job with ID ${jobId} not found`);
    }

    const state = await job.getState();
    const progress = job.progress();
    const failedReason = job.failedReason;

    return {
      id: job.id,
      state,
      progress,
      failedReason,
      data: job.data,
    };
  }

  async getJobResult(jobId: string): Promise<ProcessingResult> {
    const job = await this.videoQueue.getJob(jobId);

    if (!job) {
      throw new NotFoundException(`Job with ID ${jobId} not found`);
    }

    const state = await job.getState();

    if (state !== 'completed') {
      throw new NotFoundException(`Job ${jobId} is not completed yet. Current state: ${state}`);
    }

    return job.returnvalue;
  }
}
