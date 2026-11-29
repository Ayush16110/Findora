import { body, query } from 'express-validator';
import {
    ACCOUNT_STATUSES,
    ADMIN_ITEM_MODERATION_FILTERS,
    ITEM_CATEGORIES,
    ITEM_SORT_OPTIONS,
    ITEM_STATUSES,
    ITEM_TYPES,
    MAX_LIMIT,
    USER_ROLES,
} from '../utils/constants.js';

const SEARCH_MAX = 100;

export const adminUsersQueryValidator = [
    query('q')
        .optional()
        .isString()
        .trim()
        .isLength({ max: SEARCH_MAX })
        .withMessage(`Search query cannot exceed ${SEARCH_MAX} characters`),
    query('role').optional().trim().isIn(USER_ROLES).withMessage('Role must be user or admin'),
    query('accountStatus')
        .optional()
        .trim()
        .isIn(ACCOUNT_STATUSES)
        .withMessage('Account status must be active or suspended'),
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

export const updateUserStatusValidator = [
    body('accountStatus')
        .isString()
        .withMessage('Account status is required')
        .bail()
        .trim()
        .isIn(ACCOUNT_STATUSES)
        .withMessage('Account status must be active or suspended'),
];

export const adminItemsQueryValidator = [
    query('q')
        .optional()
        .isString()
        .trim()
        .isLength({ max: SEARCH_MAX })
        .withMessage(`Search query cannot exceed ${SEARCH_MAX} characters`),
    query('type').optional().trim().isIn(ITEM_TYPES).withMessage('Type must be lost or found'),
    query('category').optional().trim().isIn(ITEM_CATEGORIES).withMessage('Invalid item category'),
    query('status').optional().trim().isIn(ITEM_STATUSES).withMessage('Invalid item status'),
    query('moderation')
        .optional()
        .trim()
        .isIn(ADMIN_ITEM_MODERATION_FILTERS)
        .withMessage('Moderation filter must be all, live, or removed'),
    query('sort')
        .optional()
        .trim()
        .isIn(ITEM_SORT_OPTIONS)
        .withMessage('Sort must be newest, oldest, eventDate_desc, or eventDate_asc'),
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

