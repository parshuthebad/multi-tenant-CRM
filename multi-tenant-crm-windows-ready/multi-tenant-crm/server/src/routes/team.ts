import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import * as teamController from '../controllers/teamController';

const router = Router();
router.use(authenticateJWT, tenantGuard, requireRoles(Role.SUPER_ADMIN));

router.get('/', teamController.listTeam);
router.post('/invite', teamController.inviteMember);
router.patch('/:id', teamController.updateMember);
router.patch('/:id/role', teamController.updateMemberRole);
router.delete('/:id', teamController.removeMember);

export default router;
