import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import Redis from 'ioredis';

@Injectable()
export class RedisService implements OnModuleInit {
  private readonly logger = new Logger(RedisService.name);
  private client: Redis;

  async onModuleInit() {
    this.client = new Redis({
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT) || 6379,
    });
    this.logger.log('Redis connected');
  }

  async setJobState(jobId: string, state: any) {
    const key = `job:${jobId}`;
    const existing = await this.getJobState(jobId);
    const newState = { ...existing, ...state, jobId, updatedAt: new Date().toISOString() };
    if (!newState.createdAt) newState.createdAt = newState.updatedAt;
    await this.client.set(key, JSON.stringify(newState), 'EX', 86400);
  }

  async getJobState(jobId: string) {
    const key = `job:${jobId}`;
    const data = await this.client.get(key);
    return data ? JSON.parse(data) : null;
  }

  async onModuleDestroy() {
    await this.client.quit();
  }
}
