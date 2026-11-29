import dotenv from 'dotenv';

dotenv.config();

const DEFAULT_DEV_JWT_SECRET = 'dev-insecure-secret-change-in-production';
const nodeEnv = process.env.NODE_ENV || 'development';

if (nodeEnv === 'production') {
    if (!process.env.MONGODB_URI) {
        throw new Error('Missing required environment variable: MONGODB_URI');
    }
    if (!process.env.JWT_SECRET) {
        throw new Error('Missing required environment variable: JWT_SECRET');
    }
}

export const env = {
    port: Number(process.env.PORT) || 5000,
    nodeEnv,
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
    mongodbUri: process.env.MONGODB_URI || '',
    jwtSecret: process.env.JWT_SECRET || DEFAULT_DEV_JWT_SECRET,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    cookieName: 'findora_token',
};
