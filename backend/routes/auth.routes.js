'use strict';

const express = require('express');
const { body } = require('express-validator');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/auth');
const { ensureDb } = require('../middleware/db');
const { authLimiter } = require('../middleware/rateLimit');
const { validateRequest } = require('../utils/validate');

const router = express.Router();

router.post('/signup', authLimiter, ensureDb, [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email.'),
    body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters.'),
    body('confirmPassword')
        .optional()
        .custom((value, { req }) => value === req.body.password)
        .withMessage('Passwords do not match.')
], validateRequest, authController.signup);

router.post('/login', authLimiter, ensureDb, [
    body('email').trim().isEmail().normalizeEmail().withMessage('Please enter a valid email.'),
    body('password').notEmpty().withMessage('Password is required.')
], validateRequest, authController.login);

// Logout only clears the HttpOnly cookie, so it must work without MongoDB.
router.post('/logout', authController.logout);
router.get('/me', ensureDb, requireAuth, authController.me);

module.exports = router;
