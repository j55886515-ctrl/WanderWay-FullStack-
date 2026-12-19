'use strict';

process.env.NODE_ENV = 'test';
delete process.env.MONGO_URI;
delete process.env.OPENAI_API_KEY;

const test = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');
const { createApp } = require('../app');
const { connectDB, disconnectDB } = require('../config/db');

let mongod;
let app;
let agent;
let otherAgent;
let savedTripId;
let itinerary;

const user = {
    name: 'Test Traveller',
    email: 'traveller@example.com',
    password: 'Password123!',
    confirmPassword: 'Password123!'
};

test.before(async () => {
    mongod = await MongoMemoryServer.create();
    await connectDB(mongod.getUri());
    app = createApp();
    agent = request.agent(app);
    otherAgent = request.agent(app);

    const signup = await agent.post('/api/v1/auth/signup').send(user);
    assert.equal(signup.status, 201, JSON.stringify(signup.body));

    const plan = await agent.post('/api/v1/planner/generate').send({
        destination: 'Japan',
        duration: 3,
        budget: 30000,
        travelType: 'culture',
        travelers: 2
    });
    itinerary = plan.body.data.itinerary;
});

test.after(async () => {
    await disconnectDB();
    if (mongod) await mongod.stop();
});

test('health endpoint reports database state', async () => {
    const response = await request(app).get('/api/v1/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.data.db, 'connected');
});

test('duplicate signup is rejected', async () => {
    const response = await request(app).post('/api/v1/auth/signup').send(user);
    assert.equal(response.status, 409);
});

test('incorrect login is rejected', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({
        email: user.email,
        password: 'WrongPassword123!'
    });
    assert.equal(response.status, 401);
});

test('authentication persists through the session cookie', async () => {
    const response = await agent.get('/api/v1/auth/me');
    assert.equal(response.status, 200);
    assert.equal(response.body.data.user.email, user.email);
});

test('protected routes reject unauthenticated requests', async () => {
    const response = await request(app).get('/api/v1/trips');
    assert.equal(response.status, 401);
});

