import { Router } from 'express';
import * as adminController from '../controllers/admin.controller.js';
import { authenticate, requireRole } from '../middleware/auth.middleware.js';
import { requireDb } from '../middleware/db.middleware.js';
import { validateQuery, validateRequest } from '../middleware/validate.middleware.js';
import { validateObjectId } from '../middleware/validateObjectId.middleware.js';
import {
    adminItemsQueryValidator,
    adminUsersQueryValidator,
    updateUserStatusValidator,
} from '../validators/admin.validator.js';

const router = Router();

router.use(authenticate, requireRole('admin'), requireDb);

router.get('/overview', adminController.getAdminOverview);

router.get('/users', adminUsersQueryValidator, validateQuery, adminController.getAdminUsers);
router.patch(
    '/users/:id/status',
    validateObjectId('id'),
    updateUserStatusValidator,
    validateRequest,
    adminController.updateUserStatus
);

router.get('/items', adminItemsQueryValidator, validateQuery, adminController.getAdminItems);
router.delete('/items/:id', validateObjectId('id'), adminController.removeAdminItem);

export default router;

