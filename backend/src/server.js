import mongoose from 'mongoose';
import app from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

let server;

async function startServer() {
    await connectDB();

    server = app.listen(env.port, () => {
        console.log(`Findora backend listening on port ${env.port} (${env.nodeEnv})`);
    });
}

async function shutdown(signal) {
    console.log(`Received ${signal}. Shutting down Findora backend gracefully...`);
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    if (mongoose.connection.readyState !== 0) {
        await mongoose.connection.close();
    }
    process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
