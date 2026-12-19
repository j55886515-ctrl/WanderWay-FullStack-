'use strict';

const env = require('../config/env');
const { redact } = require('../config/db');
const { fail } = require('../utils/response');

function safeLogMessage(error) {
    let message = error && error.message ? error.message : 'Unknown error';
    message = redact(message);
    if (env.openaiApiKey) message = message.split(env.openaiApiKey).join('<redacted>');
    return message;
}

function apiNotFound(req, res) {
    return fail(res, 404, 'API endpoint not found.');
}

// eslint-disable-next-line no-unused-vars
function errorHandler(error, req, res, next) {
    if (error.name === 'ValidationError' && error.errors) {
        const details = Object.fromEntries(
            Object.entries(error.errors).map(([key, value]) => [key, value.message])
        );
        return fail(res, 400, 'Please check the submitted data.', details);
    }

    if (error.name === 'CastError') {
        return fail(res, 400, 'Invalid identifier.');
    }

    if (error.code === 11000) {
        const field = error.keyValue && Object.keys(error.keyValue)[0];
        return fail(res, 409, field ? `${field} is already in use.` : 'A record with these details already exists.');
    }

    if (error instanceof SyntaxError && error.status === 400 && 'body' in error) {
        return fail(res, 400, 'Invalid JSON body.');
    }

    if (error.name === 'TokenExpiredError') {
        return fail(res, 401, 'Your session has expired. Please log in again.');
    }

    if (error.name === 'JsonWebTokenError') {
        return fail(res, 401, 'Invalid authentication token.');
    }

    if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
        return fail(res, error.status, error.message || 'Request could not be completed.');
    }

    if (!env.isTest) {
        console.error('[error]', safeLogMessage(error));
    }

    return fail(res, 500, 'An unexpected error occurred. Please try again later.');
}

module.exports = { apiNotFound, errorHandler };
