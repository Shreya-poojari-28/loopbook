# Loopbook — Ticket plan

Two teams: **Frontend (FE)** and **Backend (BE)**. Every ticket is assigned to Shreya.
Labels = roadmap phase from [DESIGN.md](DESIGN.md) section 11. Priority: P1 urgent → P4 low.

> **Created in Linear on 20 Dec 2026.** Linear's issue numbers don't match the numbers below. Each Linear issue's description ends with "Plan ref: BE-n / FE-n", which points back to this file. The Backend team was renamed from the old "Shreya Poojari" (SHR) team, so it starts at BE-3. Every issue has a phase label: "Phase 1 Foundation" through "Phase 6 Stretch".

## Backend (BE)

| # | Title | Phase | Priority | Details / done when |
|---|---|---|---|---|
| BE-1 | Set up Express project structure | 1 Foundation | P1 | `backend/src` folders per DESIGN §8, ESLint + Prettier, `npm run dev` with nodemon, `GET /api/v1/health` returns 200 |
| BE-2 | Env config and validation | 1 Foundation | P1 | `.env.example` with all vars from §9; app refuses to start if a required var is missing (Zod) |
| BE-3 | Connect MongoDB Atlas with Mongoose | 1 Foundation | P1 | Free M0 cluster, connection with retry, clean shutdown |
| BE-4 | Central error handler and response format | 1 Foundation | P1 | `{ success, data, meta }` / `{ success:false, error:{code,message,fields} }`; 404 handler; async wrapper |
| BE-5 | Security middleware | 1 Foundation | P2 | Helmet, CORS allow-list for `CLIENT_URL` with credentials, JSON size limit, rate-limit helper |
| BE-6 | User model and auth: register / login / logout | 1 Foundation | P1 | bcrypt hashing, roles `customer` / `crocheter` / `admin`, generic "Email or password is wrong" |
| BE-7 | JWT access + refresh tokens | 1 Foundation | P1 | Short access token, refresh token in httpOnly `SameSite=None; Secure` cookie, `/auth/refresh`, `/auth/me` |
| BE-8 | `requireAuth` and `requireRole` middleware | 1 Foundation | P1 | Role read from DB; non-admin on `/admin/*` gets 404 |
| BE-9 | Hidden admin login with 2FA | 1 Foundation | P2 | `/auth/admin/login` with password + TOTP code (`otplib`), strict rate limit (5 / 15 min), shorter session |
| BE-10 | `create-admin` script | 1 Foundation | P2 | `npm run create-admin` creates an admin and prints the TOTP setup QR/secret; no admin sign-up via API |
| BE-11 | Category model and CRUD | 2 Designs | P2 | Public list; admin create / update / delete; slug unique |
| BE-12 | Design model with pattern sub-document | 2 Designs | P1 | Fields from §5 incl. pattern sections/rows, video chapters, owner, visibility, review, patternPrivate; indexes |
| BE-13 | Admin design CRUD | 2 Designs | P1 | `POST/PATCH/DELETE /designs`; delete also removes Cloudinary images |
| BE-14 | Cloudinary signed uploads | 2 Designs | P1 | `POST /uploads/signature`; folder per env; type and 5 MB limit |
| BE-15 | Public designs list with search, filters, pagination | 2 Designs | P1 | `?q=&category=&difficulty=&page=&sort=` using text index; `GET /designs/:slug` |
| BE-16 | Make-kit endpoint | 3 Make kit | P1 | `GET /designs/:slug/kit` returns video + full pattern; respects `patternPrivate` (owner only) |
| BE-17 | Crocheter profile (shop) model and endpoints | 4 Requests | P1 | `crocheterProfiles` per §5; `GET /shops/:handle`, `GET/PATCH /shops/me`, handle unique |
| BE-18 | Shop offerings | 4 Requests | P1 | `PUT /shops/me/offerings` with price, delivery days, active |
| BE-19 | Request model and public "send request" | 4 Requests | P1 | `POST /shops/:handle/requests`, no login, rate-limited; tracking code generated; price copied from offering |
| BE-20 | Public tracking endpoint | 4 Requests | P1 | `GET /track/:code` returns status timeline, design, payment note only after accept |
| BE-21 | Crocheter inbox and status updates | 4 Requests | P1 | `GET /requests/inbox`; `PATCH /requests/:id/status` with allowed transitions sent→accepted→paid→in_progress→shipped→finished (+ declined) and timeline entries |
| BE-22 | Save row progress | 3 Make kit | P3 | `PATCH /requests/:id/progress` stores completed row labels |
| BE-23 | Custom requests with reference photos | 4 Requests | P2 | `POST /shops/:handle/custom-requests` multipart, max 3 images, 5 MB, jpg/png/webp, `loopbook/refs/` folder, rate limit; accept stores agreed price + date |
| BE-24 | Crocheter original designs | 4 Requests | P2 | `GET/POST /designs/mine`, `PATCH/DELETE /designs/mine/:id`; visibility `shop` live at once |
| BE-25 | Share original with library + admin review | 4 Requests | P2 | `POST /designs/mine/:id/share`; `GET /admin/reviews`, `PATCH /admin/reviews/:id` approve / reject with reason |
| BE-26 | Turn custom order into a design | 6 Stretch | P3 | `POST /requests/:id/to-design` creates a draft original from a delivered custom request |
| BE-27 | Admin stats, users and hide design | 5 Polish | P3 | `GET /admin/stats`, `GET /admin/users` + role change, `PATCH /admin/designs/:id/hide`, admin action log |
| BE-28 | Clean up old reference photos | 5 Polish | P3 | Scheduled job deletes refs 60 days after delivered / declined |
| BE-29 | Seed script | 5 Polish | P2 | Categories, sample designs with patterns, one demo shop, demo accounts |
| BE-30 | API tests with Supertest | 5 Polish | P2 | Auth, role guards, request flow, custom request upload limits |
| BE-31 | Swagger / OpenAPI docs | 5 Polish | P3 | Served at `/api/docs` |
| BE-32 | Deploy backend to Render | 5 Polish | P1 | Deploy from GitHub, env vars set, health check, Atlas network access |

