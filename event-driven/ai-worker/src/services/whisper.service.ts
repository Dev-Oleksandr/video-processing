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
      await execAsync(`whisperx "${audioPath}" --model base --output_dir "${outputDir}" --output_format json --language uk`);
      const jsonPath = path.join(outputDir, `${baseName}.json`);
      const data = JSON.parse(fs.readFileSync(jsonPath, 'utf-8'));
      return {
        text: data.segments?.map((s: any) => s.text).join(' ').trim() || '',
        language: 'uk',
        segments: data.segments || [],
      };
    } catch (error) {
      return { text: 'Failed', language: 'unknown', segments: [] };
    }
  }
}
