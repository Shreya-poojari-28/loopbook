# Loopbook

[![CI](https://github.com/Shreya-poojari-28/loopbook/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/Shreya-poojari-28/loopbook/actions/workflows/ci.yml)

A crochet design library with a simple ordering flow. Customers pick a design from pictures and send a request, with no account. Crocheters get the request in an inbox and make it with a make kit: the written pattern, a video tutorial when there is one, and a row tracker. Admins curate the library behind a hidden, 2FA-protected admin area.

**Live:** [loop-book.netlify.app](https://loop-book.netlify.app) · **API docs:** [loopbook-api.onrender.com/api/docs](https://loopbook-api.onrender.com/api/docs)

> **First visit can be slow.** The API runs on Render's free plan, which sleeps when nobody uses it. Waking takes up to a minute; the app shows "Waking up the server…" and retries on its own.

![A customer opens a crocheter's shop link, picks Little Bee Amigurumi, fills in the request form and lands on the tracking page](docs/screenshots/request-flow.gif)

## Try it

Start from the demo crocheter's shop link, as a customer would: [loop-book.netlify.app/c/demo](https://loop-book.netlify.app/c/demo). Sending a request needs no account.

| Role      | Email                      | Password   | Where to start                                          |
| --------- | -------------------------- | ---------- | ------------------------------------------------------- |
| Crocheter | `demo.crochet@example.com` | `password` | Sign in, then **Inbox**, **My designs** and **My shop** |
| Customer  | `demo.cust@example.com`    | `password` | Sign in, then save favourites in the library            |

Admin accounts are created from a terminal only and sign in with an authenticator code, so there's no admin demo login. The admin screenshot below shows that area.

## Screenshots

The library and phone screens are the live site. The others, and the recording above, show the sample shop that `npm run seed` creates.

|                                                                                                                                                                                                     |                                                                                                                                                                                                     |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Design library with search, category and difficulty filters, and design cards](docs/screenshots/library.png) **Library:** search, filters and sorting, kept in the address so links can be shared | ![Meera's Loops shop page: how ordering works, and designs with prices and delivery times](docs/screenshots/shop.png) **Shop link:** a crocheter's designs with their own prices and delivery times |
| ![Little Bee Amigurumi design page with materials and Meera's price](docs/screenshots/design.png) **Design:** details, materials and the shop's offer                                               | ![Make kit: materials and a written pattern with five rows ticked off](docs/screenshots/kit.png) **Make kit:** a row tracker, stitch tooltips and a US/UK terms switch                              |
| ![Crocheter inbox with three new requests, one of them custom](docs/screenshots/inbox.png) **Inbox:** accept, decline or chat on WhatsApp or Instagram; custom orders get a price                   | ![Admin dashboard with tiles, a requests-per-week chart and top designs](docs/screenshots/admin-dashboard.png) **Admin:** stats, review queue, designs, categories and users                        |

<p align="center"><img src="docs/screenshots/mobile-dark.png" alt="The design page on a phone in dark mode" width="280"><br><b>Phone, dark mode:</b> every page works at 375 px</p>

## How it works

```mermaid
flowchart LR
  SPA["React SPA<br/>Vite · Redux Toolkit · RTK Query<br/>Netlify"]
  API["Express API<br/>JWT + refresh cookie · Zod · roles<br/>Render"]
  DB[("MongoDB Atlas<br/>users · designs · shops · requests")]
  CDN["Cloudinary<br/>design images · reference photos"]
  YT["YouTube<br/>embedded tutorials"]

  SPA -- "HTTPS JSON with credentials" --> API
  API -- Mongoose --> DB
  SPA -- "signed direct upload (admins, crocheters)" --> CDN
  API -- "upload signatures · customers' reference photos" --> CDN
  SPA -- "IFrame player API" --> YT
```

| Folder                 | What's in it                                                                                                                                                                                                |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [frontend/](frontend/) | React 19 + Vite, Tailwind 4, React Router, Redux Toolkit / RTK Query, react-hook-form + Zod. Vitest + Testing Library tests with axe checks, and Playwright end-to-end tests. [README](frontend/README.md) |
| [backend/](backend/)   | Node 24 + Express 5, MongoDB with Mongoose, Zod validation, JWT auth, Cloudinary. Supertest API tests on an in-memory MongoDB. [README](backend/README.md) · [Deploying](backend/docs/DEPLOY.md)            |
| [docs/](docs/)         | [Design doc](docs/DESIGN.md), [tickets](docs/TICKETS.md) and the clickable [prototype](docs/prototype.html)                                                                                                 |

## Challenges solved

- **A free server that sleeps.** Render's free plan takes up to a minute to wake, and its gateway answers with HTML error pages meanwhile. The app recognises those and network failures, shows a "Waking up the server…" notice after 3 seconds, and retries reads with backoff for about a minute. Writes are never retried automatically, so nothing is sent twice.
- **Sign-in across two domains.** The app (Netlify) and the API (Render) are different sites, so the refresh token is an httpOnly `SameSite=None; Secure` cookie, and the short-lived access token is kept only in memory. Each refresh rotates the token and spots reuse of an old one. Requests that fail together share a single refresh. CORS accepts only the listed frontends: the live site and the local dev server.
- **Orders without accounts.** Customers send a request with just a name and WhatsApp or Instagram, then follow it on a tracking page whose unguessable code is the key. A quick resend returns the same request instead of a copy, the public forms are rate-limited, and status changes follow a fixed path (sent, accepted, paid, being made, shipped, finished), with a 409 for any other move.
- **Uploads without a big server.** Design images go from the browser straight to Cloudinary with a short-lived signature from the API, so the server never handles large files. Customers' reference photos for custom orders (up to 3, 5 MB each) go through the API with type and size checks, and are deleted 60 days after the order closes.
- **A hidden admin area.** Nothing public links to it, the admin code is a separate lazy-loaded chunk, and anyone but a signed-in admin gets the normal 404 page, from the app and the API. Admins are created from a terminal only, sign in with a password plus an authenticator code, and have 5 login attempts per 15 minutes; their sessions end after 8 hours.
- **Crochet-specific tools.** US and UK patterns use the same abbreviations for different stitches (US "sc" is UK "dc"), so the pattern converts on the fly, with a tooltip for each stitch. The row tracker saves ticks on the device, and pattern sections jump to the matching point in the video.
- **Accessible and fast.** Lighthouse scores 100 for accessibility, best practices and SEO, and 95–100 for desktop performance. axe finds no problems in either theme, every page works by keyboard and at 375 px, and pages load lazily behind skeletons.

## Checks

GitHub Actions runs on every pull request and every push to `main` ([ci.yml](.github/workflows/ci.yml)):

- **Backend:** ESLint, Prettier, and the Supertest API tests against a throwaway in-memory MongoDB (no secrets needed).
- **Frontend:** ESLint, Prettier, the Vitest tests, and the production build.
- **End-to-end:** the main flows in real Chrome with Playwright, in under 5 minutes: requesting a design, an order from request to finished, following a pattern, and publishing a design.

Every night at midnight (India) [e2e-nightly.yml](.github/workflows/e2e-nightly.yml) runs all the Playwright tests; it can also be started by hand from the Actions tab.

Render deploys the API only after a commit's checks pass, so a failing commit never goes live.

## Run it locally

Needs Node 24 and a MongoDB database (the Atlas free tier works). Copy `backend/.env.example` to `backend/.env` and fill it in ([backend/README.md](backend/README.md) explains each value), and copy `frontend/.env.example` to `frontend/.env`. Then:

```bash
cd backend && npm install && npm run seed && npm run dev    # API on http://localhost:5000
cd frontend && npm install && npm run dev                   # app on http://localhost:2500
```