test('profile can be retrieved and updated', async () => {
    const updated = await agent.put('/api/v1/profile').send({
        city: 'Chennai',
        country: 'India',
        bio: 'Love cultural trips',
        travelPreferences: ['culture', 'food']
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.profile.city, 'Chennai');
    assert.deepEqual(updated.body.data.profile.travelPreferences, ['culture', 'food']);

    const fetched = await agent.get('/api/v1/profile');
    assert.equal(fetched.status, 200);
    assert.equal(fetched.body.data.user.name, user.name);
});

test('planner generates a rule-based itinerary when no AI key exists', async () => {
    const response = await agent.post('/api/v1/planner/generate').send({
        destination: 'Thailand',
        duration: 4,
        budget: 50000,
        travelType: 'relaxation',
        travelers: 3
    });
    assert.equal(response.status, 200);
    assert.equal(response.body.data.itinerary.days.length, 4);
    assert.equal(response.body.data.source, 'fallback');
    assert.ok(response.body.data.notice.includes('fallback'));
});

test('planner rejects invalid input', async () => {
    const response = await agent.post('/api/v1/planner/generate').send({
        destination: '',
        duration: 0,
        budget: 10,
        travelType: 'unknown',
        travelers: 0
    });
    assert.equal(response.status, 400);
    assert.equal(response.body.success, false);
});

test('saved trips can be created, listed, opened and deleted', async () => {
    const created = await agent.post('/api/v1/trips').send({
        destination: 'Japan',
        duration: 3,
        budget: 30000,
        travelType: 'culture',
        travelers: 2,
        itinerary,
        source: 'fallback'
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    savedTripId = created.body.data.trip._id;

    const list = await agent.get('/api/v1/trips');
    assert.equal(list.status, 200);
    assert.equal(list.body.data.trips.length, 1);

    const opened = await agent.get(`/api/v1/trips/${savedTripId}`);
    assert.equal(opened.status, 200);
    assert.equal(opened.body.data.trip.itinerary.days.length, 3);

    const removed = await agent.delete(`/api/v1/trips/${savedTripId}`);
    assert.equal(removed.status, 200);

    const afterDelete = await agent.get(`/api/v1/trips/${savedTripId}`);
    assert.equal(afterDelete.status, 404);
});

test('another user cannot open a private saved trip', async () => {
    const secondSignup = await otherAgent.post('/api/v1/auth/signup').send({
        name: 'Second Traveller',
        email: 'second@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
    });
    assert.equal(secondSignup.status, 201);

    const trip = await agent.post('/api/v1/trips').send({
        destination: 'Italy',
        duration: 3,
        budget: 30000,
        travelType: 'culture',
        travelers: 1,
        itinerary
    });
    assert.equal(trip.status, 201);

    const denied = await otherAgent.get(`/api/v1/trips/${trip.body.data.trip._id}`);
    assert.equal(denied.status, 404);
});

test('wishlist prevents duplicates and supports removal', async () => {
    const item = { destination: 'Bali', name: 'Bali', description: 'Beaches' };
    const first = await agent.post('/api/v1/wishlist').send(item);
    assert.equal(first.status, 201);
    assert.equal(first.body.data.alreadySaved, false);

    const duplicate = await agent.post('/api/v1/wishlist').send(item);
    assert.equal(duplicate.status, 200);
    assert.equal(duplicate.body.data.alreadySaved, true);

    const list = await agent.get('/api/v1/wishlist');
    assert.equal(list.status, 200);
    assert.equal(list.body.data.items.length, 1);

    const removed = await agent.delete(`/api/v1/wishlist/${first.body.data.item._id}`);
    assert.equal(removed.status, 200);

    const after = await agent.get('/api/v1/wishlist');
    assert.equal(after.body.data.items.length, 0);
});

test('contact messages are stored and validated', async () => {
    const sent = await agent.post('/api/v1/contact').send({
        name: 'Visitor One',
        email: 'visitor@example.com',
        subject: 'Question about trips',
        message: 'Hello, I would like to know more about the planner.'
    });
    assert.equal(sent.status, 201);

    const invalid = await agent.post('/api/v1/contact').send({ name: '', email: 'bad' });
    assert.equal(invalid.status, 400);
});

test('feedback is stored and publicly listed', async () => {
    const sent = await agent.post('/api/v1/feedback').send({
        name: 'Visitor One',
        rating: 5,
        message: 'Loved exploring the destinations.'
    });
    assert.equal(sent.status, 201);

    const list = await request(app).get('/api/v1/feedback');
    assert.equal(list.status, 200);
    assert.ok(list.body.data.feedbacks.some((entry) => entry.rating === 5));
});

test('flight search and enquiry endpoints work and label samples as demo', async () => {
    const search = await agent.get('/api/v1/enquiries/flights/search').query({
        from: 'Chennai',
        to: 'Dubai',
        tripType: 'One Way',
        departureDate: '2026-12-25',
        passengers: 2
    });
    assert.equal(search.status, 200);
    assert.equal(search.body.data.demo, true);
    assert.equal(search.body.data.results.length, 3);

    const invalid = await agent.get('/api/v1/enquiries/flights/search').query({
        from: 'Chennai',
        to: 'Chennai',
        tripType: 'One Way',
        departureDate: 'not-a-date',
        passengers: 2
    });
    assert.equal(invalid.status, 400);

    const enquiry = await agent.post('/api/v1/enquiries/flights/enquiries').send({
        from: 'Chennai',
        to: 'Dubai',
        tripType: 'One Way',
        departureDate: '2026-12-25',
        passengers: 2,
        selectedFlight: 'IndiGo'
    });
    assert.equal(enquiry.status, 201);
});

test('stay search and enquiry endpoints work', async () => {
    const search = await agent.get('/api/v1/enquiries/stays/search').query({
        destination: 'Bali',
        checkIn: '2026-12-20',
        checkOut: '2026-12-25',
        guests: 2,
        rooms: 1
    });
    assert.equal(search.status, 200);
    assert.equal(search.body.data.demo, true);
    assert.ok(search.body.data.results.some((stay) => stay.type === 'homestay'));

    const invalid = await agent.get('/api/v1/enquiries/stays/search').query({
        destination: 'Bali',
        checkIn: '2026-12-25',
        checkOut: '2026-12-20',
        guests: 2,
        rooms: 1
    });
    assert.equal(invalid.status, 400);

    const enquiry = await agent.post('/api/v1/enquiries/stays/enquiries').send({
        destination: 'Bali',
        checkIn: '2026-12-20',
        checkOut: '2026-12-25',
        guests: 2,
        rooms: 1,
        selectedStay: 'Private Villa'
    });
    assert.equal(enquiry.status, 201);
});

test('tour guide enquiries are stored', async () => {
    const enquiry = await agent.post('/api/v1/enquiries/guides/enquiries').send({
        guideName: 'Yuki Tanaka',
        guideLocation: 'JAPAN',
        fullDayRate: '₹3,000',
        destination: 'Japan'
    });
    assert.equal(enquiry.status, 201);
});

test('logout ends the session', async () => {
    const logout = await agent.post('/api/v1/auth/logout');
    assert.equal(logout.status, 200);
    const me = await agent.get('/api/v1/auth/me');
    assert.equal(me.status, 401);
});

test('invalid API routes return JSON 404 and protected pages require login', async () => {
    const missing = await request(app).get('/api/v1/does-not-exist');
    assert.equal(missing.status, 404);
    assert.equal(missing.body.success, false);

    const guestIndex = await request(app).get('/index.html');
    assert.equal(guestIndex.status, 302);
    assert.match(String(guestIndex.headers.location || ''), /^\/login\.html/);

    // Re-authenticate because the logout test above ends the shared session.
    const relogin = await agent.post('/api/v1/auth/login').send({
        email: user.email,
        password: user.password
    });
    assert.equal(relogin.status, 200);

    const loggedInIndex = await agent.get('/index.html');
    assert.equal(loggedInIndex.status, 200);
    assert.match(loggedInIndex.text, /WanderWay - Explore the World/);
});
