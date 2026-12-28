import { Router } from 'express';
import { authenticateJWT } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenantGuard';
import * as tasksController from '../controllers/tasksController';

const router = Router();
router.use(authenticateJWT, tenantGuard);

router.get('/', tasksController.listTasks);
router.post('/', tasksController.createTask);
router.patch('/:id', tasksController.updateTask);
router.delete('/:id', tasksController.deleteTask);

export default router;
