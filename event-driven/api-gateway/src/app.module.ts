import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { VideoController } from './video/video.controller';
import { VideoService } from './video/video.service';
import { KafkaProducerService } from './kafka/kafka-producer.service';
import { RedisService } from './redis/redis.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [VideoController],
  providers: [VideoService, KafkaProducerService, RedisService],
})
export class AppModule {}
