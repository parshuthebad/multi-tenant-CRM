import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import * as contactsController from '../controllers/contactsController';

const router = Router();
router.use(authenticateJWT, tenantGuard);

router.get('/', contactsController.listContacts);
router.post('/', contactsController.createContact);
router.patch('/:id', contactsController.updateContact);
router.delete('/:id', requireRoles(Role.SUPER_ADMIN, Role.MANAGER), contactsController.deleteContact);

export default router;
