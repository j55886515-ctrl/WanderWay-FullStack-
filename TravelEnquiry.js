'use strict';

const mongoose = require('mongoose');

const travelEnquirySchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
    },
    type: {
        type: String,
        required: true,
        enum: ['flight', 'stay', 'guide']
    },
    details: { type: mongoose.Schema.Types.Mixed, required: true },
    contactName: { type: String, trim: true, maxlength: 80, default: '' },
    contactEmail: { type: String, trim: true, lowercase: true, maxlength: 120, default: '' },
    message: { type: String, trim: true, maxlength: 1000, default: '' },
    status: { type: String, enum: ['enquiry', 'reviewed'], default: 'enquiry' }
}, { timestamps: true });

travelEnquirySchema.index({ user: 1, createdAt: -1 });
travelEnquirySchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('TravelEnquiry', travelEnquirySchema);
