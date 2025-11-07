import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { Logger } from '@nestjs/common';
import { EventProcessorService } from './event-processor.service';

async function bootstrap() {
  const logger = new Logger('EventProcessor');
  const app = await NestFactory.create(AppModule);
  const processor = app.get(EventProcessorService);
  await processor.consume();
  logger.log('Event Processor started');
}
bootstrap();
