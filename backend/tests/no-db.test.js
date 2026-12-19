'use strict';

process.env.NODE_ENV = 'test';
delete process.env.MONGO_URI;
delete process.env.OPENAI_API_KEY;

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../app');

const app = createApp();

test('planner still generates itineraries when MongoDB is not connected', async () => {
    const response = await request(app).post('/api/v1/planner/generate').send({
        destination: 'Italy',
        duration: 3,
        budget: 50000,
        travelType: 'culture',
        travelers: 2
    });

    assert.equal(response.status, 200);
    assert.equal(response.body.data.source, 'fallback');
    assert.equal(response.body.data.itinerary.days.length, 3);
    assert.match(response.body.data.notice, /not configured/);
});

test('data routes explain that MongoDB is not connected', async () => {
    const response = await request(app).get('/api/v1/trips');
    assert.equal(response.status, 503);
    assert.match(response.body.error.message, /MONGO_URI/);
});

test('static flight and stay samples work without MongoDB', async () => {
    const flights = await request(app).get('/api/v1/enquiries/flights/search')
        .query({ from: 'Delhi', to: 'Goa', tripType: 'One Way', departureDate: '2027-01-10', passengers: 2 });
    assert.equal(flights.status, 200);
    assert.equal(flights.body.data.demo, true);

    const stays = await request(app).get('/api/v1/enquiries/stays/search')
        .query({ destination: 'Goa', checkIn: '2027-01-10', checkOut: '2027-01-13', guests: 2, rooms: 1 });
    assert.equal(stays.status, 200);
    assert.equal(stays.body.data.demo, true);
});

test('logout clears the cookie even when MongoDB is not connected', async () => {
    const response = await request(app).post('/api/v1/auth/logout');
    assert.equal(response.status, 200);
    const cookies = response.headers['set-cookie'] || [];
    assert.ok(cookies.some((value) => value.startsWith('ww_token=') && value.includes('Expires=Thu, 01 Jan 1970')));
});
