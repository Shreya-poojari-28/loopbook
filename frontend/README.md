# Loopbook — Frontend

React 19 (Vite) · Tailwind CSS 4 · Redux Toolkit + RTK Query · React Router · React Hook Form + Zod

Hosted on **Netlify**. Talks to the API on Render.

## Getting started

Needs Node.js 24 and the backend running (see [../backend/README.md](../backend/README.md)).

```bash
npm install
cp .env.example .env   # VITE_API_URL, defaults to the local API
npm run dev            # http://localhost:2500
```

The dev server always uses port **2500** (`strictPort`), because the backend only accepts
browser requests from the addresses in its `CLIENT_URL`, which include `http://localhost:2500`
locally and on the live API. If 2500 is
busy, Vite stops instead of picking another port.

| Script                  | What it does                                |
| ----------------------- | ------------------------------------------- |
| `npm run dev`           | Dev server on port 2500                     |
| `npm run build`         | Production build into `dist/`               |
| `npm run preview`       | Serve the build on port 2501                |
| `npm test`              | Vitest unit tests (`test:watch` to watch)   |
| `npm run test:e2e`      | All Playwright end-to-end tests (see below) |
| `npm run test:e2e:main` | Only the main flows, as on pull requests    |
| `npm run lint`          | ESLint (`lint:fix` to fix)                  |
| `npm run format`        | Prettier write (sorts Tailwind classes too) |
| `npm run format:check`  | Prettier check (for CI)                     |

**Tests.** Vitest and Testing Library cover pages and components in jsdom, each with its
own fake API answers; the main pages also run an axe accessibility check. The Playwright tests
in `e2e/` walk through whole flows in real Chrome. Those tagged `@main` run on every pull request
(`test:e2e:main`); all of them run every night. They build the app with a made-up API address and
answer every API call in the browser (`e2e/fakeApi.js`), so they need no backend and never touch
the live data, but they also can't notice a change in the real API. To add one, copy a spec and
use the made-up data in `e2e/data.js`; tag it `{ tag: '@main' }` only if it's a main flow.
They use the installed Chrome (`channel: 'chrome'`), so there is no browser download.

On Windows PowerShell, use `npm.cmd` (e.g. `npm.cmd run dev`) if `npm` is blocked by the script execution policy.

## Design system

- **Tokens** live in [src/index.css](src/index.css): semantic colours (`bg`, `surface`, `sunk`, `line`,
  `field-line`, `ink`, `muted`, `accent`, `warn`, `info`, `bad`, `wa` and their `-soft` tints), yarn
  colours, fonts (Inter, Fredoka, JetBrains Mono, self-hosted) and radii. Use them as
  Tailwind classes (`bg-surface text-muted border-line`); Tailwind's default palette is switched
  off, so raw colours like `bg-blue-500` don't exist. Text/background pairs meet WCAG AA in both
  themes, and control borders (`field-line`) meet 3:1.
- **Theme:** Auto (follows the device), Light or Dark, saved in `localStorage`. `<html data-theme>`
  holds the theme in use and is set before the first paint, so pages don't flash.
  `useTheme()` and `<ThemeToggle />` read and change it.
- **Components** in [src/components/ui](src/components/ui): `Button`, `Input` / `Textarea` /
  `Select` (label, hint and error wired for screen readers; pass `ref` for React Hook Form),
  `Chip` and `StatusChip` (request status, difficulty, design status), `Card`, `Modal` (native
  `<dialog>`: focus trap, Esc, backdrop click) and toasts (`useToast()`).
- **Drawings and stitched parts** in [src/components/art](src/components/art): yarn balls, hooks, a
  basket, the bunny mascot, chain-stitch dividers, scalloped edges and price labels. How to use
  them is in the [design doc](../docs/DESIGN.md) under "Look and feel".
- **Preview:** with `npm run dev`, open http://localhost:2500/ui to see every token and component.
  The page is left out of production builds.

## Routes and guards

Routes are grouped in [src/routes](src/routes): `publicRoutes`, `customerRoutes` (any signed-in
account), `crocheterRoutes` and `adminRoutes`, assembled in `router.jsx`.

- `ProtectedRoute`: signed-out visitors go to `/login?next=…` and return afterwards (`safeNext`
  only allows same-site paths).
- `RoleRoute`: other roles see “This page is for crocheters”.
- `AdminRoute`: anyone who isn't a signed-in admin gets the normal 404, and the admin pages
  are lazy-loaded chunks downloaded only after that check. Admin pages and `/admin/login` set
  `noindex`; nothing links to `/admin/login`.

A **Preview as** switch in the footer (development only) shows the pages as a customer,
crocheter or admin without signing in. The fake user has no token, so API calls that need one
fail; sign in for real to test those.

## State and API

- **Store** ([src/app/store.js](src/app/store.js)): `auth` (user, access token, status),
  `ui` (theme preference) and the RTK Query cache. Toasts stay in `<ToastProvider>`.
