'use strict';

const express = require('express');
const env = require('../config/env');
const { isDbConnected } = require('../config/db');
const { apiLimiter } = require('../middleware/rateLimit');
const { ensureDb } = require('../middleware/db');
const { ok } = require('../utils/response');
const { apiNotFound } = require('../middleware/error');

const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');
const plannerRoutes = require('./planner.routes');
const tripsRoutes = require('./trips.routes');
const wishlistRoutes = require('./wishlist.routes');
const contactRoutes = require('./contact.routes');
const feedbackRoutes = require('./feedback.routes');
const enquiryRoutes = require('./enquiry.routes');

const router = express.Router();

router.get('/health', (req, res) => ok(res, {
    status: 'ok',
    db: isDbConnected() ? 'connected' : 'disconnected',
    ai: env.openaiApiKey ? 'configured' : 'not configured (rule-based planner fallback available)'
}));

// The planner, health check, demo sample searches and logout are stateless.
// Auth routes apply their own per-endpoint DB guard so logout still clears the
// cookie even if MongoDB is temporarily unavailable.
router.use(apiLimiter);
router.use('/planner', plannerRoutes);
router.use('/auth', authRoutes);
router.use(ensureDb);

router.use('/profile', profileRoutes);
router.use('/trips', tripsRoutes);
router.use('/wishlist', wishlistRoutes);
router.use('/contact', contactRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/enquiries', enquiryRoutes);

router.use(apiNotFound);

module.exports = router;
