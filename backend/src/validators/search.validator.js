import { query } from 'express-validator';
import {
    ITEM_CATEGORIES,
    ITEM_SORT_OPTIONS,
    ITEM_STATUSES,
    ITEM_TYPES,
    MAX_LIMIT,
} from '../utils/constants.js';

const SEARCH_MAX = 100;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function parseSearchDate(value, { endOfDay = false } = {}) {
    const parsed = new Date(value);
    if (endOfDay && DATE_ONLY_REGEX.test(value.trim())) {
        parsed.setUTCHours(23, 59, 59, 999);
    }
    return parsed;
}

export const searchItemsQueryValidator = [
    query('q')
        .optional()
        .isString()
        .withMessage('Search query must be a string')
        .bail()
        .trim()
        .isLength({ max: SEARCH_MAX })
        .withMessage(`Search query cannot exceed ${SEARCH_MAX} characters`),
    query('type')
        .optional()
        .isString()
        .withMessage('Type must be a string')
        .bail()
        .trim()
        .isIn(ITEM_TYPES)
        .withMessage('Type must be lost or found'),
    query('category')
        .optional()
        .isString()
        .withMessage('Category must be a string')
        .bail()
        .trim()
        .isIn(ITEM_CATEGORIES)
        .withMessage('Invalid item category'),
    query('location')
        .optional()
        .isString()
        .withMessage('Location filter must be a string')
        .bail()
        .trim()
        .isLength({ max: SEARCH_MAX })
        .withMessage(`Location filter cannot exceed ${SEARCH_MAX} characters`),
    query('status')
        .optional()
        .isString()
        .withMessage('Status must be a string')
        .bail()
        .trim()
        .isIn(ITEM_STATUSES)
        .withMessage('Invalid item status'),
    query('dateFrom')
        .optional()
        .isString()
        .withMessage('Start date must be a string')
        .bail()
        .trim()
        .isISO8601()
        .withMessage('Start date must be a valid ISO date')
        .customSanitizer((value) => parseSearchDate(value)),
    query('dateTo')
        .optional()
        .isString()
        .withMessage('End date must be a string')
        .bail()
        .trim()
        .isISO8601()
        .withMessage('End date must be a valid ISO date')
        .custom((value, { req }) => {
            if (req.query?.dateFrom) {
                const start =
                    req.query.dateFrom instanceof Date
                        ? req.query.dateFrom
                        : parseSearchDate(String(req.query.dateFrom));
                const end = parseSearchDate(value, { endOfDay: true });
                if (!Number.isNaN(start.getTime()) && end < start) {
                    throw new Error('End date cannot be earlier than start date');
                }
            }
            return true;
        })
        .customSanitizer((value) => parseSearchDate(value, { endOfDay: true })),
    query('sort')
        .optional()
        .isString()
        .withMessage('Sort must be a string')
        .bail()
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