## Frontend (FE)

| # | Title | Phase | Priority | Details / done when |
|---|---|---|---|---|
| FE-1 | Set up Vite + React project | 1 Foundation | P1 | `frontend/src` folders per §8, ESLint + Prettier, Tailwind (or CSS Modules), `VITE_API_URL` |
| FE-2 | Design tokens, light/dark theme, base components | 1 Foundation | P2 | Colours, type, Button, Input, Chip, Card, Modal, Toast |
| FE-3 | Router with route groups and guards | 1 Foundation | P1 | Public, customer, crocheter, admin groups; `ProtectedRoute`, `RoleRoute`; admin routes lazy-loaded |
| FE-4 | Redux store and RTK Query base API | 1 Foundation | P1 | `authSlice`, `uiSlice`; base query adds access token and retries once via `/auth/refresh` |
| FE-5 | Login and sign-up page (customer / crocheter) | 1 Foundation | P1 | "I am a" choice, email + password, keep me signed in, forgot password, "Continue without an account" for customers |
| FE-6 | Hidden admin login page `/admin/login` | 1 Foundation | P2 | Not linked anywhere, password + 6-digit code, `noindex`; non-admins on `/admin/*` see 404 |
| FE-7 | App bar with account menu and log out | 1 Foundation | P2 | Role-specific nav, user name, log out |
| FE-8 | Design library page | 2 Designs | P1 | Grid, category filters, search, pagination / infinite scroll, filters synced to URL |
| FE-9 | Design detail page | 2 Designs | P1 | Image carousel, difficulty, materials; customer vs crocheter actions |
| FE-10 | Admin design editor | 2 Designs | P1 | Form with React Hook Form + Zod, pattern editor (sections → rows), chapters, materials, draft / publish |
| FE-11 | Image uploader (Cloudinary direct) | 2 Designs | P1 | Drag & drop, progress, 3 images max, alt text required |
| FE-12 | Admin designs table and categories | 2 Designs | P2 | Search, status chips, edit, delete, hide; category manager |
| FE-13 | Make kit page | 3 Make kit | P1 | YouTube embed (`youtube-nocookie`), chapters, materials, written pattern |
| FE-14 | Row tracker | 3 Make kit | P1 | Tap rows to tick, progress bar, saved to localStorage and API |
| FE-15 | Stitch tooltips and US/UK toggle | 3 Make kit | P2 | Abbreviation tooltips and glossary; US↔UK term conversion |
| FE-16 | Video ↔ pattern sync | 6 Stretch | P3 | Section button seeks the YouTube player to its chapter (IFrame Player API) |
| FE-17 | Crocheter shop page `/c/:handle` | 4 Requests | P1 | Shop header, offered designs with prices, "how it works" strip, custom-order card |
| FE-18 | Request modal | 4 Requests | P1 | Name, WhatsApp / Instagram, colour, size, notes; no account needed |
| FE-19 | Confirmation + tracking page `/track/:code` | 4 Requests | P1 | Status timeline, prefilled "Continue on WhatsApp" (`wa.me`) and Instagram buttons, copy tracking link, payment note after accept |
| FE-20 | Custom request form with reference photos | 4 Requests | P2 | Description, up to 3 photos, link, size, budget, needed-by date |
| FE-21 | Crocheter inbox | 4 Requests | P1 | New / In progress / Done tabs; one next-step button per status; accept custom with agreed price + date; chat button |
| FE-22 | My shop settings | 4 Requests | P1 | Shop link copy, profile, contact, payment note, custom-order settings, offerings table |
| FE-23 | My designs + new original design | 4 Requests | P2 | List with visibility chips, editor with "Only my shop" / "Share with library", pattern private toggle |
| FE-24 | Admin review queue | 4 Requests | P2 | Approve / reject with required reason |
| FE-25 | Admin dashboard | 5 Polish | P3 | Stats tiles, requests per week chart, most requested designs |
| FE-26 | "Turn into a design" from delivered custom order | 6 Stretch | P3 | Prefills the new design form |
| FE-27 | Loading, empty and error states + "Waking up the server" | 5 Polish | P2 | Skeletons, friendly errors, cold-start loader |
| FE-28 | Accessibility and Lighthouse 90+ | 5 Polish | P2 | Keyboard nav, focus states, contrast, alt text, responsive at 375 px |
| FE-29 | Frontend tests | 5 Polish | P2 | Vitest + React Testing Library; one Playwright test for "send a request" |
| FE-30 | Deploy frontend to Netlify | 5 Polish | P1 | `_redirects` for SPA routes, env var, deploy previews per PR |
| FE-31 | README with demo accounts and screenshots | 5 Polish | P2 | Live link, demo logins, architecture diagram, GIF, "challenges solved" |
| FE-32 | PWA: open saved patterns offline | 6 Stretch | P4 | Service worker caches make kits the user opened |

## Shared (create in Backend team)

| # | Title | Phase | Priority | Details |
|---|---|---|---|---|
| BE-33 | GitHub repo and CI | 1 Foundation | P1 | Monorepo with `frontend/` and `backend/`; GitHub Actions run lint + tests for both on every PR |
