'use strict';

const SavedTrip = require('../models/SavedTrip');
const { ok, fail } = require('../utils/response');

exports.create = async (req, res, next) => {
    try {
        const { destination, duration, budget, travelType, travelers, itinerary } = req.body;
        const trip = await SavedTrip.create({
            user: req.user._id,
            destination,
            duration,
            budget,
            travelType,
            travelers,
            itinerary,
            estimatedExpenses: itinerary.expenses || {},
            source: req.body.source === 'ai' ? 'ai' : 'fallback'
        });
        return ok(res, { trip: trip.toObject() }, 201);
    } catch (error) {
        return next(error);
    }
};

exports.list = async (req, res, next) => {
    try {
        const trips = await SavedTrip.find({ user: req.user._id })
            .sort({ createdAt: -1 })
            .select('destination duration budget travelType travelers source createdAt updatedAt itinerary estimatedExpenses');
        return ok(res, { trips });
    } catch (error) {
        return next(error);
    }
};

exports.get = async (req, res, next) => {
    try {
        const trip = await SavedTrip.findOne({ _id: req.params.id, user: req.user._id });
        if (!trip) return fail(res, 404, 'Saved trip not found.');
        return ok(res, { trip });
    } catch (error) {
        return next(error);
    }
};

exports.remove = async (req, res, next) => {
    try {
        const trip = await SavedTrip.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!trip) return fail(res, 404, 'Saved trip not found.');
        return ok(res, { message: 'Saved trip deleted.' });
    } catch (error) {
        return next(error);
    }
};
