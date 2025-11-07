import { Injectable, Inject, Logger, NotFoundException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { v4 as uuidv4 } from 'uuid';
import { firstValueFrom } from 'rxjs';

@Injectable()
export class VideoService {
  private readonly logger = new Logger(VideoService.name);
  private jobStatuses = new Map();
  private jobResults = new Map();

  constructor(
    @Inject('VIDEO_SERVICE') private videoClient: ClientProxy,
    @Inject('AI_SERVICE') private aiClient: ClientProxy,
  ) {}

  async initiateVideoProcessing(filename: string, filePath: string) {
    const jobId = uuidv4();
    this.jobStatuses.set(jobId, { jobId, status: 'pending', stage: 'Video processing', progress: 0 });
    this.processVideoWorkflow(jobId, filename, filePath).catch((error) => {
      this.logger.error(`Error in workflow for job ${jobId}: ${error.message}`);
      this.jobStatuses.set(jobId, { jobId, status: 'failed', stage: 'Error', progress: 0, error: error.message });
    });
    return { jobId };
  }

  private async processVideoWorkflow(jobId: string, filename: string, filePath: string) {
    try {
      this.updateJobStatus(jobId, 'processing', 'Video processing', 20);
      const videoResult = await firstValueFrom(this.videoClient.send('process_video', { jobId, filename, filePath }));
      this.logger.log(`Video processed for job ${jobId}`);

      this.updateJobStatus(jobId, 'processing', 'AI transcription', 60);
      const transcriptionResult = await firstValueFrom(this.aiClient.send('transcribe_audio', { jobId, audioPath: videoResult.audioPath }));
      this.logger.log(`Transcription completed for job ${jobId}`);

      this.updateJobStatus(jobId, 'processing', 'Saving results', 90);
      const finalResult = {
        jobId,
        videoPath: videoResult.compressedVideoPath,
        audioPath: videoResult.audioPath,
        transcription: transcriptionResult.transcription,
        metadata: videoResult.metadata,
      };
      this.jobResults.set(jobId, finalResult);
      this.updateJobStatus(jobId, 'completed', 'Completed', 100);
      this.logger.log(`Job ${jobId} completed successfully`);
    } catch (error) {
      throw error;
    }
  }

  private updateJobStatus(jobId: string, status: string, stage: string, progress: number) {
    this.jobStatuses.set(jobId, { jobId, status, stage, progress });
  }

  async getJobStatus(jobId: string) {
    const status = this.jobStatuses.get(jobId);
    if (!status) throw new NotFoundException(`Job ${jobId} not found`);
    return status;
  }

  async getJobResult(jobId: string) {
    const result = this.jobResults.get(jobId);
    if (!result) throw new NotFoundException(`Result for job ${jobId} not found or not ready yet`);
    return result;
  }
}
