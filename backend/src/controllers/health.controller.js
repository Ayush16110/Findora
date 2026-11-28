import mongoose from 'mongoose';
import { ApiResponse } from '../utils/ApiResponse.js';

const DB_STATES = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
};

export function getHealth(req, res) {
    const dbState = DB_STATES[mongoose.connection.readyState] || 'unknown';

    return res.status(200).json(
        new ApiResponse(
            200,
            {
                status: 'ok',
                service: 'findora-backend',
                database: dbState,
                timestamp: new Date().toISOString(),
            },
            'Findora API is running'
        )
    );
}
