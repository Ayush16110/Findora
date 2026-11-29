import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDb } from '../middleware/db.middleware.js';
import { validateQuery, validateRequest } from '../middleware/validate.middleware.js';
import {
    myClaimsQueryValidator,
    myItemsQueryValidator,
    updateProfileValidator,
} from '../validators/user.validator.js';

const router = Router();

router.use(authenticate, requireDb);

router.get('/profile', userController.getProfile);
router.patch('/profile', updateProfileValidator, validateRequest, userController.updateProfile);
router.get('/my-items', myItemsQueryValidator, validateQuery, userController.getMyItems);
router.get('/my-claims', myClaimsQueryValidator, validateQuery, userController.getMyClaims);

export default router;
