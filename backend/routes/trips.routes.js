'use strict';

const express = require('express');
const { body, param } = require('express-validator');
const tripsController = require('../controllers/tripsController');
const { requireAuth } = require('../middleware/auth');
const { validateRequest } = require('../utils/validate');
const { destinationBody } = require('./validators');
const { TRAVEL_STYLES } = require('../utils/planner');

const router = express.Router();
router.use(requireAuth);

router.post('/', [
    destinationBody,
    body('duration').isInt({ min: 1, max: 30 }),
    body('budget').isInt({ min: 1000, max: 10000000 }),
    body('travelType').isIn(Object.keys(TRAVEL_STYLES)).withMessage('Please choose a valid travel style.'),
    body('travelers').isInt({ min: 1, max: 30 }),
    body('itinerary').isObject().withMessage('A generated itinerary is required.'),
    body('source').optional().isIn(['ai', 'fallback'])
], validateRequest, tripsController.create);

router.get('/', tripsController.list);

router.get('/:id', [param('id').isMongoId().withMessage('Invalid trip identifier.')], validateRequest, tripsController.get);

router.delete('/:id', [param('id').isMongoId().withMessage('Invalid trip identifier.')], validateRequest, tripsController.remove);

module.exports = router;
