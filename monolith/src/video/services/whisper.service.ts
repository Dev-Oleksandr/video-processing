import { Injectable, Logger } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

export interface TranscriptionResult {
  text: string;
  language: string;
  segments: Array<{
    start: number;
    end: number;
    text: string;
  }>;
}

export interface IWhisperService {
  transcribe(audioPath: string): Promise<TranscriptionResult>;
}

@Injectable()
export class WhisperService implements IWhisperService {
  private readonly logger = new Logger(WhisperService.name);
  private readonly modelSize = 'base';

  async transcribe(audioPath: string): Promise<TranscriptionResult> {
    this.logger.log(`Starting transcription for: ${audioPath}`);

    try {
      const outputDir = path.dirname(audioPath);
      const baseName = path.basename(audioPath, path.extname(audioPath));

      const command = `whisperx "${audioPath}" \
        --model ${this.modelSize} \
        --output_dir "${outputDir}" \
        --output_format json \
        --language uk \
        --compute_type int8`;

      this.logger.debug(`Executing command: ${command}`);

      const { stdout, stderr } = await execAsync(command, {
        maxBuffer: 10 * 1024 * 1024,
      });

      if (stderr) {
        this.logger.warn(`WhisperX stderr: ${stderr}`);
      }

      const jsonPath = path.join(outputDir, `${baseName}.json`);

      if (!fs.existsSync(jsonPath)) {
        throw new Error(`Transcription file not found: ${jsonPath}`);
      }

      const transcriptionData = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));

      const result: TranscriptionResult = {
        text: transcriptionData.segments
          ?.map((s: any) => s.text)
          .join(' ')
          .trim() || '',
        language: transcriptionData.language || 'uk',
        segments:
          transcriptionData.segments?.map((s: any) => ({
            start: s.start,
            end: s.end,
            text: s.text.trim(),
          })) || [],
      };

      this.logger.log(`Transcription completed. Text length: ${result.text.length} characters`);

      return result;
    } catch (error) {
      this.logger.error(`Transcription failed: ${error.message}`);

      return {
        text: 'Transcription failed',
        language: 'unknown',
        segments: [],
      };
    }
  }
}
