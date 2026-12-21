# Deploying the backend to Koyeb

The API runs on Koyeb's free web service, built straight from GitHub with Koyeb's Node
buildpack (no Dockerfile needed). Pushing to `main` redeploys it.

You need: the code on GitHub (the repo has `backend/` and `frontend/` folders), a Koyeb
account, and access to the MongoDB Atlas project and Cloudinary account you already use.

## 1. Choose the production database

Use a separate database on the same Atlas cluster, so trying things locally never changes
the live demo. Only the database name in the connection string changes:

```
mongodb+srv://<user>:<password>@<cluster>.mongodb.net/loopbook-prod?retryWrites=true&w=majority
```

Then, from your own computer, create the production admin and the sample content in it. In
PowerShell, inside `backend/` (the variable applies to this window only; `.env` never
overrides it):

```powershell
$env:MONGODB_URI = "<the loopbook-prod connection string>"
npm.cmd run create-admin
npm.cmd run seed
Remove-Item Env:MONGODB_URI
```

Set `DEMO_PASSWORD` in `.env` before `npm run seed` if the live demo should have the
one-click demo customer and crocheter.

(Using the existing `loopbook` database instead also works: then skip this step.)

## 2. Let Koyeb reach Atlas

Koyeb's free instances don't have fixed outgoing IP addresses, so Atlas must accept
connections from anywhere; the database user's password is what protects it.

Atlas → **Network Access** → **Add IP Address** → **Allow access from anywhere**
(`0.0.0.0/0`). Check the database user has a long random password.

## 3. Create the service

Koyeb → **Create Web Service** → **GitHub** → pick the repository.

| Setting        | Value                                          |
| -------------- | ---------------------------------------------- |
| Branch         | `main`                                         |
| Builder        | Buildpack                                      |
| Work directory | `backend`                                      |
| Build command  | (leave empty)                                  |
| Run command    | `npm start` (the default)                      |
| Instance       | Free                                           |
| Region         | The one closest to your Atlas cluster's region |
| Exposed port   | `8000`, HTTP, path `/`                         |
| Health check   | HTTP, port `8000`, path `/api/v1/health`       |

Node 24 comes from `"engines"` in `package.json`. The app listens on `PORT`, which Koyeb sets
to 8000, and stops cleanly on Koyeb's SIGTERM.

## 4. Environment variables

Add these under **Environment variables**. Store the secret ones as Koyeb **Secrets**
(Koyeb → Secrets) and reference them, so they never show in the service settings.

| Name                    | Value                                                                                                  | Secret? |
| ----------------------- | ------------------------------------------------------------------------------------------------------ | ------- |
| `NODE_ENV`              | `production`                                                                                           |         |
| `MONGODB_URI`           | Connection string from step 1                                                                          | yes     |
| `JWT_ACCESS_SECRET`     | New random value (see below), not the one in your `.env`                                               | yes     |
| `JWT_REFRESH_SECRET`    | Another new random value                                                                               | yes     |
| `CLIENT_URL`            | The frontend's address, e.g. `https://loopbook.netlify.app` (until it exists: `http://localhost:5173`) |         |
| `CLOUDINARY_CLOUD_NAME` | From Cloudinary                                                                                        |         |
| `CLOUDINARY_API_KEY`    | From Cloudinary                                                                                        | yes     |
| `CLOUDINARY_API_SECRET` | From Cloudinary                                                                                        | yes     |

Generate each JWT secret with:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Don't set `PORT` (Koyeb sets it), `DNS_SERVERS` (only for some Windows machines) or
`DEMO_PASSWORD` (only used by the seed script). If a variable is missing or invalid the
service stops at start-up and the log says which one.

In production, design images go to `loopbook/prod/` and reference photos to `loopbook/refs/prod/`
on Cloudinary, and `/api/docs` leaves out the
hidden admin routes.

## 5. Check it

When the deployment shows **Healthy**:

```powershell
curl.exe https://<your-service>.koyeb.app/api/v1/health
```

expects `"status":"ok"` and `"db":"connected"`. The API docs are at
`https://<your-service>.koyeb.app/api/docs`.

When the frontend is deployed, set `CLIENT_URL` to its address and redeploy: the API refuses
browser requests from any other site, and the sign-in cookie only works with that address.

## Good to know

- **Sleeping:** a free instance can be paused when nobody uses it; the first request
  afterwards takes a few seconds. The frontend shows a "waking up" loader using
  `/api/v1/health`.
- **Daily jobs:** old custom-order reference photos are deleted shortly after each start and
  then daily. `npm run cleanup-refs` does the same from your computer.
- **Logs:** Koyeb → the service → **Logs**. Every error is logged with its request.
- **Rolling back:** Koyeb → **Deployments** → redeploy an earlier one.

## Troubleshooting

| Log says                                                  | Fix                                                                                         |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `Invalid environment variables: ... is missing`           | Add the variable in step 4                                                                  |
| `Could not connect to MongoDB` / server selection timeout | Atlas Network Access (step 2), or the password in `MONGODB_URI`                             |
| `ORIGIN_NOT_ALLOWED` (403) in the browser                 | `CLIENT_URL` must exactly match the frontend address, with `https://` and no trailing slash |
| Build fails choosing a Node version                       | Check `"engines": { "node": "24.x" }` in `backend/package.json`                             |
