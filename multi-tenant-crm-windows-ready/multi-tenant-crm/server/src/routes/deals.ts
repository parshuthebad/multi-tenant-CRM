import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import * as dealsController from '../controllers/dealsController';

const router = Router();
router.use(authenticateJWT, tenantGuard);

/**
 * @openapi
 * /deals:
 *   get:
 *     tags: [Deals]
 *     summary: List all tenant-scoped deals grouped by Kanban stage
 *     responses:
 *       200: { description: Deals list and grouped map }
 */
router.get('/', dealsController.listDeals);
router.post('/', dealsController.createDeal);
router.patch('/:id', dealsController.updateDeal);
router.patch('/:id/stage', dealsController.updateDealStage);
router.post('/:id/activities', dealsController.addDealActivity);
router.delete('/:id', requireRoles(Role.SUPER_ADMIN), dealsController.deleteDeal);

export default router;
