'use strict';

const Profile = require('../models/Profile');
const { ok } = require('../utils/response');

const DEFAULTS = {
    phone: '',
    city: '',
    country: '',
    bio: '',
    travelPreferences: []
};

async function getProfileData(user) {
    const profile = await Profile.findOne({ user: user._id }).lean();
    return {
        user: user.toPublic(),
        profile: { ...DEFAULTS, ...(profile || {}), _id: profile ? profile._id.toString() : null }
    };
}

exports.get = async (req, res, next) => {
    try {
        return ok(res, await getProfileData(req.user));
    } catch (error) {
        return next(error);
    }
};

exports.update = async (req, res, next) => {
    try {
        const allowed = ['phone', 'city', 'country', 'bio', 'travelPreferences'];
        const update = {};
        for (const field of allowed) {
            if (Object.prototype.hasOwnProperty.call(req.body, field)) {
                update[field] = req.body[field];
            }
        }
        if (Array.isArray(update.travelPreferences)) {
            update.travelPreferences = update.travelPreferences
                .map((item) => String(item).trim())
                .filter(Boolean)
                .slice(0, 10);
        }

        if (typeof req.body.name === 'string') {
            req.user.name = req.body.name.trim();
            await req.user.save();
        }

        if (Object.keys(update).length) {
            await Profile.findOneAndUpdate(
                { user: req.user._id },
                { $set: update },
                { new: true, upsert: true, setDefaultsOnInsert: true, runValidators: true }
            );
        }

        return ok(res, await getProfileData(req.user));
    } catch (error) {
        return next(error);
    }
};
