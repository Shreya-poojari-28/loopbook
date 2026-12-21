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
| `npm run lint`         | ESLint (`lint:fix` to fix)                  |
| `npm run format`       | Prettier write (sorts Tailwind classes too) |
| `npm run format:check` | Prettier check (for CI)                     |

On Windows PowerShell, use `npm.cmd` (e.g. `npm.cmd run dev`) if `npm` is blocked by the script execution policy.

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
