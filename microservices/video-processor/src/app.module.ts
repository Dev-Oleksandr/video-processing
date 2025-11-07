import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { VideoController } from './video.controller';
import { FFmpegService } from './services/ffmpeg.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [VideoController],
  providers: [FFmpegService],
})
export class AppModule {}
