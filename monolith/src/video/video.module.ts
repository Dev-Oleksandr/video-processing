import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bull';
import { VideoController } from './video.controller';
import { VideoService } from './services/video.service';
import { FFmpegService } from './services/ffmpeg.service';
import { WhisperService } from './services/whisper.service';
import { VideoProcessor } from './processors/video.processor';
import { StorageService } from './services/storage.service';

@Module({
  imports: [
    BullModule.registerQueue({
      name: 'video-processing',
    }),
  ],
  controllers: [VideoController],
  providers: [
    VideoService,
    FFmpegService,
    WhisperService,
    VideoProcessor,
    StorageService,
  ],
})
export class VideoModule {}
