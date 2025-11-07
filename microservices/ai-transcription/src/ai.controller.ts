import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WhisperService } from './services/whisper.service';

@Controller()
export class AIController {
  private readonly logger = new Logger(AIController.name);

  constructor(private readonly whisperService: WhisperService) {}

  @MessagePattern('transcribe_audio')
  async transcribeAudio(@Payload() data: any) {
    const { jobId, audioPath } = data;
    this.logger.log(`Starting transcription for job ${jobId}`);

    try {
      const result = await this.whisperService.transcribe(audioPath);
      return {
        jobId,
        transcription: result.text,
        language: result.language,
        segments: result.segments,
      };
    } catch (error) {
      this.logger.error(`Error transcribing audio for job ${jobId}: ${error.message}`);
      throw error;
    }
  }
}
