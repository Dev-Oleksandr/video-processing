import { Injectable } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';

@Injectable()
export class FFmpegService {
  async extractAudio(videoPath: string, outputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath).output(outputPath).audioCodec('libmp3lame').noVideo()
        .on('end', () => resolve(outputPath)).on('error', reject).run();
    });
  }

  async compressVideo(videoPath: string, outputPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      ffmpeg(videoPath).output(outputPath).videoCodec('libx264').size('1280x720')
        .on('end', () => resolve(outputPath)).on('error', reject).run();
    });
  }

  async getVideoMetadata(videoPath: string): Promise<any> {
    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) return reject(err);
        const vs = metadata.streams.find((s) => s.codec_type === 'video');
        resolve({
          duration: metadata.format.duration || 0,
          resolution: `${vs.width}x${vs.height}`,
          format: metadata.format.format_name || 'unknown',
        });
      });
    });
  }
}
