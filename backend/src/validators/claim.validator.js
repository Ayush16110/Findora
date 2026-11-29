import { body, query } from 'express-validator';
import { isStrictObjectId } from '../middleware/validateObjectId.middleware.js';
import { CLAIM_STATUSES, MAX_LIMIT } from '../utils/constants.js';

const MESSAGE_MIN_LENGTH = 10;
const MESSAGE_MAX_LENGTH = 1000;
const DECIDABLE_CLAIM_STATUSES = ['accepted', 'rejected'];

export const createClaimValidator = [
    body('itemId')
        .isString()
        .withMessage('Item ID is required')
        .bail()
        .trim()
        .custom((value) => {
            if (!isStrictObjectId(value)) {
                throw new Error('Item ID must be a valid ObjectId');
            }
            return true;
        }),
    body('message')
        .isString()
        .withMessage('Verification message is required')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Verification message is required')
        .bail()
        .isLength({ min: MESSAGE_MIN_LENGTH, max: MESSAGE_MAX_LENGTH })
        .withMessage(
            `Verification message must be between ${MESSAGE_MIN_LENGTH} and ${MESSAGE_MAX_LENGTH} characters`
        ),
];

export const decideClaimStatusValidator = [
    body('status')
        .isString()
        .withMessage('Status is required')
        .bail()
        .trim()
        .isIn(DECIDABLE_CLAIM_STATUSES)
        .withMessage('Status must be accepted or rejected'),
];

export const itemClaimsQueryValidator = [
    query('status').optional().trim().isIn(CLAIM_STATUSES).withMessage('Invalid claim status'),
    query('page')
        .optional()
        .isInt({ min: 1 })
        .withMessage('Page must be a positive integer')
        .toInt(),
    query('limit')
        .optional()
        .isInt({ min: 1, max: MAX_LIMIT })
        .withMessage(`Limit must be between 1 and ${MAX_LIMIT}`)
        .toInt(),
];
