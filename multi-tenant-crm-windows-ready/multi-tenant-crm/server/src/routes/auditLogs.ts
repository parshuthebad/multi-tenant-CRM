import { Router, Request, Response, NextFunction } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import { prisma } from '../config/prisma';

const router = Router();
router.use(authenticateJWT, tenantGuard, requireRoles(Role.SUPER_ADMIN));

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const logs = await prisma.auditLog.findMany({
      where: { organizationId: req.organizationId! },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return res.json({ logs });
  } catch (err) {
    next(err);
  }
});

export default router;
