'use strict';

const mongoose = require('mongoose');

const savedTripSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    destination: { type: String, required: true, trim: true, maxlength: 120 },
    duration: { type: Number, required: true, min: 1, max: 30 },
    budget: { type: Number, required: true, min: 1000 },
    travelType: { type: String, required: true, trim: true, maxlength: 40 },
    travelers: { type: Number, required: true, min: 1, max: 30 },
    itinerary: { type: mongoose.Schema.Types.Mixed, required: true },
    estimatedExpenses: { type: mongoose.Schema.Types.Mixed, default: {} },
    source: { type: String, enum: ['ai', 'fallback'], default: 'fallback' }
}, { timestamps: true });

savedTripSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('SavedTrip', savedTripSchema);
