import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import * as leadsController from '../controllers/leadsController';

const router = Router();
router.use(authenticateJWT, tenantGuard);

router.get('/', leadsController.listLeads);
router.post('/', leadsController.createLead);
router.post('/:id/convert', leadsController.convertLeadToDeal);
router.patch('/:id', leadsController.updateLead);
router.delete('/:id', requireRoles(Role.SUPER_ADMIN, Role.MANAGER), leadsController.deleteLead);

export default router;
