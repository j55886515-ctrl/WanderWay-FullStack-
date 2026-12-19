'use strict';

const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    destination: { type: String, required: true, trim: true, maxlength: 120 },
    destinationKey: { type: String, required: true, trim: true, lowercase: true },
    name: { type: String, trim: true, maxlength: 120, default: '' },
    image: { type: String, trim: true, maxlength: 1000, default: '' },
    description: { type: String, trim: true, maxlength: 500, default: '' }
}, { timestamps: true });

wishlistSchema.index({ user: 1, destinationKey: 1 }, { unique: true });

module.exports = mongoose.model('Wishlist', wishlistSchema);
