'use strict';

process.env.NODE_ENV = 'test';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const env = require('../config/env');
const { redact } = require('../config/db');

test('canonical backend/.env is loaded when it exists', (t) => {
    const canonical = path.resolve(__dirname, '..', '.env');
    if (!fs.existsSync(canonical)) {
        t.skip('No local backend/.env in this environment');
        return;
    }
    assert.ok(
        env.envFilesLoaded.some((file) => path.resolve(file) === canonical),
        'backend/.env must be a loaded environment source'
    );
});

test('configured MONGO_URI is exposed to the backend', (t) => {
    if (!env.mongoUri) {
        t.skip('No MONGO_URI configured in this environment');
        return;
    }
    assert.equal(typeof env.mongoUri, 'string');
    assert.ok(env.mongoUri.length > 0);
});

test('error redaction never prints connection credentials', () => {
    const fake = 'mongodb+srv://user:super-secret@cluster.example.mongodb.net/wanderway';
    const output = redact(`Connection failed for ${fake}`);
    assert.ok(!output.includes('super-secret'));
    assert.ok(output.includes('<redacted>'));
});
