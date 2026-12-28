import Redis from 'ioredis';
import { env } from './env';

export let isRedisAvailable = false;

export const redis = new Redis(env.REDIS_URL, {
  maxRetriesPerRequest: 1,
  enableReadyCheck: true,
  retryStrategy(times) {
    if (times > 2) return null;
    return Math.min(times * 200, 1000);
  },
});

redis.on('ready', () => {
  isRedisAvailable = true;
});

redis.on('error', () => {
  if (isRedisAvailable) {
    console.warn('Redis disconnected - falling back to direct PostgreSQL queries.');
  }
  isRedisAvailable = false;
});
