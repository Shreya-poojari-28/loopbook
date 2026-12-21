# Deploying the backend to Render

The API runs on Render's free web service, built from GitHub. The settings live in
[`render.yaml`](../../render.yaml) at the repo root (a Render Blueprint), so Render fills
them in and only asks for the secret values. Pushing backend changes to `main` redeploys it.

The live API uses the same Atlas database (`loopbook`) as local development, so the admin
account and seed data are already there. Anything you change locally (seed resets, test
orders) shows on the live site too.

## 1. Let Render reach Atlas

Render's free services don't have fixed outgoing IP addresses, so Atlas must accept
connections from anywhere; the database user's password is what protects it.

Atlas → **Security → Network Access** → **Add IP Address** → **Allow access from anywhere**
(`0.0.0.0/0`) → Confirm. Check the database user has a long random password.

## 2. Create the service from the Blueprint

1. Sign in at [render.com](https://render.com) (signing in with GitHub is easiest). The free
   plan needs no card.
2. **New → Blueprint**, connect GitHub and give Render access to only the `loopbook` repo.
3. Pick the repo. Render reads `render.yaml` and shows one service, `loopbook-api`.
4. Fill in the values it asks for, copying them from `backend/.env`:

   | Name                    | Value             |
   | ----------------------- | ----------------- |
   | `MONGODB_URI`           | Same as in `.env` |
   | `CLOUDINARY_CLOUD_NAME` | Same as in `.env` |
   | `CLOUDINARY_API_KEY`    | Same as in `.env` |
   | `CLOUDINARY_API_SECRET` | Same as in `.env` |

5. **Apply**. The first build takes a few minutes.

Already set by the Blueprint:

| Setting                                   | Value                                                                           |
| ----------------------------------------- | ------------------------------------------------------------------------------- |
| Root directory                            | `backend`                                                                       |
| Build / start                             | `npm ci --omit=dev` / `npm start`                                               |
| Node version                              | 24, from `"engines"` in `package.json`                                          |
| Health check                              | `/api/v1/health`                                                                |
| Region                                    | Singapore (change `region` in `render.yaml` if your Atlas cluster is elsewhere) |
| `NODE_ENV`                                | `production`                                                                    |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` | Random values Render generates, different from your local ones                  |
| `CLIENT_URL`                              | `http://localhost:2500` until the frontend is deployed                          |

Render sets `PORT` itself. Don't add `DNS_SERVERS` (only for some Windows machines) or
`DEMO_PASSWORD` (only used by the seed script). If a variable is missing or invalid the
service stops at start-up and the log says which one.

In production, design images go to `loopbook/prod/` and reference photos to
`loopbook/refs/prod/` on Cloudinary, and `/api/docs` leaves out the hidden admin routes.

## 3. Check it

When the service shows **Live**:

```powershell
curl.exe https://loopbook-api.onrender.com/api/v1/health
```

(use the address Render shows if it differs) expects `"status":"ok"` and `"db":"connected"`.
The API docs are at `/api/docs`.

When the frontend is deployed, change `CLIENT_URL` to its address (Render → the service →
**Environment**) and save; Render redeploys. The API refuses browser requests from any
other site, and the sign-in cookie only works with that address.

## Good to know

- **Sleeping:** a free service sleeps after 15 minutes without requests; the next request
  wakes it, which can take up to a minute. The frontend shows a "waking up" loader using
  `/api/v1/health`.
- **Daily jobs:** old custom-order reference photos are deleted shortly after each start and
  then daily while awake. `npm run cleanup-refs` does the same from your computer.
- **Logs:** Render → the service → **Logs**. Every error is logged with its request.
- **Rolling back:** Render → the service → **Events** → pick an earlier deploy → **Rollback**.
- **Redeploys:** only changes under `backend/` or to `render.yaml` trigger one.

## Troubleshooting

| Log says                                                  | Fix                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `Invalid environment variables: ... is missing`           | Add the variable under **Environment**                                                      |
| `Could not connect to MongoDB` / server selection timeout | Atlas Network Access (step 1), or the password in `MONGODB_URI`                             |
| `ORIGIN_NOT_ALLOWED` (403) in the browser                 | `CLIENT_URL` must exactly match the frontend address, with `https://` and no trailing slash |
| Build fails choosing a Node version                       | Check `"engines": { "node": "24.x" }` in `backend/package.json`                             |
