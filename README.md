# WanderWay — Explore the World

The existing WanderWay frontend has been preserved and connected to a complete
Express + MongoDB backend. No original page, image, stylesheet or layout was
rebuilt. Backend code lives in `backend/`; new integration code lives in
`assets/`; two small additive pages (`contact.html`, `my-trips.html`) provide
the contact form and the saved-trip/wishlist views.

A snapshot of the original 42 files was taken before any edits at:
`C:\Users\j5588\OneDrive\Desktop\WanderWay-PreBackend-Snapshot-2026-12-18`

---

## 1. Project structure

```
WanderWay-Development/
├── index.html, login.html, signup.html, profile.html, ...   # existing frontend
├── style.css, destinations.css, smart-planner.css, ...      # existing styles
├── script.js, login.js, signup.js, smart-planner.js, ...     # existing scripts (connected)
├── contact.html                                              # additive contact page
├── my-trips.html                                             # additive trips/wishlist page
├── assets/
│   ├── css/integration.css                                  # minimal matching styles
│   └── js/api.js, auth-ui.js, wishlist.js, ...              # integration layer
└── backend/
    ├── server.js, app.js                                    # entry point / Express app
    ├── config/env.js, config/db.js                           # configuration / MongoDB
    ├── models/                                               # User, Profile, SavedTrip,
    │                                                         # Wishlist, ContactMessage,
    │                                                         # Feedback, TravelEnquiry
    ├── controllers/, routes/, middleware/                   # REST API layers
    ├── utils/planner.js                                      # OpenAI + rule-based fallback
    ├── utils/samples.js                                      # labelled sample listings
    ├── tests/                                                # node:test + supertest suite
    └── .env.example                                          # safe placeholder values
```

---

## 2. Setup

Requirements: Node.js 18+ (tested on Node.js 26) and a MongoDB Atlas cluster
(or any MongoDB connection string).

```powershell
cd backend
npm install
Copy-Item .env.example .env
```

Edit `backend/.env` with your own values:

| Variable | Purpose |
| --- | --- |
| `PORT` | Backend port (default `5000`) |
| `NODE_ENV` | `development` or `production` |
| `MONGO_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Long random secret for session tokens |
| `JWT_EXPIRES_IN` | Token lifetime (default `7d`) |
| `OPENAI_API_KEY` | Optional. Without it, the planner uses the rule-based fallback |
| `OPENAI_MODEL` | Optional, default `gpt-4o-mini` |
| `FRONTEND_URL` | Comma-separated allowed frontend origins |

`backend/.env` is the canonical file. `backend/config/.env` is still accepted as
a legacy fallback, but it never overrides `backend/.env` or existing process
variables. If you edited one file while the server used the other, restart the
server after saving. Never put real credentials in `.env.example`, documentation,
frontend code or source control. All `.env` files and `node_modules/` are ignored
by `.gitignore`.

---

## 3. Running

### Backend (also serves the frontend — recommended)

```powershell
cd backend
npm start
```

Open `http://localhost:5000`.

### Backend + separate frontend server

```powershell
# terminal 1
cd backend
npm start

# terminal 2 (from the project root)
npx http-server . -p 5500
```

Open `http://localhost:5500`. `FRONTEND_URL` already includes port 5500.
`assets/js/api.js` uses the same origin when Express serves the pages, and
targets port 5000 when the pages come from Live Server (5500/5501). For any
other host or port, set `window.WANDERWAY_API_BASE` before `api.js` loads.

If `MONGO_URI` is missing, the server still starts and static pages still load,
but account, saved-trip, wishlist, contact, feedback and enquiry routes return
`503` with a clear message. The Smart Planner is stateless and still generates
rule-based itineraries; it clearly reports that no AI key is configured.

If `MONGO_URI` is configured, the server now waits for MongoDB before opening
port 5000. It retries three times, then exits with a clear terminal message
instead of pretending to be connected. Check `GET /api/v1/health` for the live
database state. Stop any older `node server.js` processes before restarting so
they cannot keep serving stale environment values.

---

## 4. API endpoints

