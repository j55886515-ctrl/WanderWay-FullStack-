'use strict';

const express = require('express');
const { body } = require('express-validator');
const feedbackController = require('../controllers/feedbackController');
const { optionalAuth } = require('../middleware/auth');
const { validateRequest } = require('../utils/validate');

const router = express.Router();

router.get('/', feedbackController.list);

router.post('/', optionalAuth, [
    body('name').optional({ checkFalsy: true }).trim().isLength({ max: 80 }),
    body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail().withMessage('Please enter a valid email.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Please select a rating from 1 to 5.'),
    body('message').trim().isLength({ min: 5, max: 2000 }).withMessage('Please write a few words about your experience.')
], validateRequest, feedbackController.create);

module.exports = router;
