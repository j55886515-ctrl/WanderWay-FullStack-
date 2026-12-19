'use strict';

const { createApp } = require('./app');
const env = require('./config/env');
const { connectDB, disconnectDB, isDbConnected, redact } = require('./config/db');

const app = createApp();
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function connectWithRetry(attempts = 3, delayMs = 3000) {
    let lastError;
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
        try {
            await connectDB();
            return;
        } catch (error) {
            lastError = error;
            console.error(`[wanderway] MongoDB connection attempt ${attempt}/${attempts} failed: ${redact(error.message)}`);
            if (attempt < attempts) await sleep(delayMs);
        }
    }
    throw lastError;
}

async function start() {
    if (env.isProduction && !env.jwtSecret) {
        console.error('[wanderway] JWT_SECRET must be set in production. Refusing to start.');
        process.exit(1);
    }

    if (env.ephemeralSecretNotice) {
        console.warn(`[wanderway] ${env.ephemeralSecretNotice}`);
    }

    // Never report "server running with a connected database" unless the
    // connection actually succeeded. This was the cause of the earlier 503.
    if (!env.mongoUri) {
        console.warn('[wanderway] MONGO_URI is not configured. Static pages and the rule-based planner will work; data routes will return 503.');
    } else {
        try {
            await connectWithRetry();
            if (!isDbConnected()) throw new Error('MongoDB connection did not become ready.');
            console.log('[wanderway] MongoDB connected and ready.');
        } catch (error) {
            console.error(`[wanderway] MongoDB connection failed after retries: ${redact(error.message)}`);
            console.error('[wanderway] Fix MONGO_URI / Atlas network access, then restart the server.');
            process.exit(1);
        }
    }

    const server = app.listen(env.port, () => {
        console.log(`[wanderway] Server running at http://localhost:${env.port}`);
        console.log(`[wanderway] API base: http://localhost:${env.port}/api/v1`);
    });

    server.on('error', (error) => {
        if (error.code === 'EADDRINUSE') {
            console.error(`[wanderway] Port ${env.port} is already in use. Stop the other server or change PORT.`);
        } else {
            console.error(`[wanderway] Server error: ${redact(error.message)}`);
        }
        process.exit(1);
    });

    const shutdown = async () => {
        server.close(async () => {
            await disconnectDB();
            process.exit(0);
        });
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

    return server;
}

if (require.main === module) {
    start();
}

module.exports = { app, start, connectWithRetry };
