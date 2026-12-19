'use strict';

const rateLimit = require('express-rate-limit');
const env = require('../config/env');
const { fail } = require('../utils/response');

function createLimiter({ windowMs, limit, message }) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: 'draft-7',
        legacyHeaders: false,
        skip: () => env.isTest,
        handler: (req, res) => fail(res, 429, message)
    });
}

const authLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 20,
    message: 'Too many authentication attempts. Please try again in 15 minutes.'
});

const apiLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    message: 'Too many requests. Please try again in 15 minutes.'
});

const enquiryLimiter = createLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 30,
    message: 'Too many enquiries. Please try again in 15 minutes.'
});

module.exports = { authLimiter, apiLimiter, enquiryLimiter };
