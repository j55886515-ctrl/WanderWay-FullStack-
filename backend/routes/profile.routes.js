'use strict';

const express = require('express');
const { body } = require('express-validator');
const profileController = require('../controllers/profileController');
const { requireAuth } = require('../middleware/auth');
const { validateRequest } = require('../utils/validate');

const router = express.Router();

router.use(requireAuth);

router.get('/', profileController.get);

router.put('/', [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
    body('phone').optional({ checkFalsy: true }).trim().isLength({ max: 30 }),
    body('city').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
    body('country').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
    body('bio').optional({ checkFalsy: true }).trim().isLength({ max: 600 }),
    body('travelPreferences').optional().isArray({ max: 10 }).withMessage('Travel preferences must be a list of up to 10 items.'),
    body('travelPreferences.*').isString().trim().isLength({ min: 1, max: 40 }).withMessage('Each travel preference must be 1 to 40 characters.')
], validateRequest, profileController.update);

module.exports = router;
