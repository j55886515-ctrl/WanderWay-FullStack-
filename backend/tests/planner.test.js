'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const env = require('../config/env');
const { buildFallbackItinerary, generateItinerary, getBudgetLabel, TRAVEL_STYLES } = require('../utils/planner');

const baseInput = {
    destination: 'Japan',
    duration: 5,
    budget: 50000,
    travelType: 'culture',
    travelers: 2
};

test('fallback planner produces one day per requested day', () => {
    const result = buildFallbackItinerary(baseInput);
    assert.equal(result.days.length, 5);
    assert.deepEqual(result.days.map((day) => day.day), [1, 2, 3, 4, 5]);
});

test('fallback planner uses the submitted destination, style and travellers', () => {
    const result = buildFallbackItinerary(baseInput);
    assert.match(result.summary, /Japan/);
    assert.match(result.summary, /2 travellers/);
    assert.equal(result.travelTypeLabel, TRAVEL_STYLES.culture);
    assert.ok(result.days.some((day) => day.places.join(' ').length > 0));
});

test('fallback planner returns a complete, budgeted expense breakdown', () => {
    const result = buildFallbackItinerary(baseInput);
    const { accommodation, food, localTransport, activities, total, perPerson } = result.expenses;
    assert.ok(accommodation > 0 && food > 0 && localTransport > 0 && activities > 0);
    assert.equal(total, accommodation + food + localTransport + activities);
    assert.ok(total <= baseInput.budget);
    assert.equal(perPerson, Math.round(total / baseInput.travelers));
});

test('fallback planner changes suggestions with travel style', () => {
    const culture = buildFallbackItinerary(baseInput);
    const relaxation = buildFallbackItinerary({ ...baseInput, travelType: 'relaxation' });
    assert.notDeepEqual(culture.days[0].activities, relaxation.days[0].activities);
});

test('budget labels match the planner form values', () => {
    assert.equal(getBudgetLabel(30000), 'Under ₹30,000');
    assert.equal(getBudgetLabel(200000), 'Above ₹1,00,000');
});

test('AI itinerary is normalized and capped to the selected budget', async () => {
    const originalKey = env.openaiApiKey;
    const originalFetch = global.fetch;
    const originalWarn = console.warn;
    env.openaiApiKey = 'unit-test-placeholder';
    console.warn = () => {};
    global.fetch = async () => ({
        ok: true,
        status: 200,
        json: async () => ({
            choices: [{
                message: {
                    content: JSON.stringify({
                        title: 'AI plan',
                        summary: 'AI summary',
                        days: [{ day: 1, title: 'Day one', places: ['Museum'], activities: ['Walk'], mealSuggestion: 'Local food', tip: 'Book ahead' }],
                        expenses: { accommodation: 90000, food: 50000, localTransport: 20000, activities: 20000 },
                        tips: ['Carry water']
                    })
                }
            }]
        })
    });

    try {
        const result = await generateItinerary({ ...baseInput, duration: 2, budget: 30000 });
        assert.equal(result.source, 'ai');
        assert.equal(result.itinerary.days.length, 2);
        assert.ok(result.itinerary.expenses.total <= 30000);
        assert.equal(result.itinerary.expenses.adjustedToBudget, true);
    } finally {
        env.openaiApiKey = originalKey;
        global.fetch = originalFetch;
        console.warn = originalWarn;
    }
});

test('AI failure falls back with a clear notice', async () => {
    const originalKey = env.openaiApiKey;
    const originalFetch = global.fetch;
    const originalWarn = console.warn;
    env.openaiApiKey = 'unit-test-placeholder';
    console.warn = () => {};
    global.fetch = async () => { throw new Error('simulated network failure'); };

    try {
        const result = await generateItinerary(baseInput);
        assert.equal(result.source, 'fallback');
        assert.match(result.notice, /AI service was unavailable/);
        assert.equal(result.itinerary.days.length, baseInput.duration);
    } finally {
        env.openaiApiKey = originalKey;
        global.fetch = originalFetch;
        console.warn = originalWarn;
    }
});
