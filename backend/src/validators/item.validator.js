import { body } from 'express-validator';
import { ITEM_CATEGORIES, ITEM_STATUSES, ITEM_TYPES } from '../utils/constants.js';
export { searchItemsQueryValidator as browseItemsValidator } from './search.validator.js';

const TITLE_MIN = 3;
const TITLE_MAX = 120;
const DESC_MIN = 10;
const DESC_MAX = 2000;
const LOCATION_MIN = 2;
const LOCATION_MAX = 150;
const MAX_FUTURE_MS = 24 * 60 * 60 * 1000;
const MIN_EVENT_YEAR = 2000;

function titleRule({ optional = false } = {}) {
    const chain = body('title');
    if (optional) chain.optional();
    return chain
        .isString()
        .withMessage('Title must be a string')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Title is required')
        .bail()
        .isLength({ min: TITLE_MIN, max: TITLE_MAX })
        .withMessage(`Title must be between ${TITLE_MIN} and ${TITLE_MAX} characters`);
}

function descriptionRule({ optional = false } = {}) {
    const chain = body('description');
    if (optional) chain.optional();
    return chain
        .isString()
        .withMessage('Description must be a string')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Description is required')
        .bail()
        .isLength({ min: DESC_MIN, max: DESC_MAX })
        .withMessage(`Description must be between ${DESC_MIN} and ${DESC_MAX} characters`);
}

function categoryRule({ optional = false } = {}) {
    const chain = body('category');
    if (optional) chain.optional();
    return chain
        .isString()
        .withMessage('Category must be a string')
        .bail()
        .trim()
        .isIn(ITEM_CATEGORIES)
        .withMessage('Invalid item category');
}

function locationRule({ optional = false } = {}) {
    const chain = body('location');
    if (optional) chain.optional();
    return chain
        .isString()
        .withMessage('Location must be a string')
        .bail()
        .trim()
        .notEmpty()
        .withMessage('Location is required')
        .bail()
        .isLength({ min: LOCATION_MIN, max: LOCATION_MAX })
        .withMessage(`Location must be between ${LOCATION_MIN} and ${LOCATION_MAX} characters`);
}

function eventDateRule({ optional = false } = {}) {
    const chain = body('eventDate');
    if (optional) chain.optional();
    return chain
        .notEmpty()
        .withMessage('Event date is required')
        .bail()
        .isISO8601()
        .withMessage('Event date must be a valid ISO date')
        .bail()
        .custom((value) => {
            const parsed = new Date(value);
            if (Number.isNaN(parsed.getTime())) {
                throw new Error('Event date is invalid');
            }
            if (parsed.getUTCFullYear() < MIN_EVENT_YEAR) {
                throw new Error(`Event date cannot be before ${MIN_EVENT_YEAR}`);
            }
            if (parsed.getTime() > Date.now() + MAX_FUTURE_MS) {
                throw new Error('Event date cannot be in the future');
            }
            return true;
        })
        .toDate();
}

export const createItemValidator = [
    body('type')
        .isString()
        .withMessage('Type is required')
        .bail()
        .trim()
        .isIn(ITEM_TYPES)
        .withMessage('Type must be lost or found'),
    titleRule(),
    descriptionRule(),
    categoryRule(),
    locationRule(),
    eventDateRule(),
];

export const updateItemValidator = [
    titleRule({ optional: true }),
    descriptionRule({ optional: true }),
    categoryRule({ optional: true }),
    locationRule({ optional: true }),
    eventDateRule({ optional: true }),
    body('removeImage')
        .optional()
        .isBoolean()
        .withMessage('removeImage must be a boolean')
        .toBoolean(),
];

export const updateItemStatusValidator = [
    body('status')
        .isString()
        .withMessage('Status is required')
        .bail()
        .trim()
        .isIn(ITEM_STATUSES)
        .withMessage('Invalid item status'),
];
