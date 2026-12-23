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
browser requests from its `CLIENT_URL`, which is `http://localhost:2500` locally. If 2500 is
busy, Vite stops instead of picking another port.

| Script                 | What it does                                |
| ---------------------- | ------------------------------------------- |
| `npm run dev`          | Dev server on port 2500                     |
| `npm run build`        | Production build into `dist/`               |
| `npm run preview`      | Serve the build on port 2501                |
| `npm test`             | Vitest unit tests (`test:watch` to watch)   |
| `npm run test:e2e`     | Playwright end-to-end test (see below)      |
| `npm run lint`         | ESLint (`lint:fix` to fix)                  |
| `npm run format`       | Prettier write (sorts Tailwind classes too) |
| `npm run format:check` | Prettier check (for CI)                     |

**Tests.** Vitest and Testing Library cover pages and components in jsdom, each with its
own fake API answers; the main pages also run an axe accessibility check. One Playwright test
(`e2e/send-request.spec.js`) walks the main customer flow in real Chrome: a shop link, the
design, the request form, the tracking page. It builds the app with a made-up API address and
answers every API call in the browser, so it needs no backend and never touches the live data.
It uses the installed Chrome (`channel: 'chrome'`), so there is no browser download.

On Windows PowerShell, use `npm.cmd` (e.g. `npm.cmd run dev`) if `npm` is blocked by the script execution policy.

## Design system

- **Tokens** live in [src/index.css](src/index.css): semantic colours (`bg`, `surface`, `sunk`, `line`,
  `field-line`, `ink`, `muted`, `accent`, `warn`, `info`, `bad`, `wa` and their `-soft` tints), yarn
  colours, fonts (Inter, Bricolage Grotesque, JetBrains Mono, self-hosted) and radii. Use them as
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

## Environment

| Variable       | Example                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------- |
| `VITE_API_URL` | `http://localhost:5000/api/v1` (local), `https://loopbook-api.onrender.com/api/v1` (live) |

It's read at build time; the app refuses to start without it.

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
