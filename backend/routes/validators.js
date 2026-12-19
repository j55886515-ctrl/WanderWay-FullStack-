'use strict';

const { body, query } = require('express-validator');

function isDateString(value) {
    const text = String(value || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
    const date = new Date(`${text}T00:00:00Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === text;
}

const destinationBody = body('destination')
    .trim()
    .notEmpty().withMessage('Destination is required.')
    .isLength({ max: 120 }).withMessage('Destination is too long.');

const dateQuery = (field, label) => query(field)
    .custom(isDateString)
    .withMessage(`${label} must be a valid date (YYYY-MM-DD).`);

const dateBody = (field, label) => body(field)
    .custom(isDateString)
    .withMessage(`${label} must be a valid date (YYYY-MM-DD).`);

const contactOptional = [
    body('contactName').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
    body('contactEmail').optional({ checkFalsy: true }).isEmail().withMessage('Please enter a valid contact email.'),
    body('message').optional({ checkFalsy: true }).trim().isLength({ max: 1000 })
];

module.exports = { isDateString, destinationBody, dateQuery, dateBody, contactOptional };
