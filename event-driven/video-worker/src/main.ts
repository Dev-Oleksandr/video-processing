import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { KafkaConsumerService } from './kafka/kafka-consumer.service';

async function bootstrap() {
  const logger = new Logger('VideoWorker');
  const app = await NestFactory.create(AppModule);
  const consumer = app.get(KafkaConsumerService);
  await consumer.consume();
  logger.log('Video Worker started');
}
bootstrap();
