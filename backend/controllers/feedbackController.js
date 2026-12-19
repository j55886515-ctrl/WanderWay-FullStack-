'use strict';

const Feedback = require('../models/Feedback');
const { ok } = require('../utils/response');

exports.create = async (req, res, next) => {
    try {
        const feedback = await Feedback.create({
            user: req.user ? req.user._id : null,
            name: req.body.name || (req.user ? req.user.name : 'Traveller'),
            email: req.user ? req.user.email : String(req.body.email || '').trim().toLowerCase(),
            rating: req.body.rating,
            message: req.body.message
        });
        return ok(res, { id: feedback._id.toString(), message: 'Thank you for your feedback!' }, 201);
    } catch (error) {
        return next(error);
    }
};

exports.list = async (req, res, next) => {
    try {
        const feedbacks = await Feedback.find()
            .sort({ createdAt: -1 })
            .limit(20)
            .select('name rating message createdAt');
        return ok(res, { feedbacks });
    } catch (error) {
        return next(error);
    }
};
