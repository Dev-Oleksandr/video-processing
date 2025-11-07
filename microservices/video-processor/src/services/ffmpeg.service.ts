import { Injectable, Logger } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';

@Injectable()
export class FFmpegService {
  private readonly logger = new Logger(FFmpegService.name);

  async extractAudio(videoPath: string, outputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .output(outputPath)
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .noVideo()
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  async compressVideo(videoPath: string, outputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .output(outputPath)
        .videoCodec('libx264')
        .videoBitrate('1000k')
        .audioCodec('aac')
        .size('1280x720')
        .on('end', () => resolve(outputPath))
        .on('error', reject)
        .run();
    });
  }

  async getVideoMetadata(videoPath: string): Promise<any> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) return reject(err);
        const videoStream = metadata.streams.find((s) => s.codec_type === 'video');
        if (!videoStream) return reject(new Error('No video stream found'));
        resolve({
          duration: metadata.format.duration || 0,
          resolution: `${videoStream.width}x${videoStream.height}`,
          format: metadata.format.format_name || 'unknown',
        });
      });
    });
  }
}
