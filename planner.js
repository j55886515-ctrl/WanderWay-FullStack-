'use strict';

const env = require('../config/env');
const { redact } = require('../config/db');

const TRAVEL_STYLES = {
    adventure: 'Adventure & Exploration',
    relaxation: 'Relaxation & Beaches',
    culture: 'Culture & Heritage',
    nature: 'Nature & Mountains',
    city: 'City & Shopping'
};

const BUDGET_LABELS = {
    30000: 'Under ₹30,000',
    50000: '₹30,000 – ₹50,000',
    100000: '₹50,000 – ₹1,00,000',
    200000: 'Above ₹1,00,000'
};

// Destination knowledge used by the rule-based fallback. The AI path uses the
// same input, but is free to produce richer, more specific suggestions.
const DESTINATIONS = {
    France: {
        places: ['Eiffel Tower and Seine cruise', 'Louvre Museum', 'Montmartre and Sacré-Cœur', 'Versailles Palace', 'French Riviera'],
        food: ['croissants and café au lait', 'French cheese and wine', 'a classic bistro meal'],
        tip: 'Book museum tickets in advance and use the metro for city travel.',
        costFactor: 1.35
    },
    Indonesia: {
        places: ['Bali beaches', 'Tegallalang rice terraces', 'Tanah Lot Temple', 'Ubud markets', 'Mount Batur sunrise trek'],
        food: ['nasi goreng', 'local warung cuisine', 'fresh tropical fruit'],
        tip: 'Dress modestly at temples and keep handy cash for small vendors.',
        costFactor: 0.8
    },
    Japan: {
        places: ['Tokyo neighbourhoods', 'Kyoto temples', 'Mount Fuji viewpoints', 'Osaka street food', 'Nara deer park'],
        food: ['ramen', 'sushi', 'street food in Osaka'],
        tip: 'Use a rail pass for long distances and carry a pocket Wi-Fi device.',
        costFactor: 1.3
    },
    Switzerland: {
        places: ['Lucerne old town', 'Interlaken', 'Jungfrau viewpoints', 'Lake Geneva', 'Alpine villages'],
        food: ['Swiss cheese fondue', 'fresh bakery treats', 'mountain restaurant meals'],
        tip: 'Check mountain weather before booking cable cars; trains are reliable.',
        costFactor: 1.8
    },
    'South Korea': {
        places: ['Gyeongbokgung Palace', 'Myeongdong shopping', 'N Seoul Tower', 'Bukchon Hanok Village', 'Busan coastline'],
        food: ['Korean barbecue', 'bibimbap', 'street snacks'],
        tip: 'Validate your transit card and download a map app before arrival.',
        costFactor: 1.1
    },
    Thailand: {
        places: ['Bangkok temples', 'Phuket beaches', 'Phi Phi Islands', 'Chiang Mai old city', 'floating markets'],
        food: ['pad thai', 'local curries', 'fresh mango sticky rice'],
        tip: 'Respect dress codes at temples and agree fares before riding.',
        costFactor: 0.75
    },
    India: {
        places: ['Delhi heritage sites', 'Agra and the Taj Mahal', 'Jaipur palaces', 'Kerala backwaters', 'local bazaars'],
        food: ['regional thali', 'street food', 'masala chai'],
        tip: 'Pre-book trains and allow extra time for traffic in large cities.',
        costFactor: 0.6
    },
    Italy: {
        places: ['Rome historic centre', 'Florence art galleries', 'Venice canals', 'Colosseum', 'Amalfi Coast'],
        food: ['pasta', 'wood-fired pizza', 'gelato'],
        tip: 'Reserve major attractions early and validate tickets before entry.',
        costFactor: 1.4
    },
    'United Kingdom': {
        places: ['London landmarks', 'British Museum', 'Tower Bridge', 'Bath', 'Scottish Highlands day trip'],
        food: ['fish and chips', 'afternoon tea', 'pub meals'],
        tip: 'Use contactless transport payment and pre-book popular exhibitions.',
        costFactor: 1.5
    },
    Maldives: {
        places: ['overwater villa beaches', 'snorkelling reefs', 'island hopping', 'sunset dolphin cruise', 'local island visit'],
        food: ['fresh seafood', 'Maldivian curries', 'tropical fruit platters'],
        tip: 'Plan transfers in advance and check sea conditions for water activities.',
        costFactor: 1.9
    },
    Australia: {
        places: ['Sydney Harbour', 'Great Barrier Reef', 'Melbourne laneways', 'Uluru', 'coastal walks'],
        food: ['fresh seafood', 'café breakfasts', 'barbecue favourites'],
        tip: 'Distances are large — budget time and money for domestic flights.',
        costFactor: 1.6
    },
    Canada: {
        places: ['Banff National Park', 'Niagara Falls', 'Vancouver waterfront', 'Rocky Mountain lakes', 'Toronto museums'],
        food: ['poutine', 'fresh pancakes', 'local maple treats'],
        tip: 'Reserve national park passes and pack layers for changing weather.',
        costFactor: 1.5
    },
    Egypt: {
        places: ['Giza pyramids', 'Luxor temples', 'Nile cruise', 'Egyptian Museum', 'Aswan'],
        food: ['koshary', 'fresh falafel', 'mint tea'],
        tip: 'Agree prices upfront for taxis and guided tours; stay hydrated.',
        costFactor: 0.7
    },
    Spain: {
        places: ['Barcelona architecture', 'Madrid museums', 'Seville old town', 'Valencia beaches', 'local markets'],
        food: ['tapas', 'paella', 'churros'],
        tip: 'Many museums are free at certain hours; plan around the afternoon rest.',
        costFactor: 1.15
    },
    'New Zealand': {
        places: ['Queenstown', 'Milford Sound', 'Rotorua geothermal parks', 'Hobbiton', 'alpine lakes'],
        food: ['fresh lamb', 'local cheeses', 'café favourites'],
        tip: 'Book scenic activities early; weather can change quickly in the mountains.',
        costFactor: 1.55
    },
    UAE: {
        places: ['Burj Khalifa', 'Dubai Mall', 'desert safari', 'Abu Dhabi mosques', 'Dubai Marina'],
        food: ['Middle Eastern mezze', 'street shawarma', 'international cuisine'],
        tip: 'Respect local dress codes and pre-book major attractions.',
        costFactor: 1.45
    },
    Greece: {
        places: ['Athens Acropolis', 'Santorini', 'Mykonos', 'Delphi', 'island beaches'],
        food: ['Greek salad', 'fresh seafood', 'baklava'],
        tip: 'Ferry schedules vary by season — confirm them before finalising plans.',
        costFactor: 1.25
    }
};

