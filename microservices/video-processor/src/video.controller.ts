import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { FFmpegService } from './services/ffmpeg.service';
import * as path from 'path';

@Controller()
export class VideoController {
  private readonly logger = new Logger(VideoController.name);

  constructor(private readonly ffmpegService: FFmpegService) {}

  @MessagePattern('process_video')
  async processVideo(@Payload() data: any) {
    const { jobId, filename, filePath } = data;
    this.logger.log(`Processing video for job ${jobId}: ${filename}`);

    try {
      const metadata = await this.ffmpegService.getVideoMetadata(filePath);
      const outputDir = process.env.OUTPUT_DIR || './outputs';
      const baseName = path.parse(filename).name;
      const compressedVideoPath = path.join(outputDir, `${baseName}_compressed.mp4`);
      const audioPath = path.join(outputDir, `${baseName}_audio.mp3`);

      await this.ffmpegService.compressVideo(filePath, compressedVideoPath);
      await this.ffmpegService.extractAudio(filePath, audioPath);

      return {
        jobId,
        compressedVideoPath,
        audioPath,
        metadata: {
          duration: metadata.duration,
          resolution: metadata.resolution,
          format: metadata.format,
        },
      };
    } catch (error) {
      this.logger.error(`Error processing video for job ${jobId}: ${error.message}`);
      throw error;
    }
  }
}
