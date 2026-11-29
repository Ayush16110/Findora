import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDb } from '../middleware/db.middleware.js';
import { authRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validateRequest } from '../middleware/validate.middleware.js';
import { loginValidator, registerValidator } from '../validators/auth.validator.js';

const router = Router();

router.post(
    '/register',
    authRateLimiter,
    registerValidator,
    validateRequest,
    requireDb,
    authController.register
);
router.post(
    '/login',
    authRateLimiter,
    loginValidator,
    validateRequest,
    requireDb,
    authController.login
);
router.post('/logout', authenticate, authController.logout);
router.get('/me', authenticate, authController.getMe);

export default router;
