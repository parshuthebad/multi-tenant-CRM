import { Router } from 'express';
import * as authController from '../controllers/authController';
import { authRateLimiter } from '../middleware/rateLimiter';

const router = Router();
router.use(authRateLimiter(20, 60));

/**
 * @openapi
 * /auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new Organization and its first SUPER_ADMIN user
 *     security: []
 *     responses:
 *       201: { description: Organization and user created }
 */
router.post('/register', authController.register);

/**
 * @openapi
 * /auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Authenticate user and issue JWT access token + HTTP-only refresh cookie
 *     security: []
 *     responses:
 *       200: { description: Authenticated }
 */
router.post('/login', authController.login);

router.post('/refresh', authController.refresh);
router.post('/logout', authController.logout);

export default router;
