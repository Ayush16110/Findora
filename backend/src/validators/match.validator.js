import { param } from 'express-validator';
import { isStrictObjectId } from '../middleware/validateObjectId.middleware.js';

export const lostItemIdParamValidator = [
    param('lostItemId').custom((value) => {
        if (!isStrictObjectId(value)) {
            throw new Error('Invalid lostItemId parameter');
        }
        return true;
    }),
];
