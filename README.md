# Loopbook

A crochet design library: customers pick designs from pictures and send a request; crocheters open the request and get a YouTube tutorial, the written stitch pattern and a row tracker; admins upload and manage designs.

| Folder | What goes here |
|---|---|
| [frontend/](frontend/) | React (Vite) + Redux Toolkit app, deployed to Netlify |
| [backend/](backend/) | Node.js + Express REST API with MongoDB, deployed to Render: [API docs](https://loopbook-api.onrender.com/api/docs) |
| [docs/](docs/) | [Project design](docs/DESIGN.md) and the clickable [prototype](docs/prototype.html) |

The backend API is built and tested (see [backend/README.md](backend/README.md)); the frontend is being built (see [frontend/README.md](frontend/README.md)). The design is in [docs/DESIGN.md](docs/DESIGN.md) and the ticket plan in [docs/TICKETS.md](docs/TICKETS.md).

**First visit can be slow:** the API runs on Render's free plan, which sleeps after a while without visits. Waking it takes up to a minute. The app shows "Waking up the server…" while it waits and quietly tries reads again; after that, pages load at normal speed.

## Checks

GitHub Actions runs on every pull request and every push to `main` ([.github/workflows/ci.yml](.github/workflows/ci.yml)):

- **Backend:** ESLint, Prettier check, and the Supertest API tests against a throwaway in-memory MongoDB (no secrets needed)
- **Frontend:** ESLint, Prettier check, tests (once added) and the production build