Base URL: `http://localhost:5000/api/v1`

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/health` | No | Server, DB and AI configuration status |
| POST | `/auth/signup` | No | Create account, set HttpOnly cookie |
| POST | `/auth/login` | No | Login, set HttpOnly cookie |
| POST | `/auth/logout` | No | Clear cookie |
| GET | `/auth/me` | Yes | Current user |
| GET | `/profile` | Yes | Account + profile details |
| PUT | `/profile` | Yes | Edit personal details |
| POST | `/planner/generate` | No | AI itinerary or rule-based fallback |
| GET | `/trips` | Yes | List saved trips |
| POST | `/trips` | Yes | Save generated trip |
| GET | `/trips/:id` | Yes | Open one saved trip |
| DELETE | `/trips/:id` | Yes | Delete saved trip |
| GET | `/wishlist` | Yes | List wishlist |
| POST | `/wishlist` | Yes | Add destination (duplicates prevented) |
| DELETE | `/wishlist/:id` | Yes | Remove by id |
| DELETE | `/wishlist?destination=…` | Yes | Remove by destination |
| POST | `/contact` | No | Store contact message |
| GET | `/feedback` | No | Public feedback list |
| POST | `/feedback` | Optional | Store feedback, linked to user when logged in |
| GET | `/enquiries/flights/search` | No | Labelled sample flight options |
| POST | `/enquiries/flights/enquiries` | Optional | Store flight enquiry (no booking) |
| GET | `/enquiries/stays/search` | No | Labelled sample stays |
| POST | `/enquiries/stays/enquiries` | Optional | Store stay enquiry (no reservation) |
| POST | `/enquiries/guides/enquiries` | Optional | Store tour guide enquiry |

Responses use a consistent shape: `{ "success": true, "data": ... }` or
`{ "success": false, "error": { "message": "...", "details": ... } }`.

---

## 5. Security notes

- Passwords are hashed with `bcrypt` (cost 12) and never returned to the browser.
- Authentication uses an HS256-pinned signed JWT in an `HttpOnly`, `SameSite`
  cookie; browser JavaScript never stores the token. Refreshing keeps the user
  logged in, and cookie lifetime follows `JWT_EXPIRES_IN`.
- Logout clears the cookie even when MongoDB is temporarily unavailable.
- All user-specific queries are scoped to the authenticated user's id.
- Helmet, CORS allow-listing, JSON body limits and rate limits are enabled.
- Secrets and API keys are read only from environment variables on the server;
  database, AI and unexpected-error logs redact credentials.
- Flight/stay results are clearly labelled demo data. No booking or payment is
  performed or implied.

---

## 6. Testing

```powershell
cd backend
npm test
```

The suite uses `node:test`, `supertest` and an ephemeral in-memory MongoDB, so
it does not need Atlas credentials. It covers signup, duplicate signup, login,
failed login, successful login, session persistence, logout (including with no
database), protected routes, profile, planner (including a mocked AI success and
AI failure fallback), saved trips, ownership checks, wishlist duplicates,
contact, feedback, flight and stay search/enquiries, guide enquiries,
validation errors, impossible dates, cookies, CORS, JSON 404s, static-file
guards, planner-without-database behaviour and static frontend delivery.

**Result from the final run:** 44 tests passed, 0 failed. All 59 project JS
files also passed `node --check`.

### Browser verification

The connected pages were exercised in headless Chrome against the Express
server using the **real configured MongoDB Atlas database** and no OpenAI key.
All 13 checks passed with no JavaScript exceptions, no console errors, no failed
local requests and no unexpected HTTP errors. A separate Atlas API run verified
31 end-to-end checks including direct database persistence checks. All test
records created by those runs were removed afterwards.

1. Home page and login navigation load correctly.
2. Signup creates a real backend session and restores the nav via `/auth/me`.
3. Smart Planner generates a 3-day rule-based itinerary with a clear notice.
4. The generated trip saves to the logged-in account.
5. My Trips lists and opens the saved trip with its day-by-day detail.
6. A destination wishlist button saves and reflects its state.
7. The wishlist item appears in My Trips.
8. Profile loads from MongoDB and saves an edit.
9. Flight search shows labelled samples and stores an enquiry with no booking.
10. Stay search shows labelled samples and stores an enquiry with no reservation.
11. The contact form stores a message.
12. "Plan a Trip" stores a guide enquiry and still navigates to the planner.
13. Feedback is stored and displayed in the reviews section.

A separate static audit checked all 18 HTML pages and 120 local `href`/`src`
references over HTTP with 0 failures.

Print/Save-as-PDF remains available through the browser print dialog on the
planner and saved-trip detail views. Existing styles were left unchanged; the
new integration styles live only in `assets/css/integration.css`.

---

## 7. Known limits / setup notes

1. `backend/.env` now contains a working MongoDB Atlas URI and JWT secret; both
   are ignored by Git. If the project is copied or moved, re-add them there and
   restart the server. Do not commit or share the file.
2. `OPENAI_API_KEY` is not configured. Add it for AI-generated itineraries;
   without it the planner deliberately shows a clear fallback notice and still
   works. The AI success path is covered by a mocked unit test, not a live key.
3. Flight and stay listings are labelled samples. Live availability would need
   a third-party provider API and is intentionally not faked.
4. Guide enquiries are stored; no payment or confirmed booking is created.
5. Browser authentication is cookie-only. A copied Bearer token cannot be
   revoked by logout until it expires, but the frontend never stores or sends
   one.
6. Helmet CSP is disabled because the preserved original pages use inline
   scripts and remote imagery. This is intentional for visual preservation.