const ALIASES = {
    Paris: 'France',
    Bali: 'Indonesia',
    Tokyo: 'Japan',
    Dubai: 'UAE',
    London: 'United Kingdom',
    Switzerland: 'Switzerland',
    'South Korea': 'South Korea',
    Thailand: 'Thailand',
    Maldives: 'Maldives',
    Italy: 'Italy',
    Greece: 'Greece'
};

const STYLE_ACTIVITIES = {
    adventure: [
        'Start with a guided orientation walk and try one signature local adventure activity.',
        'Head out early for a scenic trek, water activity or hidden viewpoint.',
        'Spend the day exploring off-the-beaten-path neighbourhoods with a local guide.',
        'Join a small-group day trip and return in time for a relaxed evening.'
    ],
    relaxation: [
        'Ease into the trip with a slow morning, a café stop and time by the water.',
        'Spend a full day at a beach, garden or spa, with a quiet evening nearby.',
        'Explore a scenic viewpoint and enjoy a long, unhurried lunch.',
        'Keep the day flexible for rest, swimming and a sunset walk.'
    ],
    culture: [
        'Visit the signature landmark and a nearby museum to learn the local history.',
        'Walk through an old town, visit temples or churches and try a traditional dish.',
        'Explore a local market and join a cooking or craft experience.',
        'Discover heritage architecture, then enjoy an evening of local arts.'
    ],
    nature: [
        'Travel to a nearby national park, garden or nature reserve for a guided walk.',
        'Visit a scenic viewpoint or lake and spend time outdoors.',
        'Take a sunrise nature walk and look for local wildlife.',
        'Enjoy a relaxed day of landscapes, waterfalls or coastal trails.'
    ],
    city: [
        'Explore the main city landmarks, then browse a local shopping district.',
        'Visit a design district, markets and a rooftop viewpoint.',
        'Spend the day museum-hopping and discovering independent cafés.',
        'Take a city tour, try local street food and enjoy the nightlife area.'
    ]
};

function getBudgetLabel(budget) {
    return BUDGET_LABELS[Number(budget)] || `₹${Number(budget).toLocaleString('en-IN')}`;
}

function lookupDestination(destination) {
    const key = String(destination || '').trim();
    const canonical = ALIASES[key] || key;
    return {
        name: key || 'your chosen destination',
        data: DESTINATIONS[canonical] || {
            places: [`${key || 'destination'} highlights`, 'local markets', 'a scenic viewpoint', 'a cultural landmark'],
            food: ['local cuisine', 'a café meal', 'regional specialities'],
            tip: 'Check local advice, weather and transport options before each day.',
            costFactor: 1
        }
    };
}

