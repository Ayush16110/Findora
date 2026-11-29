import mongoose from 'mongoose';
import { ApiError } from '../utils/ApiError.js';

export function requireDb(req, res, next) {
    if (mongoose.connection.readyState !== 1) {
        return next(
            new ApiError(
                503,
                'Database is not connected. Set MONGODB_URI in backend/.env and ensure MongoDB is running.'
            )
        );
    }
    return next();
}

