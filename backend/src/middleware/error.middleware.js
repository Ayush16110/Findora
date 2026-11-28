import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
    const isApiError = err instanceof ApiError;
    const statusCode = isApiError ? err.statusCode : err.statusCode || 500;
    const errors = isApiError && Array.isArray(err.errors) ? err.errors : [];
    const message =
        statusCode === 500 && env.nodeEnv === 'production'
            ? 'Internal server error'
            : err.message || 'Internal server error';

    if (env.nodeEnv !== 'production' && !isApiError) {
        console.error(err);
    }

    return res.status(statusCode).json({
        success: false,
        message,
        errors,
    });
}