function roundInr(value) {
    return Math.round(Number(value) / 100) * 100;
}

function buildFallbackItinerary(input) {
    const duration = Math.max(1, Math.min(30, Number(input.duration) || 3));
    const budget = Math.max(1000, Number(input.budget) || 30000);
    const travelers = Math.max(1, Math.min(30, Number(input.travelers) || 1));
    const travelType = STYLE_ACTIVITIES[input.travelType] ? input.travelType : 'culture';
    const { name, data } = lookupDestination(input.destination);
    const dailyBudget = budget / duration;

    const rooms = Math.ceil(travelers / 2);
    const accommodation = roundInr(dailyBudget * 0.35 * duration * (1 + 0.35 * (rooms - 1)) * data.costFactor);
    const food = roundInr(dailyBudget * 0.25 * duration * (1 + 0.45 * (travelers - 1)));
    const localTransport = roundInr(dailyBudget * 0.15 * duration * (1 + 0.2 * (travelers - 1)));
    const activities = roundInr(dailyBudget * 0.25 * duration * (1 + 0.3 * (travelers - 1)));

    let expenses = { accommodation, food, localTransport, activities };
    let total = accommodation + food + localTransport + activities;
    let adjustedToBudget = false;
    if (total > budget) {
        const scale = budget / total;
        expenses = Object.fromEntries(
            Object.entries(expenses).map(([key, value]) => [key, roundInr(value * scale)])
        );
        total = expenses.accommodation + expenses.food + expenses.localTransport + expenses.activities;
        adjustedToBudget = true;
    }

    const styleActivities = STYLE_ACTIVITIES[travelType];
    const days = [];
    for (let day = 1; day <= duration; day += 1) {
        const place = data.places[(day - 1) % data.places.length];
        days.push({
            day,
            title: `${name} — ${place}`,
            places: [
                place,
                data.places[day % data.places.length]
            ],
            activities: [
                styleActivities[(day - 1) % styleActivities.length],
                day % 2 === 0
                    ? 'Leave free time to revisit a favourite spot or rest.'
                    : 'Capture photos, try a local snack and note down what you enjoyed.'
            ],
            mealSuggestion: data.food[(day - 1) % data.food.length],
            tip: data.tip
        });
    }

    return {
        destination: name,
        duration,
        budget,
        budgetLabel: getBudgetLabel(budget),
        travelType,
        travelTypeLabel: TRAVEL_STYLES[travelType],
        travelers,
        title: `${duration}-day ${TRAVEL_STYLES[travelType].toLowerCase()} trip to ${name}`,
        summary: `A ${duration}-day plan for ${travelers} traveller${travelers > 1 ? 's' : ''} in ${name}, focused on ${TRAVEL_STYLES[travelType].toLowerCase()} with a selected budget of ${getBudgetLabel(budget)}.`,
        days,
        expenses: { ...expenses, total, currency: 'INR', perPerson: Math.round(total / travelers), adjustedToBudget },
        tips: [
            data.tip,
            'Check local weather, carry essential documents, plan transportation in advance and respect local customs.',
            'All prices are planning estimates only. Confirm real costs with providers before travelling.'
        ],
        budgetNote: 'This is a sample itinerary and budget estimate. Actual activities, availability and travel costs may vary.',
        generatedAt: new Date().toISOString()
    };
}

function buildAiPrompt(input) {
    return [
        {
            role: 'system',
            content: 'You are a careful travel planner. Reply with a single JSON object only, no markdown. Estimates are in Indian Rupees (INR) and must be realistic for the chosen destination and group size. Never claim live availability or bookings.'
        },
        {
            role: 'user',
            content: JSON.stringify({
                instruction: 'Create a day-by-day itinerary. The JSON must have keys: title, summary, days (array of objects with day, title, places (array of strings), activities (array of strings), mealSuggestion, tip), expenses (object with accommodation, food, localTransport, activities, total, currency="INR"), tips (array of strings), budgetNote. Produce exactly the requested number of days.',
                destination: input.destination,
                duration: Number(input.duration),
                budgetInr: Number(input.budget),
                travelType: input.travelType,
                travelers: Number(input.travelers)
            })
        }
    ];
}

