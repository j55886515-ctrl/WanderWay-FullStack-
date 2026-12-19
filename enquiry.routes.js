'use strict';

const express = require('express');
const { body, query } = require('express-validator');
const enquiryController = require('../controllers/enquiryController');
const { optionalAuth } = require('../middleware/auth');
const { enquiryLimiter } = require('../middleware/rateLimit');
const { validateRequest } = require('../utils/validate');
const { isDateString, dateQuery, dateBody, contactOptional } = require('./validators');

const router = express.Router();

function checkReturnDate(source) {
    return (value, { req }) => {
        const data = source === 'query' ? req.query : req.body;
        if (!value) {
            if (data.tripType === 'Round Trip') throw new Error('Return date is required for a round trip.');
            return true;
        }
        if (!isDateString(value)) throw new Error('Return date must be a valid date (YYYY-MM-DD).');
        if (data.departureDate && isDateString(data.departureDate) && new Date(value) <= new Date(data.departureDate)) {
            throw new Error('Return date must be after departure date.');
        }
        return true;
    };
}

function checkCheckOut(source) {
    return (value, { req }) => {
        const data = source === 'query' ? req.query : req.body;
        if (!isDateString(value)) throw new Error('Check-out date must be a valid date (YYYY-MM-DD).');
        if (data.checkIn && isDateString(data.checkIn) && new Date(value) <= new Date(data.checkIn)) {
            throw new Error('Check-out date must be after check-in date.');
        }
        return true;
    };
}

const flightSearchValidation = [
    query('from').trim().notEmpty().withMessage('Departure city is required.'),
    query('to').trim().notEmpty().withMessage('Destination city is required.')
        .custom((value, { req }) => {
            if (String(value).toLowerCase() === String(req.query.from || '').toLowerCase()) {
                throw new Error('Departure and destination cities must be different.');
            }
            return true;
        }),
    query('tripType').isIn(['One Way', 'Round Trip']).withMessage('Please choose a valid trip type.'),
    dateQuery('departureDate', 'Departure date'),
    query('returnDate').custom(checkReturnDate('query')),
    query('passengers').isInt({ min: 1, max: 10 }).withMessage('Passengers must be between 1 and 10.')
];

router.get('/flights/search', flightSearchValidation, validateRequest, enquiryController.searchFlights);

router.post('/flights/enquiries', enquiryLimiter, optionalAuth, [
    body('from').trim().notEmpty().withMessage('Departure city is required.'),
    body('to').trim().notEmpty().withMessage('Destination city is required.')
        .custom((value, { req }) => {
            if (String(value).toLowerCase() === String(req.body.from || '').toLowerCase()) {
                throw new Error('Departure and destination cities must be different.');
            }
            return true;
        }),
    body('tripType').isIn(['One Way', 'Round Trip']),
    dateBody('departureDate', 'Departure date'),
    body('returnDate').custom(checkReturnDate('body')),
    body('passengers').isInt({ min: 1, max: 10 }),
    body('selectedFlight').optional({ checkFalsy: true }).isLength({ max: 120 }),
    ...contactOptional
], validateRequest, enquiryController.createFlightEnquiry);

const stayValidation = [
    query('destination').trim().notEmpty().withMessage('Destination is required.'),
    dateQuery('checkIn', 'Check-in date'),
    query('checkOut').custom(checkCheckOut('query')),
    query('guests').isInt({ min: 1, max: 10 }),
    query('rooms').isInt({ min: 1, max: 10 })
];

router.get('/stays/search', stayValidation, validateRequest, enquiryController.searchStays);

router.post('/stays/enquiries', enquiryLimiter, optionalAuth, [
    body('destination').trim().notEmpty().withMessage('Destination is required.'),
    dateBody('checkIn', 'Check-in date'),
    body('checkOut').custom(checkCheckOut('body')),
    body('guests').isInt({ min: 1, max: 10 }),
    body('rooms').isInt({ min: 1, max: 10 }),
    body('selectedStay').optional({ checkFalsy: true }).isLength({ max: 120 }),
    ...contactOptional
], validateRequest, enquiryController.createStayEnquiry);

router.post('/guides/enquiries', enquiryLimiter, optionalAuth, [
    body('guideName').trim().notEmpty().withMessage('Guide name is required.').isLength({ max: 80 }),
    body('guideLocation').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
    body('fullDayRate').optional({ checkFalsy: true }).trim().isLength({ max: 40 }),
    body('destination').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
    ...contactOptional
], validateRequest, enquiryController.createGuideEnquiry);

module.exports = router;
