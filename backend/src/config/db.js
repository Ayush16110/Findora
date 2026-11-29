import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB when MONGODB_URI is configured.
 * Allows the server to boot in development before a database is provisioned.
 */
export async function connectDB() {
    if (!env.mongodbUri) {
        console.warn('MONGODB_URI is not set. Starting server without database connection.');
        return null;
    }

    try {
        const conn = await mongoose.connect(env.mongodbUri, {
            serverSelectionTimeoutMS: 10000,
        });
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error(`MongoDB connection failed: ${error.message}`);
        if (env.nodeEnv === 'production') {
            process.exit(1);
        }
        return null;
    }
}
