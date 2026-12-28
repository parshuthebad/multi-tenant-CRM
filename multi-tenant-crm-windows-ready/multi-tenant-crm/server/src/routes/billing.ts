import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import * as billingController from '../controllers/billingController';

const router = Router();
router.use(authenticateJWT, tenantGuard, requireRoles(Role.SUPER_ADMIN));

router.post('/create-checkout', billingController.createCheckoutSession);
router.post('/simulate-upgrade', billingController.simulateProUpgrade);

export default router;
