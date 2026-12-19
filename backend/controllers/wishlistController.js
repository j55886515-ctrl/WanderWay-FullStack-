'use strict';

const Wishlist = require('../models/Wishlist');
const { ok, fail } = require('../utils/response');

function destinationKey(value) {
    return String(value).trim().toLowerCase().replace(/\s+/g, ' ');
}

exports.list = async (req, res, next) => {
    try {
        const items = await Wishlist.find({ user: req.user._id }).sort({ createdAt: -1 });
        return ok(res, { items });
    } catch (error) {
        return next(error);
    }
};

exports.add = async (req, res, next) => {
    try {
        const { destination, name, image, description } = req.body;
        const key = destinationKey(destination);

        const existing = await Wishlist.findOne({ user: req.user._id, destinationKey: key });
        if (existing) {
            return ok(res, { item: existing, alreadySaved: true });
        }

        const item = await Wishlist.create({
            user: req.user._id,
            destination,
            destinationKey: key,
            name: name || destination,
            image: image || '',
            description: description || ''
        });
        return ok(res, { item, alreadySaved: false }, 201);
    } catch (error) {
        return next(error);
    }
};

exports.remove = async (req, res, next) => {
    try {
        const item = await Wishlist.findOneAndDelete({ _id: req.params.id, user: req.user._id });
        if (!item) return fail(res, 404, 'Wishlist item not found.');
        return ok(res, { message: 'Destination removed from your wishlist.' });
    } catch (error) {
        return next(error);
    }
};

exports.removeByDestination = async (req, res, next) => {
    try {
        const key = destinationKey(req.query.destination);
        const item = await Wishlist.findOneAndDelete({ user: req.user._id, destinationKey: key });
        if (!item) return fail(res, 404, 'Wishlist item not found.');
        return ok(res, { message: 'Destination removed from your wishlist.' });
    } catch (error) {
        return next(error);
    }
};
