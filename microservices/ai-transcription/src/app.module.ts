import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AIController } from './ai.controller';
import { WhisperService } from './services/whisper.service';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true })],
  controllers: [AIController],
  providers: [WhisperService],
})
export class AppModule {}
