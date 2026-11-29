import { Router } from 'express';
import * as matchController from '../controllers/match.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDb } from '../middleware/db.middleware.js';
import { matchingRateLimiter } from '../middleware/rateLimit.middleware.js';
import { validateQuery } from '../middleware/validate.middleware.js';
import { lostItemIdParamValidator } from '../validators/match.validator.js';

const router = Router();

router.post(
    '/:lostItemId',
    authenticate,
    matchingRateLimiter,
    lostItemIdParamValidator,
    validateQuery,
    requireDb,
    matchController.generateLostItemMatches
);

export default router;
