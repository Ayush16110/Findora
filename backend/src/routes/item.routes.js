import { Router } from 'express';
import * as itemController from '../controllers/item.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDb } from '../middleware/db.middleware.js';
import { uploadRateLimiter } from '../middleware/rateLimit.middleware.js';
import { uploadItemImage } from '../middleware/upload.middleware.js';
import { validateQuery, validateRequest } from '../middleware/validate.middleware.js';
import { validateObjectId } from '../middleware/validateObjectId.middleware.js';
import {
    browseItemsValidator,
    createItemValidator,
    updateItemStatusValidator,
    updateItemValidator,
} from '../validators/item.validator.js';

const router = Router();

router.post(
    '/',
    authenticate,
    uploadRateLimiter,
    uploadItemImage,
    createItemValidator,
    validateRequest,
    requireDb,
    itemController.createItem
);

router.get('/', browseItemsValidator, validateQuery, requireDb, itemController.getItems);

router.get('/:id', validateObjectId('id'), requireDb, itemController.getItemById);

router.patch(
    '/:id',
    authenticate,
    validateObjectId('id'),
    uploadRateLimiter,
    uploadItemImage,
    updateItemValidator,
    validateRequest,
    requireDb,
    itemController.updateItem
);

router.delete('/:id', authenticate, validateObjectId('id'), requireDb, itemController.deleteItem);

router.patch(
    '/:id/status',
    authenticate,
    validateObjectId('id'),
    updateItemStatusValidator,
    validateRequest,
    requireDb,
    itemController.updateItemStatus
);

export default router;
