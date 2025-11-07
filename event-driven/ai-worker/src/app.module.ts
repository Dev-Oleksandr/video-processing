import { Module } from '@nestjs/common';
import { AIConsumerService } from './kafka/ai-consumer.service';
import { WhisperService } from './services/whisper.service';

@Module({
  providers: [AIConsumerService, WhisperService],
})
export class AppModule {}
