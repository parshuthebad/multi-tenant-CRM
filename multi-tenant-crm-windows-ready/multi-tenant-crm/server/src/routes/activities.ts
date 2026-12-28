import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import * as activitiesController from '../controllers/activitiesController';

const router = Router();
router.use(authenticateJWT, tenantGuard);

router.get('/', activitiesController.listActivities);
router.post('/', activitiesController.createActivity);
router.patch('/:id', activitiesController.updateActivity);
router.delete('/:id', activitiesController.deleteActivity);

export default router;
