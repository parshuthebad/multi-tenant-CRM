import { app } from './app';
import { env } from './config/env';
import { prisma } from './config/prisma';
import { redis, isRedisAvailable } from './config/redis';

async function bootstrap() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    console.log('PostgreSQL connected successfully.');
  } catch (err) {
    console.error('\nSTARTUP FAILED: Cannot connect to PostgreSQL.');
    console.error('Check DATABASE_URL in server/.env and ensure PostgreSQL or Docker is running.');
    console.error('Details:', err instanceof Error ? err.message : err);
    process.exit(1);
  }

  const server = app.listen(env.PORT, () => {
    console.log(`CRM API Server running on http://localhost:${env.PORT}`);
    console.log(`Swagger Docs: http://localhost:${env.PORT}/api/docs`);
    if (!isRedisAvailable) {
      console.log('Note: Redis is not running locally - analytics caching is bypassed (app still works normally).');
    }
  });

  async function shutdown(signal: string) {
    console.log(`\n${signal} received. Closing server, PostgreSQL, and Redis...`);
    server.close(async () => {
      await prisma.$disconnect();
      if (isRedisAvailable) await redis.quit();
      process.exit(0);
    });
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

bootstrap();
