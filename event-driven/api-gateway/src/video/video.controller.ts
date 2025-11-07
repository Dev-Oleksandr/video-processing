import { Controller, Post, Get, UseInterceptors, UploadedFile, Param, HttpException, HttpStatus } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import { extname } from 'path';
import { VideoService } from './video.service';

@Controller('video')
export class VideoController {
  constructor(private readonly videoService: VideoService) {}

  @Post('upload')
  @UseInterceptors(FileInterceptor('video', {
    storage: diskStorage({
      destination: './uploads',
      filename: (req, file, cb) => {
        const name = Array(32).fill(null).map(() => Math.round(Math.random() * 16).toString(16)).join('');
        cb(null, `${name}${extname(file.originalname)}`);
      },
    }),
    fileFilter: (req, file, cb) => {
      if (!file.mimetype.match(/\/(mp4|avi|mov|mkv)$/)) {
        return cb(new HttpException('Only video files', HttpStatus.BAD_REQUEST), false);
      }
      cb(null, true);
    },
    limits: { fileSize: 500 * 1024 * 1024 },
  }))
  async uploadVideo(@UploadedFile() file: Express.Multer.File) {
    if (!file) throw new HttpException('No file', HttpStatus.BAD_REQUEST);
    const result = await this.videoService.initiateVideoProcessing(file.filename, file.path);
    return { jobId: result.jobId, message: 'Video uploaded', filename: file.filename };
  }

  @Get('status/:jobId')
  async getJobStatus(@Param('jobId') jobId: string) {
    return this.videoService.getJobStatus(jobId);
  }

  @Get('result/:jobId')
  async getJobResult(@Param('jobId') jobId: string) {
    return this.videoService.getJobResult(jobId);
  }
}