- **API** ([src/app/api.js](src/app/api.js)): one RTK Query API; features add endpoints with
  `api.injectEndpoints` (see [authApi.js](src/features/auth/authApi.js)). Results are the
  response's `data`; pagination `meta` reaches `transformResponse` as `meta.page`. Errors are
  `{ status, code, message, fields? }`.
- **Tokens:** the access token is kept in memory only. The refresh token is an httpOnly cookie.
  On `401 TOKEN_EXPIRED` the base query calls `/auth/refresh` once (shared by requests that
  fail together) and retries; if that fails the user is signed out.
- **On load:** the session is restored from the cookie, but only in browsers that have signed
  in before, so new visitors don't send a refresh request.
- **Offline make kits** ([public/sw.js](public/sw.js), [src/app/offline.js](src/app/offline.js)):
  production builds register a service worker. It caches the app shell and every make kit the
  user opens (network first, so changes still show up). Starting without a connection signs
  the last crocheter back in without a token (only their id, name and role are kept), so saved
  kits open; the app signs in properly again once it's back online. Signing out, or another
  account signing in, deletes the saved kits. The dev server doesn't register the worker.

## Environment

| Variable       | Example                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:5000/api/v1` (local), `https://loopbook-api.onrender.com/api/v1` (live) |

It's read at build time; the app refuses to start without it. On Netlify it comes from
[`netlify.toml`](../netlify.toml), so there is nothing to set in the dashboard.

## Deploying to Netlify

The live site is **https://loop-book.netlify.app** (`loopbook` was taken on Netlify). Tracking
links are built from the backend's `CLIENT_URL`, so they follow that address. The settings are in the repo:

| File                                       | What it does                                                                                                   |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------------------- |
| [`../netlify.toml`](../netlify.toml)       | Builds in `frontend/` with `npm run build` on Node 24, publishes `dist/`, sets `VITE_API_URL` to the live API  |
| [`public/_redirects`](public/_redirects)   | `/* /index.html 200`: React Router handles every path, so deep links (`/designs/…`, `/track/…`) work on reload |
| [`public/_headers`](public/_headers)       | Basic security headers; hashed files in `/assets` cached for a year; `noindex` on `/admin`                     |
| [`src/deploy.test.js`](src/deploy.test.js) | Checks the three files above, so a typo fails CI                                                               |

Vite copies `public/` into `dist/`, so `_redirects` and `_headers` ship with every build.

### One-time setup (in the Netlify dashboard)

1. Sign in at [netlify.com](https://www.netlify.com) with GitHub. The free plan is enough.
2. **Add new project → Import an existing project → GitHub**, and give Netlify access to only
   the `loopbook` repo.
3. Pick the repo and the `main` branch. Netlify reads `netlify.toml` and fills in base
   directory `frontend`, build command `npm run build` and publish directory `frontend/dist`;
   leave them as they are. No environment variables are needed. **Deploy**.
4. **Project configuration → General → Project details → Change project name** to
   `loop-book`, so the address is `https://loop-book.netlify.app`.
5. Tell the API about it: `render.yaml` already sets `CLIENT_URL` to
   `https://loop-book.netlify.app,http://localhost:2500` (the site, then the local dev
   server); check Render shows the same value (see
   [backend/docs/DEPLOY.md](../backend/docs/DEPLOY.md#3-check-it)). Until then the site loads
   but every API call is refused with `ORIGIN_NOT_ALLOWED`.
6. Open the site, reload on a deep link such as `/designs/<a design's slug>`, and sign in to
   check the cookie works across the two sites.

Every push to `main` that changes the frontend then deploys it. To roll back: **Deploys** →
pick an earlier deploy → **Publish deploy**.

### Deploy previews per pull request

Netlify builds a preview of every pull request against `main` (on by default; check under
**Project configuration → Build & deploy → Continuous deployment → Deploy Previews**) at
`https://deploy-preview-<PR number>--loop-book.netlify.app`, and links it on the pull request
next to the CI checks.

Previews use the **live API and database**, from a different address than the live site, so
the API refuses them until `ALLOW_DEPLOY_PREVIEWS=true` is set on Render (see
[backend/docs/DEPLOY.md](../backend/docs/DEPLOY.md#netlify-deploy-previews)). Before turning
that on:

- If the repo is public, make sure Netlify doesn't build pull requests from forks without
  your approval (the fork / sensitive-variable setting next to Deploy Previews): a preview
  runs the pull request's code with a signed-in visitor's real session.
- Anything done on a preview (requests, sign-ups, uploads) changes the live data. Use
  `@example.com` test accounts and delete what you create.

## Structure

```
src/
  app/          store, RTK Query base api
  features/     auth, designs, requests, kit (pattern viewer + row tracker), admin
  components/   shared UI
  pages/
  routes/       public, customer, crocheter and admin route groups + guards
  hooks/
  utils/        env.js (VITE_API_URL)
```

Import from `src` with the `@/` alias, e.g. `import { API_URL } from '@/utils/env.js'`.

See [../docs/DESIGN.md](../docs/DESIGN.md) sections 7 and 10 for pages, Redux slices and features.
