'use strict';

const express = require('express');
const { body } = require('express-validator');
const contactController = require('../controllers/contactController');
const { validateRequest } = require('../utils/validate');

const router = express.Router();

router.post('/', [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Please enter your name.'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email.'),
    body('subject').trim().isLength({ min: 2, max: 150 }).withMessage('Please enter a subject.'),
    body('message').trim().isLength({ min: 10, max: 2000 }).withMessage('Message must be between 10 and 2000 characters.')
], validateRequest, contactController.create);

module.exports = router;
