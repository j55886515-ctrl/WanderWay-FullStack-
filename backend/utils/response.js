'use strict';

function ok(res, data, status = 200, extra = {}) {
    return res.status(status).json({ success: true, data, ...extra });
}

function fail(res, status, message, details) {
    const error = { message };
    if (details !== undefined) error.details = details;
    return res.status(status).json({ success: false, error });
}

module.exports = { ok, fail };
