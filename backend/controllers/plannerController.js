'use strict';

const { generateItinerary } = require('../utils/planner');
const { ok } = require('../utils/response');

exports.generate = async (req, res, next) => {
    try {
        const input = {
            destination: req.body.destination,
            duration: req.body.duration,
            budget: req.body.budget,
            travelType: req.body.travelType,
            travelers: req.body.travelers
        };

        const result = await generateItinerary(input);
        return ok(res, result);
    } catch (error) {
        return next(error);
    }
};
