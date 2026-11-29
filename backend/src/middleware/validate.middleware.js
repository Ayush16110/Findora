import { matchedData, validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

function formatValidationErrors(result) {
    return result.array({ onlyFirstError: true }).map((err) => ({
        field: err.path,
        message: err.msg,
    }));
}

export function validateRequest(req, res, next) {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        return next(new ApiError(400, 'Request body must be a JSON object'));
    }

    const result = validationResult(req);
    if (!result.isEmpty()) {
        return next(new ApiError(400, 'Validation failed', formatValidationErrors(result)));
    }

    req.validatedBody = matchedData(req, { locations: ['body'], includeOptionals: false });
    return next();
}

export function validateQuery(req, res, next) {
    const result = validationResult(req);
    if (!result.isEmpty()) {
        return next(new ApiError(400, 'Validation failed', formatValidationErrors(result)));
    }

    req.validatedQuery = matchedData(req, { locations: ['query'], includeOptionals: false });
    return next();
}
