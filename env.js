'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const dotenv = require('dotenv');

// backend/.env is the canonical file documented in README.md. Older runs also
// created backend/config/.env, so it is loaded as a fallback, never as an
// override. Existing process variables always win (dotenv override:false).
const backendRoot = path.resolve(__dirname, '..');
const envCandidates = [
    process.env.WANDERWAY_ENV_FILE,
    path.join(backendRoot, '.env'),
    path.join(__dirname, '.env')
].filter(Boolean);

const envFilesLoaded = [];
for (const envFile of envCandidates) {
    if (fs.existsSync(envFile)) {
        dotenv.config({ path: envFile, override: false });
        envFilesLoaded.push(envFile);
    }
}

function splitList(value) {
    return String(value || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
}

const nodeEnv = process.env.NODE_ENV || 'development';
const frontendOrigins = splitList(
    process.env.FRONTEND_URL || 'http://localhost:5500,http://127.0.0.1:5500'
);

// When the Express server also serves the static frontend, same-origin requests
// must be allowed too. The port defaults to 5000 in server.js.
const port = Number(process.env.PORT) || 5000;
const allowedOrigins = Array.from(new Set([
    ...frontendOrigins,
    `http://localhost:${port}`,
    `http://127.0.0.1:${port}`,
    // Allows local file:// prototyping during development only.
    ...(nodeEnv === 'production' ? [] : ['null'])
]));

// No hard-coded fallback secret is shipped with the project. In development an
// ephemeral secret keeps the app usable; production requires a real secret.
let jwtSecret = process.env.JWT_SECRET || '';
let ephemeralSecretNotice = '';
if (!jwtSecret && nodeEnv !== 'production') {
    jwtSecret = crypto.randomBytes(48).toString('hex');
    ephemeralSecretNotice = 'JWT_SECRET is not set: using an ephemeral development secret (sessions reset on restart).';
}

module.exports = {
    nodeEnv,
    port,
    isProduction: nodeEnv === 'production',
    isTest: nodeEnv === 'test',
    mongoUri: process.env.MONGO_URI || '',
    jwtSecret,
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    openaiModel: process.env.OPENAI_MODEL || 'gpt-4o-mini',
    frontendOrigins,
    allowedOrigins,
    envFilesLoaded,
    ephemeralSecretNotice
};
