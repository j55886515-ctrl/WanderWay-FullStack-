'use strict';

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const env = require('../config/env');
const { fail } = require('../utils/response');

const COOKIE_NAME = 'ww_token';
const DEFAULT_MAX_AGE = 7 * 24 * 60 * 60 * 1000;

// jsonwebtoken accepts "7d", "12h", "30m", "15s" or a number of seconds.
// The HttpOnly cookie should expire at the same time as the token it carries.
function durationMs(value) {
    if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value * 1000;
    const match = /^(\d+)\s*([smhd])$/i.exec(String(value || '').trim());
    if (!match) return DEFAULT_MAX_AGE;
    const amount = Number(match[1]);
    const unit = { s: 1000, m: 60000, h: 3600000, d: 86400000 }[match[2].toLowerCase()];
    return amount * unit;
}

const MAX_AGE = durationMs(env.jwtExpiresIn);

function cookieOptions() {
    return {
        httpOnly: true,
        secure: env.isProduction,
        sameSite: env.isProduction ? 'none' : 'lax',
        path: '/',
        maxAge: MAX_AGE
    };
}

function signToken(user) {
    return jwt.sign({ sub: user._id.toString() }, env.jwtSecret, {
        expiresIn: env.jwtExpiresIn
    });
}

function setAuthCookie(res, token) {
    res.cookie(COOKIE_NAME, token, cookieOptions());
}

function clearAuthCookie(res) {
    res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: undefined });
}

function extractToken(req) {
    if (req.cookies && req.cookies[COOKIE_NAME]) return req.cookies[COOKIE_NAME];
    const header = req.get('authorization');
    if (header && header.startsWith('Bearer ')) return header.slice(7).trim();
    return null;
}

async function loadUser(req) {
    const token = extractToken(req);
    if (!token) return null;

    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    if (!payload.sub) return null;

    const user = await User.findById(payload.sub);
    if (!user) return null;
    return user;
}

// For HTML page gating only: validates the signed session cookie. If MongoDB is
// temporarily unavailable, a valid signed token is treated as authenticated so
// the page gate does not collapse into a 500; API routes still enforce full auth.
async function getSessionUserForGate(req) {
    const token = extractToken(req);
    if (!token) return null;

    let payload;
    try {
        payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    } catch (error) {
        return null;
    }
    if (!payload || !payload.sub) return null;

    try {
        const user = await User.findById(payload.sub).select('_id');
        return user ? { id: String(user._id) } : null;
    } catch (error) {
        return { id: String(payload.sub), tokenOnly: true };
    }
}

async function requireAuth(req, res, next) {
    try {
        const user = await loadUser(req);
        if (!user) {
            return fail(res, 401, 'Please log in to continue.');
        }
        req.user = user;
        return next();
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return fail(res, 401, 'Your session has expired. Please log in again.');
        }
        if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
            return fail(res, 401, 'Invalid authentication token.');
        }
        return next(error);
    }
}

async function optionalAuth(req, res, next) {
    try {
        req.user = await loadUser(req);
        return next();
    } catch (error) {
        // Only authentication failures become anonymous. Database or other
        // unexpected errors must still be reported instead of being hidden.
        if (error.name === 'TokenExpiredError' || error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
            req.user = null;
            return next();
        }
        return next(error);
    }
}

module.exports = {
    COOKIE_NAME,
    MAX_AGE,
    signToken,
    setAuthCookie,
    clearAuthCookie,
    requireAuth,
    optionalAuth,
    getSessionUserForGate
};
