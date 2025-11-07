import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import { promisify } from 'util';

const mkdirAsync = promisify(fs.mkdir);
const unlinkAsync = promisify(fs.unlink);
const existsAsync = promisify(fs.exists);

export interface IStorageService {
  ensureDirectory(dirPath: string): Promise<void>;
  deleteFile(filePath: string): Promise<void>;
  generateOutputPath(filename: string, suffix: string, extension: string): string;
}

@Injectable()
export class StorageService implements IStorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly outputDir = process.env.OUTPUT_DIR || './outputs';
  private readonly uploadDir = process.env.UPLOAD_DIR || './uploads';

  constructor() {
    this.initializeDirectories();
  }

  private async initializeDirectories() {
    await this.ensureDirectory(this.uploadDir);
    await this.ensureDirectory(this.outputDir);
  }

  async ensureDirectory(dirPath: string): Promise<void> {
    try {
      if (!fs.existsSync(dirPath)) {
        await mkdirAsync(dirPath, { recursive: true });
        this.logger.log(`Directory created: ${dirPath}`);
      }
    } catch (error) {
      this.logger.error(`Failed to create directory ${dirPath}: ${error.message}`);
      throw error;
    }
  }

  async deleteFile(filePath: string): Promise<void> {
    try {
      if (fs.existsSync(filePath)) {
        await unlinkAsync(filePath);
        this.logger.log(`File deleted: ${filePath}`);
      }
    } catch (error) {
      this.logger.warn(`Failed to delete file ${filePath}: ${error.message}`);
    }
  }

  generateOutputPath(filename: string, suffix: string, extension: string): string {
    const baseName = path.parse(filename).name;
    const outputFilename = `${baseName}_${suffix}${extension}`;
    return path.join(this.outputDir, outputFilename);
  }

  getUploadPath(filename: string): string {
    return path.join(this.uploadDir, filename);
  }

  getOutputDir(): string {
    return this.outputDir;
  }

  async cleanupTempFiles(filePaths: string[]): Promise<void> {
    for (const filePath of filePaths) {
      await this.deleteFile(filePath);
    }
  }
}
