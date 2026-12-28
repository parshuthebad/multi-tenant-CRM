import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { z } from 'zod';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { recordAuditLog } from '../services/auditService';

const router = Router();
router.use(authenticateJWT, tenantGuard, requireRoles(Role.SUPER_ADMIN));

const createKeySchema = z.object({
  name: z.string().min(2).max(80),
});

function hashKey(raw: string) {
  return crypto.createHash('sha256').update(raw).digest('hex');
}

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const keys = await prisma.apiKey.findMany({
      where: { organizationId: req.organizationId! },
      select: { id: true, name: true, keyPrefix: true, revoked: true, lastUsedAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return res.json({ keys });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { name } = createKeySchema.parse(req.body);
    const rawKey = `pcrm_${crypto.randomBytes(24).toString('hex')}`;
    const keyPrefix = rawKey.slice(0, 12);

    const apiKey = await prisma.apiKey.create({
      data: {
        organizationId: req.organizationId!,
        name,
        keyPrefix,
        keyHash: hashKey(rawKey),
      },
      select: { id: true, name: true, keyPrefix: true, revoked: true, createdAt: true },
    });

    await recordAuditLog({
      organizationId: req.organizationId!,
      userId: req.user!.userId,
      action: 'API_KEY_CREATED',
      resource: 'ApiKey',
      resourceId: apiKey.id,
      ipAddress: req.ip,
      details: `Created API key "${name}" (${keyPrefix}...)`,
    });

    // Return the raw key ONLY ONCE at creation time
    return res.status(201).json({ apiKey, secretKey: rawKey });
  } catch (err) {
    next(err);
  }
});

router.delete('/:id', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const id = z.string().uuid().parse(req.params.id);
    const existing = await prisma.apiKey.findFirst({
      where: { id, organizationId: req.organizationId! },
    });
    if (!existing) throw new AppError('API key not found.', 404);

    await prisma.apiKey.update({ where: { id: existing.id }, data: { revoked: true } });

    await recordAuditLog({
      organizationId: req.organizationId!,
      userId: req.user!.userId,
      action: 'API_KEY_REVOKED',
      resource: 'ApiKey',
      resourceId: existing.id,
      ipAddress: req.ip,
      details: `Revoked API key "${existing.name}"`,
    });

    return res.status(204).send();
  } catch (err) {
    next(err);
  }
});

export default router;
