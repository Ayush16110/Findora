import { Router } from 'express';
import * as claimController from '../controllers/claim.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireDb } from '../middleware/db.middleware.js';
import { validateQuery, validateRequest } from '../middleware/validate.middleware.js';
import { validateObjectId } from '../middleware/validateObjectId.middleware.js';
import {
    createClaimValidator,
    decideClaimStatusValidator,
    itemClaimsQueryValidator,
} from '../validators/claim.validator.js';

const router = Router();

router.use(authenticate);

router.post('/', createClaimValidator, validateRequest, requireDb, claimController.createClaim);

router.get(
    '/item/:itemId',
    validateObjectId('itemId'),
    itemClaimsQueryValidator,
    validateQuery,
    requireDb,
    claimController.getClaimsByItem
);

router.get('/:id', validateObjectId('id'), requireDb, claimController.getClaimById);

router.patch(
    '/:id/status',
    validateObjectId('id'),
    decideClaimStatusValidator,
    validateRequest,
    requireDb,
    claimController.decideClaimStatus
);

router.patch('/:id/cancel', validateObjectId('id'), requireDb, claimController.cancelClaim);

export default router;
