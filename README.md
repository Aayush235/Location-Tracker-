# Location Tracker

A consent-based location tracking demo app built with Node.js, Express and a small React frontend (served from `public/`).

This repository is currently a lightweight prototype intended for local development and evaluation. It provides a basic UI to register/login and start/stop geolocation tracking in the browser. Location and user data are stored in memory by default (ephemeral) — see "Persistence" below for migration options.

## Quick facts / tech stack

- Backend: Node.js + Express
- Frontend: React (served via CDN in `public/index.html`, source in `public/app.js`)
- CSS: TailwindCSS (via CDN)
- Dependencies (from `package.json`): express, cors, body-parser, bcryptjs, jsonwebtoken, mongoose, dotenv
- Current storage: in-memory arrays inside `server.js` (`users` and `locations`)

## Files of interest

- `server.js` - Express server, routes and in-memory storage
- `public/index.html` - Frontend entry (loads React via CDN)
- `public/app.js` - React UI and client logic
- `package.json` - scripts and dependencies

## Running locally (development)

Prerequisites:
- Node.js (recommend v18 or later)
- npm

Install dependencies:

```bash
npm install
```

Start server:

```bash
npm start
```

Open the app in your browser:

- http://localhost:3000

Notes:
- The server logs the bind URL on start. The project has a `dev` script that currently runs the same `node server.js` command.
- The front-end uses browser geolocation APIs. You must allow location access in your browser.

## API (current implementation)

The API is intentionally minimal for the demo. Endpoints are defined in `server.js`.

- POST /api/auth/register
  - Body: { email, password }
  - Registers a user into the in-memory `users` array.

- POST /api/auth/login
  - Body: { email, password }
  - Logs in a user (plaintext password comparison) and returns basic user info.

- POST /api/locations
  - Body: { userId, email, latitude, longitude, accuracy, timestamp }
  - Saves location into in-memory `locations`.

- GET /api/locations/user/:userId
  - Returns locations for a single user.

- GET /api/locations
  - Returns all locations (no auth checks in current code).

- GET /api/users
  - Returns the list of registered users (sanitized: no passwords returned by endpoint but passwords are still stored in memory in plaintext in `server.js`).

- GET /api/stats
  - Returns simple counts: totalUsers, totalLocations, activeUsers

Example curl (login):

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"admin@example.com","password":"admin123"}'
```

## Persistence (current state and recommended migration)

Current:
- Data is stored in-memory in `server.js`. This means all user and location data is lost when the server restarts. Passwords are stored as plaintext in-memory.

Planned / recommended:
- The project already includes `mongoose` as a dependency in `package.json`. The recommended path is to connect to MongoDB (local or Atlas) and replace the in-memory arrays with Mongoose models for `User` and `Location`.
- Environment variable: `MONGO_URI` (e.g. `mongodb://127.0.0.1/location-tracker` or a MongoDB Atlas connection string). Use `dotenv` to load from `.env`.

Quick migration checklist:
1. Add `mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1/location-tracker')` at server start.
2. Create `User` and `Location` schemas and models.
3. Update register/login endpoints to use `bcryptjs` for password hashing and `jsonwebtoken` for issuing tokens.
4. Protect admin and write endpoints with JWT middleware.
5. Seed a demo admin user (optional) when DB is empty.

If you prefer minimal persistence without MongoDB, a temporary alternative is to write to a JSON file using `fs` (or a small library such as `lowdb`). This is faster to implement but not recommended for production or concurrent multi-process deployments.

## Security & privacy notes (IMPORTANT)

This project is a demo/prototype and is not production-ready. Key issues to fix before any public deployment:

- Passwords: currently stored and compared as plaintext. Use `bcryptjs` to hash passwords on registration and compare using `bcrypt.compare` on login.
- Authentication: there are no JWT tokens or sessions. Add `jsonwebtoken` to issue tokens and protect endpoints (especially `/api/users` and `/api/locations`).
- Authorization: admin endpoints are not protected — add role checks.
- CORS: currently `cors()` is used with default settings (allow-all). Restrict allowed origins in production.
- Transport: use HTTPS in production to protect location data in transit.
- Input validation & rate-limiting: validate request bodies and add rate-limiting (e.g., express-rate-limit) to prevent abuse.
- Consent & retention: ensure users explicitly consent to location sharing and implement configurable retention policies for stored locations.

## Environment variables

Recommended to place these in a `.env` file (not committed to source control):

- PORT (optional, default 3000)
- MONGO_URI (optional — if you add MongoDB integration)
- JWT_SECRET (required when adding JWT authentication)
- NODE_ENV

Example `.env` (development):

```
PORT=3000
MONGO_URI=mongodb://127.0.0.1/location-tracker
JWT_SECRET=changeme-please-update
NODE_ENV=development
```

## Suggested next steps (I can implement any of these)

- Integrate MongoDB + Mongoose models and migrate endpoints to use the DB (persistence).
- Hash passwords with `bcryptjs` and add JWT-based authentication & middleware.
- Protect admin endpoints and add role-based authorization.
- Add input validation (e.g., `express-validator`) and rate-limiting.
- Move frontend to a proper build (Vite/CRA) instead of running React from CDN, if you plan to extend the UI.
- Add unit/integration tests for the API and a basic CI workflow.

If you want, I can implement MongoDB integration and authentication now, or create a quick JSON-file persistence layer for immediate durability — tell me which you prefer and I will make the changes and run smoke tests.

## Contact / troubleshooting

If `npm start` exits or the server doesn't start:
- Confirm Node.js and npm are installed and compatible.
- Check any process already using port 3000.
- If you recently added `MONGO_URI`, ensure MongoDB is reachable.

Open an issue or send me instructions for the next change you'd like.
