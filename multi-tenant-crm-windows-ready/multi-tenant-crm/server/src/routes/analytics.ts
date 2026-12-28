import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import * as analyticsController from '../controllers/analyticsController';

const router = Router();
router.use(authenticateJWT, tenantGuard);

router.get('/summary', analyticsController.getSummary);
router.get('/export', requireRoles(Role.SUPER_ADMIN, Role.MANAGER), analyticsController.exportDealsCsv);

export default router;
