'use strict';

const express = require('express');
const { body } = require('express-validator');
const plannerController = require('../controllers/plannerController');
const { validateRequest } = require('../utils/validate');
const { TRAVEL_STYLES } = require('../utils/planner');

const router = express.Router();

router.post('/generate', [
    body('destination').trim().notEmpty().withMessage('Please choose a destination.').isLength({ max: 120 }),
    body('duration').isInt({ min: 1, max: 30 }).withMessage('Duration must be between 1 and 30 days.'),
    body('budget').isInt({ min: 1000, max: 10000000 }).withMessage('Please select a valid budget.'),
    body('travelType').isIn(Object.keys(TRAVEL_STYLES)).withMessage('Please choose a valid travel style.'),
    body('travelers').isInt({ min: 1, max: 30 }).withMessage('Number of travellers must be between 1 and 30.')
], validateRequest, plannerController.generate);

module.exports = router;
