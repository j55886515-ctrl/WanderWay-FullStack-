'use strict';

const ContactMessage = require('../models/ContactMessage');
const { ok } = require('../utils/response');

exports.create = async (req, res, next) => {
    try {
        const message = await ContactMessage.create({
            name: req.body.name,
            email: String(req.body.email).trim().toLowerCase(),
            subject: req.body.subject,
            message: req.body.message
        });
        return ok(res, { id: message._id.toString(), message: 'Thank you for contacting us. Your message has been saved.' }, 201);
    } catch (error) {
        return next(error);
    }
};
