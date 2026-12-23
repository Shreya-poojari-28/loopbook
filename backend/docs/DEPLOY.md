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
| `CLIENT_URL`                              | `https://loop-book.netlify.app,http://localhost:2500` (site first, then local)  |
| `ALLOW_DEPLOY_PREVIEWS`                   | Not set (`false`); see [Netlify deploy previews](#netlify-deploy-previews)      |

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

`CLIENT_URL` lists the frontends that may call the API, comma-separated:
`https://loop-book.netlify.app,http://localhost:2500` in `render.yaml` and on Render (the
service → **Environment**). The first is the public site, and tracking links are built from
it; the second lets a local dev server on port 2500 use the live API. The API refuses
browser requests from any other address. If one changes, change it in both places, so a
later Blueprint sync doesn't put the old value back.

### Netlify deploy previews

Netlify builds a preview of the frontend for every pull request, at
`https://deploy-preview-<PR number>--<site>.netlify.app`, and previews use the live API. To
let them through, add `ALLOW_DEPLOY_PREVIEWS` = `true` under **Environment**. It only
works when `CLIENT_URL` is a `https://<site>.netlify.app` address, and only that site's
previews are allowed (not branch deploys or other sites). Without it (the default, `false`)
the API refuses every request from a preview with `ORIGIN_NOT_ALLOWED`, so previews load no data
(the browser reports it as a network error, and the app keeps showing "Waking up the server…").

A preview runs the pull request's code with the live database and, for anyone who opens it
signed in, their real session. Only turn this on if pull requests come from people you trust,
and keep Netlify's previews for pull requests from forks switched off (see
[frontend/README.md](../../frontend/README.md#deploying-to-netlify)).

### Password reset emails

"Forgot password" emails go out through [Brevo](https://www.brevo.com), whose free plan can send
from a single verified address, so no domain name is needed. Until it's set up, the API answers
`EMAIL_UNAVAILABLE` (503) and everything else works as normal.

1. Create a Brevo account. If it asks you to activate transactional email, do that too.
2. **Senders, domains** → add the address emails should come from, and confirm it with the
   code Brevo sends. With a Gmail or similar address, Brevo swaps the visible address for one of
   its own, so check the spam folder when testing.
3. **SMTP & API → API keys** → create a key.
4. If Brevo's **Security** settings limit API keys to known IP addresses, turn that off for API
   keys: Render's free services don't have a fixed address.
5. Render → the service → **Environment** → add `BREVO_API_KEY` (the key) and `EMAIL_FROM` (the
   address from step 2). Set both or neither: with only one, the service won't start.

Links go to the first address in `CLIENT_URL`. Admins can't reset by email; they use
`npm run create-admin -- --reset-2fa`.

## Good to know

- **Sleeping:** a free service sleeps after 15 minutes without requests; the next request
  wakes it, which can take up to a minute. The frontend shows a "waking up" loader using
  `/api/v1/health`.
- **Daily jobs:** shortly after each start, and then daily while awake, the API deletes
  - reference photos of custom orders that closed 60+ days ago (`npm run cleanup-refs` does the
    same from your computer);
  - design photos in `loopbook/prod` that were uploaded over a day ago but never saved on a
    design. Locally, `npm run cleanup-uploads` lists the ones in `loopbook/dev`, and
    `npm run cleanup-uploads -- --delete` deletes them.
- **Logs:** Render → the service → **Logs**. Every error is logged with its request.
- **Rolling back:** Render → the service → **Events** → pick an earlier deploy → **Rollback**.
- **Redeploys:** only changes under `backend/` or to `render.yaml` trigger one, and only
  once that commit's CI checks pass (`autoDeployTrigger: checksPass`). A failing commit
  isn't deployed; the last good one keeps running. **Manual Deploy** on Render still works.

## Troubleshooting

| Log says                                                  | Fix                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `Invalid environment variables: ... is missing`           | Add the variable under **Environment**                                                      |
| `Could not connect to MongoDB` / server selection timeout | Atlas Network Access (step 1), or the password in `MONGODB_URI`                             |
| `ORIGIN_NOT_ALLOWED` (403) in the browser                 | `CLIENT_URL` must exactly match the frontend address, with `https://` and no trailing slash |
| `could not send a reset email: Brevo answered 401`        | The key is wrong, or Brevo is blocking Render's IP address (see Password reset emails)      |
| Build fails choosing a Node version                       | Check `"engines": { "node": "24.x" }` in `backend/package.json`                             |