function normalizeAiItinerary(input, parsed) {
    const fallback = buildFallbackItinerary(input);
    const duration = fallback.duration;
    const rawDays = Array.isArray(parsed.days) ? parsed.days : [];
    const days = rawDays.slice(0, duration).map((day, index) => ({
        day: Number(day.day) || index + 1,
        title: String(day.title || `Day ${index + 1}`).slice(0, 200),
        places: (Array.isArray(day.places) ? day.places : []).map(String).slice(0, 8),
        activities: (Array.isArray(day.activities) ? day.activities : []).map(String).slice(0, 8),
        mealSuggestion: String(day.mealSuggestion || '').slice(0, 200),
        tip: String(day.tip || '').slice(0, 300)
    }));

    while (days.length < duration) {
        days.push(fallback.days[days.length]);
    }

    const rawExpenses = parsed.expenses && typeof parsed.expenses === 'object' ? parsed.expenses : {};
    const numberOr = (value, fallbackValue) => {
        const parsedNumber = Number(value);
        return Number.isFinite(parsedNumber) && parsedNumber >= 0
            ? Math.round(parsedNumber)
            : fallbackValue;
    };
    const expenses = {
        accommodation: numberOr(rawExpenses.accommodation, fallback.expenses.accommodation),
        food: numberOr(rawExpenses.food, fallback.expenses.food),
        localTransport: numberOr(rawExpenses.localTransport, fallback.expenses.localTransport),
        activities: numberOr(rawExpenses.activities, fallback.expenses.activities),
        total: 0,
        currency: 'INR'
    };
    expenses.total = expenses.accommodation + expenses.food + expenses.localTransport + expenses.activities;
    // AI estimates are still planning estimates: never present a total above
    // the budget the traveller selected.
    let adjustedToBudget = false;
    if (expenses.total > fallback.budget) {
        const scale = fallback.budget / expenses.total;
        for (const key of ['accommodation', 'food', 'localTransport', 'activities']) {
            expenses[key] = Math.round(expenses[key] * scale);
        }
        expenses.total = expenses.accommodation + expenses.food + expenses.localTransport + expenses.activities;
        adjustedToBudget = true;
    }
    expenses.perPerson = Math.round(expenses.total / fallback.travelers);
    expenses.adjustedToBudget = adjustedToBudget;

    return {
        destination: fallback.destination,
        duration,
        budget: fallback.budget,
        budgetLabel: fallback.budgetLabel,
        travelType: fallback.travelType,
        travelTypeLabel: fallback.travelTypeLabel,
        travelers: fallback.travelers,
        title: String(parsed.title || fallback.title).slice(0, 200),
        summary: String(parsed.summary || fallback.summary).slice(0, 1000),
        days,
        expenses,
        tips: Array.isArray(parsed.tips) && parsed.tips.length
            ? parsed.tips.map(String).slice(0, 6)
            : fallback.tips,
        budgetNote: 'AI-generated planning estimates only. Actual activities, availability and travel costs may vary.',
        generatedAt: new Date().toISOString()
    };
}

async function callOpenAI(input) {
    if (!env.openaiApiKey) return null;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${env.openaiApiKey}`
        },
        body: JSON.stringify({
            model: env.openaiModel,
            messages: buildAiPrompt(input),
            temperature: 0.7,
            max_tokens: 2200,
            response_format: { type: 'json_object' }
        }),
        signal: AbortSignal.timeout(20000)
    });

    if (!response.ok) {
        throw new Error(`OpenAI request failed with status ${response.status}`);
    }

    const body = await response.json();
    const content = body && body.choices && body.choices[0] && body.choices[0].message
        ? body.choices[0].message.content
        : null;
    if (!content) throw new Error('OpenAI returned an empty response');

    const parsed = typeof content === 'string' ? JSON.parse(content) : content;
    if (!parsed || typeof parsed !== 'object') throw new Error('OpenAI returned an invalid itinerary');

    return normalizeAiItinerary(input, parsed);
}

async function generateItinerary(input) {
    try {
        const aiItinerary = await callOpenAI(input);
        if (aiItinerary) {
            return {
                itinerary: aiItinerary,
                source: 'ai',
                notice: ''
            };
        }
    } catch (error) {
        let message = redact(error && error.message ? error.message : 'unknown error');
        if (env.openaiApiKey) message = message.split(env.openaiApiKey).join('<redacted>');
        console.warn('[planner] AI unavailable, using rule-based fallback:', message);
    }

    return {
        itinerary: buildFallbackItinerary(input),
        source: 'fallback',
        notice: env.openaiApiKey
            ? 'AI service was unavailable, so a rule-based fallback itinerary was generated.'
            : 'OpenAI is not configured, so a rule-based fallback itinerary was generated.'
    };
}

module.exports = {
    generateItinerary,
    buildFallbackItinerary,
    TRAVEL_STYLES,
    BUDGET_LABELS,
    getBudgetLabel
};
