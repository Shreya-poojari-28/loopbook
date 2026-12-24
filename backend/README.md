# Loopbook — Backend

Node.js · Express · MongoDB Atlas + Mongoose · JWT (access + refresh cookie) · Zod · Cloudinary (signed uploads)

Hosted on **Render** (see [docs/DEPLOY.md](docs/DEPLOY.md)).

## Getting started

Needs Node.js 24.

```bash
npm install
cp .env.example .env   # then fill in the values
npm run dev        # nodemon, restarts on changes in src/
```

The API listens on `http://localhost:5000` (set `PORT` to change it). Check it with:

```bash
curl http://localhost:5000/api/v1/health
```

| Script                    | What it does                                                                    |
| ------------------------- | ------------------------------------------------------------------------------- |
| `npm run dev`             | Start with nodemon                                                              |
| `npm start`               | Start with plain Node (production)                                              |
| `npm test`                | API tests (Supertest, in-memory MongoDB)                                        |
| `npm run lint`            | ESLint (`lint:fix` to fix)                                                      |
| `npm run format`          | Prettier write                                                                  |
| `npm run format:check`    | Prettier check (for CI)                                                         |
| `npm run create-admin`    | Create an admin with 2FA                                                        |
| `npm run seed`            | Sample categories, designs, demo shop and accounts (`-- --reset` removes them)  |
| `npm run add-tutorials`   | Lists library designs from YouTube tutorials (`-- --save` adds and updates)     |
| `npm run cover-photos`    | Lists openly licensed cover photos (`-- --save` uses them, `-- --undo` reverts) |
| `npm run cleanup-refs`    | Delete reference photos of orders closed 60+ days ago                           |
| `npm run cleanup-uploads` | List design photos uploaded but never saved (`-- --delete` deletes them)        |

API docs: http://localhost:5000/api/docs (Swagger UI).

Deploying: see [docs/DEPLOY.md](docs/DEPLOY.md).

On Windows PowerShell, use `npm.cmd` (e.g. `npm.cmd run dev`) if `npm` is blocked by the script execution policy.

## Admin accounts

Admins can't sign up through the API. Create one from a terminal that has the backend `.env`:

```bash
npm run create-admin
```

It asks for a name, email and password (12+ characters), shows a QR code to scan with an authenticator app, and saves the admin only after you type a correct code. Admins sign in at the hidden `/admin/login` page with password + code; their sessions end after 8 hours.

Lost the phone? `npm run create-admin -- --reset-2fa` sets up a new authenticator (and optionally a new password) and signs that admin out everywhere.

## Structure

```
src/
  app.js        builds the Express app (imported by tests)
  server.js     starts the HTTP server and the daily clean-up job
  config/       env validation, db, auth, cloudinary
  models/       User, Category, Design, CrocheterProfile, Request, AdminAction, ...
  routes/  controllers/  services/
  middleware/   auth, roles, validate, uploads, errorHandler, rateLimit
  validators/   Zod schemas (also used to generate the API docs)
  docs/         OpenAPI spec for /api/docs
  jobs/         scheduled jobs (photo clean-ups)
  scripts/      create-admin, seed, cleanup-refs, cleanup-uploads
  seed/         sample content for the seed script
  utils/
tests/          Supertest API tests (npm test)
docs/           DEPLOY.md
```

## Env vars

Copy `.env.example` to `.env` and fill it in. `src/config/env.js` checks every value with Zod on start-up and stops the server with a list of what is missing or invalid.

`PORT`, `MONGODB_URI`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CLIENT_URL`, `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`

`CLIENT_URL` can list several frontends, comma-separated; the first is the public site used in tracking links.

Optional: `ALLOW_DEPLOY_PREVIEWS` (`true` lets the frontend's Netlify deploy previews call the API, see [docs/DEPLOY.md](docs/DEPLOY.md)), `BREVO_API_KEY` + `EMAIL_FROM` (password reset emails, see [docs/DEPLOY.md](docs/DEPLOY.md#password-reset-emails)), `DNS_SERVERS`, `DEMO_PASSWORD`.

See [../docs/DESIGN.md](../docs/DESIGN.md) sections 5, 6 and 9 for the data model, API endpoints and deployment.
