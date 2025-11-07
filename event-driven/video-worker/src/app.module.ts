import { Module } from '@nestjs/common';
import { KafkaConsumerService } from './kafka/kafka-consumer.service';
import { FFmpegService } from './services/ffmpeg.service';

@Module({
  providers: [KafkaConsumerService, FFmpegService],
})
export class AppModule {}
