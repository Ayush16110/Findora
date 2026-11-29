import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

const OBJECT_ID_HEX_REGEX = /^[a-f\d]{24}$/i;

export function isStrictObjectId(value) {
    return (
        typeof value === 'string' &&
        OBJECT_ID_HEX_REGEX.test(value) &&
        mongoose.isValidObjectId(value)
    );
}

export function validateObjectId(paramName = 'id') {
    return (req, res, next) => {
        const value = req.params?.[paramName];
        if (!isStrictObjectId(value)) {
            return next(new ApiError(400, `Invalid ${paramName} parameter`));
        }
        return next();
    };
}
