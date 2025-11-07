import { Injectable, Logger } from '@nestjs/common';
import * as ffmpeg from 'fluent-ffmpeg';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const statAsync = promisify(fs.stat);

export interface VideoMetadata {
  duration: number;
  resolution: string;
  format: string;
  codec: string;
  bitrate: number;
}

export interface IFFmpegService {
  extractAudio(videoPath: string, outputPath: string): Promise<string>;
  compressVideo(videoPath: string, outputPath: string): Promise<string>;
  getVideoMetadata(videoPath: string): Promise<VideoMetadata>;
}

@Injectable()
export class FFmpegService implements IFFmpegService {
  private readonly logger = new Logger(FFmpegService.name);

  async extractAudio(videoPath: string, outputPath: string): Promise<string> {
    this.logger.log(`Extracting audio from ${videoPath}`);

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .output(outputPath)
        .audioCodec('libmp3lame')
        .audioBitrate('192k')
        .noVideo()
        .on('end', () => {
          this.logger.log(`Audio extracted successfully: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          this.logger.error(`Error extracting audio: ${err.message}`);
          reject(err);
        })
        .on('progress', (progress) => {
          this.logger.debug(`Processing: ${progress.percent?.toFixed(2)}% done`);
        })
        .run();
    });
  }

  async compressVideo(videoPath: string, outputPath: string): Promise<string> {
    this.logger.log(`Compressing video: ${videoPath}`);

    return new Promise((resolve, reject) => {
      ffmpeg(videoPath)
        .output(outputPath)
        .videoCodec('libx264')
        .videoBitrate('1000k')
        .audioCodec('aac')
        .audioBitrate('128k')
        .size('1280x720')
        .outputOptions(['-preset fast', '-crf 23'])
        .on('end', () => {
          this.logger.log(`Video compressed successfully: ${outputPath}`);
          resolve(outputPath);
        })
        .on('error', (err) => {
          this.logger.error(`Error compressing video: ${err.message}`);
          reject(err);
        })
        .on('progress', (progress) => {
          this.logger.debug(`Compression: ${progress.percent?.toFixed(2)}% done`);
        })
        .run();
    });
  }

  async getVideoMetadata(videoPath: string): Promise<VideoMetadata> {
    this.logger.log(`Getting metadata for: ${videoPath}`);

    return new Promise((resolve, reject) => {
      ffmpeg.ffprobe(videoPath, (err, metadata) => {
        if (err) {
          this.logger.error(`Error getting metadata: ${err.message}`);
          return reject(err);
        }

        const videoStream = metadata.streams.find((s) => s.codec_type === 'video');

        if (!videoStream) {
          return reject(new Error('No video stream found'));
        }

        const result: VideoMetadata = {
          duration: metadata.format.duration || 0,
          resolution: `${videoStream.width}x${videoStream.height}`,
          format: metadata.format.format_name || 'unknown',
          codec: videoStream.codec_name || 'unknown',
          bitrate: metadata.format.bit_rate || 0,
        };

        this.logger.log(`Metadata retrieved: ${JSON.stringify(result)}`);
        resolve(result);
      });
    });
  }
}
