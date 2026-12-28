import { Router } from 'express';
import { Role } from '@prisma/client';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import { requireRoles } from '../middleware/rbac';
import * as companiesController from '../controllers/companiesController';

const router = Router();
router.use(authenticateJWT, tenantGuard);

router.get('/', companiesController.listCompanies);
router.post('/', companiesController.createCompany);
router.patch('/:id', companiesController.updateCompany);
router.delete('/:id', requireRoles(Role.SUPER_ADMIN, Role.MANAGER), companiesController.deleteCompany);

export default router;
