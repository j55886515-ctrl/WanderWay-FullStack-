'use strict';

const express = require('express');
const { body, param, query } = require('express-validator');
const wishlistController = require('../controllers/wishlistController');
const { requireAuth } = require('../middleware/auth');
const { validateRequest } = require('../utils/validate');
const { destinationBody } = require('./validators');

const router = express.Router();
router.use(requireAuth);

router.get('/', wishlistController.list);

router.post('/', [
    destinationBody,
    body('name').optional({ checkFalsy: true }).trim().isLength({ max: 120 }),
    body('image').optional({ checkFalsy: true }).isLength({ max: 1000 }),
    body('description').optional({ checkFalsy: true }).trim().isLength({ max: 500 })
], validateRequest, wishlistController.add);

router.delete('/', [
    query('destination').trim().notEmpty().withMessage('Destination is required.')
], validateRequest, wishlistController.removeByDestination);

router.delete('/:id', [param('id').isMongoId().withMessage('Invalid wishlist identifier.')], validateRequest, wishlistController.remove);

module.exports = router;
