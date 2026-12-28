import { Request, Response, NextFunction } from 'express';
import { redis } from '../config/redis';
import { env } from '../config/env';

const RATE_LIMIT_LUA = `
  local current = redis.call("INCR", KEYS[1])
  if current == 1 then
    redis.call("EXPIRE", KEYS[1], ARGV[1])
  end
  return current
`;

export function authRateLimiter(maxRequests = 20, windowSeconds = 60) {
  return async (req: Request, res: Response, next: NextFunction) => {
    if (env.NODE_ENV === 'test') return next();

    try {
      const ip = req.ip || req.socket.remoteAddress || 'unknown';
      const key = `ratelimit:auth:${ip}`;
      const currentCount = Number(await redis.eval(RATE_LIMIT_LUA, 1, key, windowSeconds));

      if (currentCount > maxRequests) {
        return res.status(429).json({
          error: 'Too many authentication attempts. Please try again in a minute.',
        });
      }
      next();
    } catch {
      next();
    }
  };
}
