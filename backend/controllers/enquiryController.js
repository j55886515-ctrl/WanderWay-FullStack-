'use strict';

const TravelEnquiry = require('../models/TravelEnquiry');
const { demoNotice, sampleFlights, sampleStays } = require('../utils/samples');
const { ok } = require('../utils/response');

function userId(req) {
    return req.user ? req.user._id : null;
}

function contactFields(body) {
    return {
        contactName: String(body.contactName || '').trim(),
        contactEmail: String(body.contactEmail || '').trim().toLowerCase(),
        message: String(body.message || '').trim()
    };
}

exports.searchFlights = async (req, res) => {
    return ok(res, {
        demo: true,
        notice: demoNotice,
        query: {
            from: req.query.from,
            to: req.query.to,
            tripType: req.query.tripType,
            departureDate: req.query.departureDate,
            returnDate: req.query.returnDate || '',
            passengers: Number(req.query.passengers) || 1
        },
        results: sampleFlights
    });
};

exports.searchStays = async (req, res) => {
    return ok(res, {
        demo: true,
        notice: demoNotice,
        query: {
            destination: req.query.destination,
            checkIn: req.query.checkIn,
            checkOut: req.query.checkOut,
            guests: Number(req.query.guests) || 1,
            rooms: Number(req.query.rooms) || 1
        },
        results: sampleStays
    });
};

exports.createFlightEnquiry = async (req, res, next) => {
    try {
        const enquiry = await TravelEnquiry.create({
            user: userId(req),
            type: 'flight',
            details: {
                from: String(req.body.from).trim(),
                to: String(req.body.to).trim(),
                tripType: req.body.tripType,
                departureDate: req.body.departureDate,
                returnDate: req.body.returnDate || '',
                passengers: Number(req.body.passengers) || 1,
                selectedFlight: req.body.selectedFlight || null
            },
            ...contactFields(req.body)
        });
        return ok(res, { id: enquiry._id.toString(), message: 'Your flight enquiry has been saved. No booking has been made.' }, 201);
    } catch (error) {
        return next(error);
    }
};

exports.createStayEnquiry = async (req, res, next) => {
    try {
        const enquiry = await TravelEnquiry.create({
            user: userId(req),
            type: 'stay',
            details: {
                destination: String(req.body.destination).trim(),
                checkIn: req.body.checkIn,
                checkOut: req.body.checkOut,
                guests: Number(req.body.guests) || 1,
                rooms: Number(req.body.rooms) || 1,
                selectedStay: req.body.selectedStay || null
            },
            ...contactFields(req.body)
        });
        return ok(res, { id: enquiry._id.toString(), message: 'Your stay enquiry has been saved. No reservation has been made.' }, 201);
    } catch (error) {
        return next(error);
    }
};

exports.createGuideEnquiry = async (req, res, next) => {
    try {
        const enquiry = await TravelEnquiry.create({
            user: userId(req),
            type: 'guide',
            details: {
                guideName: String(req.body.guideName).trim(),
                guideLocation: String(req.body.guideLocation || '').trim(),
                fullDayRate: String(req.body.fullDayRate || '').trim(),
                destination: String(req.body.destination || req.body.guideLocation || '').trim()
            },
            ...contactFields(req.body)
        });
        return ok(res, { id: enquiry._id.toString(), message: 'Your guide enquiry has been saved.' }, 201);
    } catch (error) {
        return next(error);
    }
};
