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
let tripId;

const user = {
    name: 'Hardening Traveller',
    email: 'hardening@example.com',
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
});

test.after(async () => {
    await disconnectDB();
    if (mongod) await mongod.stop();
});

test('successful login restores the same account', async () => {
    const response = await request(app).post('/api/v1/auth/login').send({
        email: user.email.toUpperCase(),
        password: user.password
    });
    assert.equal(response.status, 200, JSON.stringify(response.body));
    assert.equal(response.body.data.user.email, user.email);
});

test('confirmPassword mismatch is rejected', async () => {
    const response = await request(app).post('/api/v1/auth/signup').send({
        name: 'Mismatch User',
        email: 'mismatch@example.com',
        password: 'Password123!',
        confirmPassword: 'Different123!'
    });
    assert.equal(response.status, 400);
    assert.ok(response.body.error.details.some((d) => d.field === 'confirmPassword'));
});

test('duplicate email is rejected case-insensitively', async () => {
    const response = await request(app).post('/api/v1/auth/signup').send({
        name: 'Case Duplicate',
        email: '  HARDENING@EXAMPLE.COM  ',
        password: 'Password123!',
        confirmPassword: 'Password123!'
    });
    assert.equal(response.status, 409);
});

test('signup cookie is HttpOnly and not readable by JavaScript', async () => {
    const response = await request(app).post('/api/v1/auth/signup').send({
        name: 'Cookie User',
        email: 'cookie@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
    });
    assert.equal(response.status, 201);
    const cookies = response.headers['set-cookie'] || [];
    assert.ok(cookies.some((value) => value.startsWith('ww_token=') && value.includes('HttpOnly')));
});

test('profile routes require authentication', async () => {
    const get = await request(app).get('/api/v1/profile');
    assert.equal(get.status, 401);
    const put = await request(app).put('/api/v1/profile').send({ city: 'Nowhere' });
    assert.equal(put.status, 401);
});

test('profile validation rejects oversized travel preferences', async () => {
    const response = await agent.put('/api/v1/profile').send({
        travelPreferences: ['x'.repeat(41)]
    });
    assert.equal(response.status, 400);
});

test('impossible calendar dates are rejected', async () => {
    const response = await request(app).get('/api/v1/enquiries/flights/search').query({
        from: 'Delhi',
        to: 'Goa',
        tripType: 'One Way',
        departureDate: '2027-02-31',
        passengers: 2
    });
    assert.equal(response.status, 400);
});

test('another user cannot delete a private saved trip', async () => {
    const created = await agent.post('/api/v1/trips').send({
        destination: 'Japan',
        duration: 2,
        budget: 30000,
        travelType: 'culture',
        travelers: 2,
        itinerary: { days: [], expenses: {} },
        source: 'fallback'
    });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    tripId = created.body.data.trip._id;

    const secondSignup = await otherAgent.post('/api/v1/auth/signup').send({
        name: 'Second Traveller',
        email: 'second@example.com',
        password: 'Password123!',
        confirmPassword: 'Password123!'
    });
    assert.equal(secondSignup.status, 201);

    const denied = await otherAgent.delete(`/api/v1/trips/${tripId}`);
    assert.equal(denied.status, 404);

    const stillThere = await agent.get(`/api/v1/trips/${tripId}`);
    assert.equal(stillThere.status, 200);
});

test('a tampered cookie is treated as anonymous on public feedback', async () => {
    const response = await request(app)
        .post('/api/v1/feedback')
        .set('Cookie', 'ww_token=not-a-real-jwt')
        .send({ name: 'Anonymous Reviewer', rating: 4, message: 'Stored despite an invalid cookie.' });
    assert.equal(response.status, 201, JSON.stringify(response.body));

    const listed = await request(app).get('/api/v1/feedback');
    assert.equal(listed.status, 200);
    assert.ok(listed.body.data.feedbacks.some((f) => f.message === 'Stored despite an invalid cookie.'));
});

test('CORS allows configured origins and rejects unknown origins', async () => {
    const allowed = await request(app).get('/api/v1/health').set('Origin', 'http://localhost:5000');
    assert.equal(allowed.headers['access-control-allow-origin'], 'http://localhost:5000');
    assert.equal(allowed.headers['access-control-allow-credentials'], 'true');

    const denied = await request(app).get('/api/v1/health').set('Origin', 'https://evil.example');
    assert.equal(denied.headers['access-control-allow-origin'], undefined);
});

test('backend and dependency files are not served statically', async () => {
    const backendFile = await request(app).get('/backend/app.js');
    assert.equal(backendFile.status, 404);
    const dependencyFile = await request(app).get('/node_modules/express/package.json');
    assert.equal(dependencyFile.status, 404);
    const envFile = await request(app).get('/backend/.env');
    assert.equal(envFile.status, 404);
});

test('unknown API routes return JSON 404; protected pages redirect unauthenticated visitors to login', async () => {
    const api = await request(app).get('/api/v1/does-not-exist');
    assert.equal(api.status, 404);
    assert.equal(api.body.success, false);

    const page = await request(app).get('/does-not-exist.html');
    assert.equal(page.status, 302);
    assert.match(String(page.headers.location || ''), /^\/login\.html\?next=/);

    const loggedIn = request.agent(app);
    await loggedIn.post('/api/v1/auth/signup').send({
        name: 'Page Tester',
        email: 'page-tester@example.com',
        password: 'Password123!'
    });
    const authedPage = await loggedIn.get('/does-not-exist.html');
    assert.equal(authedPage.status, 404);
    assert.match(authedPage.headers['content-type'] || '', /text/);
});
