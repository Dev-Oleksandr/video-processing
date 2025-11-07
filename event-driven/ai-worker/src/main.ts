import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { AIConsumerService } from './kafka/ai-consumer.service';

async function bootstrap() {
  const logger = new Logger('AIWorker');
  const app = await NestFactory.create(AppModule);
  const consumer = app.get(AIConsumerService);
  await consumer.consume();
  logger.log('AI Worker started');
}
bootstrap();
