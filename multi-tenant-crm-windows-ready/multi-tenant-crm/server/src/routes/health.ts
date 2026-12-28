import { Router } from 'express';
import { prisma } from '../config/prisma';
import { redis, isRedisAvailable } from '../config/redis';

const router = Router();

// Liveness probe — always returns 200 if process is running
router.get('/live', (_req, res) => {
  return res.status(200).json({ status: 'alive', uptime: Math.round(process.uptime()) });
});

async function readinessCheck(_req: any, res: any) {
  let dbStatus = 'disconnected';
  let redisStatus = 'fallback (not running)';

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbStatus = 'connected';
  } catch {
    dbStatus = 'error';
  }

  if (isRedisAvailable) {
    try {
      redisStatus = (await redis.ping()) === 'PONG' ? 'connected' : 'error';
    } catch {
      redisStatus = 'fallback (not running)';
    }
  }

  const healthy = dbStatus === 'connected';
  return res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    db: dbStatus,
    redis: redisStatus,
  });
}

router.get('/', readinessCheck);
router.get('/ready', readinessCheck);

export default router;
