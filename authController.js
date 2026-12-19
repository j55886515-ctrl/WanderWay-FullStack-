'use strict';

const bcrypt = require('bcrypt');
const User = require('../models/User');
const Profile = require('../models/Profile');
const { setAuthCookie, clearAuthCookie, signToken } = require('../middleware/auth');
const { ok, fail } = require('../utils/response');

exports.signup = async (req, res, next) => {
    try {
        const name = String(req.body.name).trim();
        const email = String(req.body.email).trim().toLowerCase();
        const password = String(req.body.password);

        const existing = await User.findOne({ email });
        if (existing) {
            return fail(res, 409, 'An account with this email already exists.');
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({ name, email, passwordHash });
        await Profile.create({ user: user._id });

        setAuthCookie(res, signToken(user));
        return ok(res, { user: user.toPublic() }, 201);
    } catch (error) {
        return next(error);
    }
};

exports.login = async (req, res, next) => {
    try {
        const email = String(req.body.email).trim().toLowerCase();
        const password = String(req.body.password);

        const user = await User.findOne({ email }).select('+passwordHash');
        const valid = user ? await user.comparePassword(password) : false;
        if (!user || !valid) {
            return fail(res, 401, 'Invalid email or password.');
        }

        setAuthCookie(res, signToken(user));
        return ok(res, { user: user.toPublic() });
    } catch (error) {
        return next(error);
    }
};

exports.logout = async (req, res) => {
    clearAuthCookie(res);
    return ok(res, { message: 'You have been logged out.' });
};

exports.me = async (req, res) => {
    return ok(res, { user: req.user.toPublic() });
};
