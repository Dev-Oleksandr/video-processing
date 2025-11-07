import { Injectable, Logger } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

@Injectable()
export class WhisperService {
  private readonly logger = new Logger(WhisperService.name);

  async transcribe(audioPath: string): Promise<any> {
    try {
      const outputDir = path.dirname(audioPath);
      const baseName = path.basename(audioPath, path.extname(audioPath));
      const command = `whisperx "${audioPath}" --model base --output_dir "${outputDir}" --output_format json --language uk`;

      await execAsync(command, { maxBuffer: 10 * 1024 * 1024 });
      const jsonPath = path.join(outputDir, `${baseName}.json`);

      if (!fs.existsSync(jsonPath)) throw new Error(`Transcription file not found`);

      const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      return {
        text: data.segments?.map((s: any) => s.text).join(' ').trim() || '',
        language: data.language || 'uk',
        segments: data.segments?.map((s: any) => ({ start: s.start, end: s.end, text: s.text.trim() })) || [],
      };
    } catch (error) {
      this.logger.error(`Transcription failed: ${error.message}`);
      return { text: 'Transcription failed', language: 'unknown', segments: [] };
    }
  }
}
