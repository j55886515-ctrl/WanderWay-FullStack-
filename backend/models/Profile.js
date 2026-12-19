'use strict';

const mongoose = require('mongoose');

const profileSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        unique: true
    },
    phone: { type: String, trim: true, maxlength: 30, default: '' },
    city: { type: String, trim: true, maxlength: 80, default: '' },
    country: { type: String, trim: true, maxlength: 80, default: '' },
    bio: { type: String, trim: true, maxlength: 600, default: '' },
    travelPreferences: [{ type: String, trim: true, maxlength: 40 }]
}, { timestamps: true });

module.exports = mongoose.model('Profile', profileSchema);
