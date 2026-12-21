# Loopbook

A crochet design library: customers pick designs from pictures and send a request; crocheters open the request and get a YouTube tutorial, the written stitch pattern and a row tracker; admins upload and manage designs.

| Folder | What goes here |
|---|---|
| [frontend/](frontend/) | React (Vite) + Redux Toolkit app, deployed to Netlify |
| [backend/](backend/) | Node.js + Express REST API with MongoDB, deployed to Render: [API docs](https://loopbook-api.onrender.com/api/docs) |
| [docs/](docs/) | [Project design](docs/DESIGN.md) and the clickable [prototype](docs/prototype.html) |

The backend API is built and tested (see [backend/README.md](backend/README.md)); the frontend comes next. The design is in [docs/DESIGN.md](docs/DESIGN.md) and the ticket plan in [docs/TICKETS.md](docs/TICKETS.md).

## Checks

GitHub Actions runs on every pull request and every push to `main` ([.github/workflows/ci.yml](.github/workflows/ci.yml)):

- **Backend:** ESLint, Prettier check, and the Supertest API tests against a throwaway in-memory MongoDB (no secrets needed)
- **Frontend:** lint, tests and build, once `frontend/package.json` exists
