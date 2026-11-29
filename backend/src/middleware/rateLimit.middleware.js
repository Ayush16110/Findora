import rateLimit, { ipKeyGenerator } from 'express-rate-limit';

export const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many authentication attempts. Please try again later.',
        errors: [],
    },
});

export const uploadRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: {
        success: false,
        message: 'Too many item upload requests. Please try again later.',
        errors: [],
    },
});

export function createMatchingRateLimiter(maxRequests = 10) {
    return rateLimit({
        windowMs: 15 * 60 * 1000,
        limit: maxRequests,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        keyGenerator: (req) =>
            req.user?.id ? `user:${req.user.id}` : ipKeyGenerator(req.ip || '127.0.0.1'),
        message: {
            success: false,
            message: 'Too many AI matching requests. Please wait a few minutes before retrying.',
            errors: [],
        },
    });
}

export const matchingRateLimiter = createMatchingRateLimiter();
