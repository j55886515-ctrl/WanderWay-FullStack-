'use strict';

const { validationResult } = require('express-validator');
const { fail } = require('./response');

function validateRequest(req, res, next) {
    const result = validationResult(req);
    if (result.isEmpty()) return next();

    const details = result.array().map((item) => ({
        field: item.path || item.param,
        message: item.msg
    }));
    return fail(res, 400, 'Please check the submitted data.', details);
}

module.exports = { validateRequest };
