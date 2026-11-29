import { body, query } from 'express-validator';
import {
    CLAIM_ROLES,
    CLAIM_STATUSES,
    ITEM_STATUSES,
    ITEM_TYPES,
    MAX_LIMIT,
} from '../utils/constants.js';

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 80;
const PROFILE_URL_MAX_LENGTH = 500;

function isValidHttpUrl(value) {
    try {
        const parsed = new URL(value);
        return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
        return false;
    }
}

function paginationQueryRules() {
    return [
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
}

export const updateProfileValidator = [
    body('name')
        .optional()
        .isString()
        .withMessage('Name must be a string')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Name cannot be empty')
        .bail()
        .isLength({ min: NAME_MIN_LENGTH, max: NAME_MAX_LENGTH })
        .withMessage(`Name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters`),
    body('profileImageUrl')
        .optional()
        .custom((value) => {
            if (value === null) {
                return true;
            }
            if (typeof value !== 'string' || !value.trim()) {
                throw new Error('Profile image URL must be a valid http/https URL or null');
            }
            const trimmed = value.trim();
            if (trimmed.length > PROFILE_URL_MAX_LENGTH || !isValidHttpUrl(trimmed)) {
                throw new Error(
                    `Profile image URL must be a valid http/https URL up to ${PROFILE_URL_MAX_LENGTH} characters`
                );
            }
            return true;
        })
        .customSanitizer((value) => (typeof value === 'string' ? value.trim() : value)),
];

export const myItemsQueryValidator = [
    query('type').optional().trim().isIn(ITEM_TYPES).withMessage('Type must be lost or found'),
    query('status').optional().trim().isIn(ITEM_STATUSES).withMessage('Invalid item status'),
    ...paginationQueryRules(),
];

export const myClaimsQueryValidator = [
    query('role')
        .optional()
        .trim()
        .isIn(CLAIM_ROLES)
        .withMessage('Role must be claimant, owner, or all'),
    query('status').optional().trim().isIn(CLAIM_STATUSES).withMessage('Invalid claim status'),
    ...paginationQueryRules(),
];
