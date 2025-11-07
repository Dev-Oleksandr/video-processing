import { Processor, Process } from '@nestjs/bull';
import { Logger } from '@nestjs/common';
import { Job } from 'bull';
import { FFmpegService } from '../services/ffmpeg.service';
import { WhisperService } from '../services/whisper.service';
import { StorageService } from '../services/storage.service';
import { VideoProcessingData, ProcessingResult } from '../services/video.service';
import * as path from 'path';

@Processor('video-processing')
export class VideoProcessor {
  private readonly logger = new Logger(VideoProcessor.name);

  constructor(
    private readonly ffmpegService: FFmpegService,
    private readonly whisperService: WhisperService,
    private readonly storageService: StorageService,
  ) {}

  @Process('process-video')
  async handleVideoProcessing(job: Job<VideoProcessingData>): Promise<ProcessingResult> {
    const { filename, filePath } = job.data;

    this.logger.log(`Processing video: ${filename}`);

    try {
      await job.progress(10);
      const metadata = await this.ffmpegService.getVideoMetadata(filePath);
      this.logger.log(`Video metadata: ${JSON.stringify(metadata)}`);

      await job.progress(30);
      const compressedVideoPath = this.storageService.generateOutputPath(
        filename,
        'compressed',
        '.mp4',
      );
      await this.ffmpegService.compressVideo(filePath, compressedVideoPath);
      this.logger.log(`Video compressed: ${compressedVideoPath}`);

      await job.progress(50);
      const audioPath = this.storageService.generateOutputPath(filename, 'audio', '.mp3');
      await this.ffmpegService.extractAudio(filePath, audioPath);
      this.logger.log(`Audio extracted: ${audioPath}`);

      await job.progress(80);
      const transcription = await this.whisperService.transcribe(audioPath);
      this.logger.log(
        `Transcription completed. Language: ${transcription.language}, Segments: ${transcription.segments.length}`,
      );

      await job.progress(100);

      const result: ProcessingResult = {
        videoPath: compressedVideoPath,
        audioPath: audioPath,
        transcription: transcription.text,
        metadata: {
          duration: metadata.duration,
          resolution: metadata.resolution,
          format: metadata.format,
        },
      };

      this.logger.log(`Video processing completed for: ${filename}`);

      return result;
    } catch (error) {
      this.logger.error(`Error processing video ${filename}: ${error.message}`, error.stack);
      throw error;
    }
  }
}
