'use strict';

const mongoose = require('mongoose');
const env = require('./env');

mongoose.set('strictQuery', true);

function redact(value) {
    return String(value)
        .replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://<redacted>@')
        .split(env.mongoUri).join('<redacted>');
}

let connecting = null;

mongoose.connection.on('connected', () => {
    console.log('[db] MongoDB connected.');
});
mongoose.connection.on('disconnected', () => {
    console.warn('[db] MongoDB disconnected. Data routes will return 503 until it reconnects.');
});
mongoose.connection.on('reconnected', () => {
    console.log('[db] MongoDB reconnected.');
});
mongoose.connection.on('error', (error) => {
    console.error(`[db] MongoDB error: ${redact(error && error.message ? error.message : 'unknown error')}`);
});

async function connectDB(uri = env.mongoUri) {
    if (!uri) {
        throw new Error('MONGO_URI is not configured. Add it to backend/.env (see backend/.env.example).');
    }

    if (mongoose.connection.readyState === 1) {
        return mongoose.connection;
    }

    // Reuse an in-flight connection attempt. This also prevents Mongoose's
    // "different connection strings" error when two callers start together.
    if (mongoose.connection.readyState === 2 && connecting) {
        return connecting;
    }

    connecting = mongoose.connect(uri, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10
    })
        .then((connection) => connection)
        .finally(() => {
            connecting = null;
        });

    return connecting;
}

async function disconnectDB() {
    if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
    }
}

function isDbConnected() {
    return mongoose.connection.readyState === 1;
}

module.exports = { connectDB, disconnectDB, isDbConnected, mongoose, redact };
