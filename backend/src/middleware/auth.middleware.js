import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/user.model.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const authenticate = asyncHandler(async (req, res, next) => {
    const token = req.cookies?.[env.cookieName];
    if (typeof token !== 'string' || !token.trim()) {
        throw new ApiError(401, 'Authentication required');
    }

    let payload;
    try {
        payload = jwt.verify(token, env.jwtSecret);
    } catch {
        throw new ApiError(401, 'Invalid or expired session');
    }

    if (!payload?.sub || !mongoose.isValidObjectId(payload.sub)) {
        throw new ApiError(401, 'Invalid or expired session');
    }

    if (mongoose.connection.readyState !== 1) {
        throw new ApiError(
            503,
            'Database is not connected. Set MONGODB_URI in backend/.env and ensure MongoDB is running.'
        );
    }

    const user = await User.findById(payload.sub);
    if (!user) {
        throw new ApiError(401, 'Authentication required');
    }

    if (user.accountStatus === 'suspended') {
        throw new ApiError(403, 'Account is suspended');
    }

    req.user = user.toSafeObject();
    next();
});

export function requireRole(...roles) {
    return (req, res, next) => {
        if (!req.user) {
            return next(new ApiError(401, 'Authentication required'));
        }

        if (!roles.includes(req.user.role)) {
            return next(new ApiError(403, 'Insufficient permissions'));
        }

        return next();
    };
}
