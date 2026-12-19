'use strict';

const { isDbConnected } = require('../config/db');
const { fail } = require('../utils/response');

// Stateless routes (planner, health, demo sample searches, logout) are mounted
// before this guard. Everything that reads or stores user data passes through it.
function ensureDb(req, res, next) {
    const path = req.originalUrl.split('?')[0];
    const staticSampleSearch = /\/api\/v1\/enquiries\/(flights|stays)\/search\/?$/.test(path);
    if (staticSampleSearch) return next();

    if (!isDbConnected()) {
        return fail(res, 503, 'MongoDB is not connected. Check the server terminal and /api/v1/health; fix MONGO_URI or Atlas access, then restart the server.');
    }
    return next();
}

module.exports = { ensureDb };
