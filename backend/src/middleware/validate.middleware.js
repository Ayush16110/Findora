import { matchedData, validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

export function validateRequest(req, res, next) {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return next(new ApiError(400, 'Request body must be a JSON object'));
    }

    const result = validationResult(req);
    if (!result.isEmpty()) {
        const errors = result.array({ onlyFirstError: true }).map((err) => ({
            field: err.path,
            message: err.msg,
        }));
        return next(new ApiError(400, 'Validation failed', errors));
    }

    req.validatedBody = matchedData(req, { locations: ['body'], includeOptionals: false });
    return next();
}
