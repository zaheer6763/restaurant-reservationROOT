# Deployment Guide

This guide walks through deploying the Restaurant Reservation System to production:
**MongoDB Atlas** (database) → **Render** (backend API) → **Vercel** (frontend).

> **Why you, not me:** each of these needs an account, billing details (even on free
> tiers), and credentials only you can create. I don't have access to your accounts on
> any of these platforms, so I can't obtain live URLs for you directly — I *did* attempt
> a real deployment to the Vercel connector available in this environment, and it failed
> with a genuine 403 ("You don't have permission to create a project") from that
> specific connected account, not a code or configuration problem. Everything below is
> built and tested to make your actual deployment as close to copy-paste as possible.

Do these **in order** — the backend needs the database's connection string, and the
frontend needs the backend's live URL.

---

## 1. MongoDB Atlas (database)

1. Create a free account at [mongodb.com/cloud/atlas](https://www.mongodb.com/cloud/atlas/register).
2. Create a new **Project**, then build a **free M0 cluster** (Shared, no credit card
   required on the free tier as of this writing — confirm current pricing on Atlas
   before proceeding).
3. **Database Access** (left sidebar) → *Add New Database User*. Create a user with a
   strong auto-generated password — save it somewhere safe, you'll need it in step 5.
4. **Network Access** (left sidebar) → *Add IP Address* → *Allow Access from Anywhere*
   (`0.0.0.0/0`). Render's outbound IPs aren't static on the free plan, so this is the
   simplest option; for a stricter setup later, look up Render's static outbound IP
   add-on and allowlist that instead.
5. **Database** (left sidebar) → *Connect* on your cluster → *Drivers* → copy the
   connection string. It looks like:
   ```
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/?retryWrites=true&w=majority
   ```
   Replace `<username>`/`<password>` with the values from step 3, and add a database
   name before the `?`, e.g. `.../restaurant_reservation?retryWrites=true...`. **Save
   this full string** — it's your `MONGODB_URI` for Render in the next section.

---

## 2. Render (backend API)

### Push to GitHub first
Render deploys from a GitHub repository. If you haven't already:
```bash
cd restaurant-reservation
git init
git add .
git commit -m "Initial commit"
gh repo create restaurant-reservation --public --source=. --push
# or manually: create a repo on github.com, then
#   git remote add origin https://github.com/<you>/restaurant-reservation.git
#   git push -u origin main
```

### Deploy via the included Blueprint
This repo includes `render.yaml` at the root, which defines the service (Node runtime,
build/start commands, health check path). Render can read this directly:

1. Go to [dashboard.render.com](https://dashboard.render.com) → **New** → **Blueprint**.
2. Connect your GitHub account and select the `restaurant-reservation` repo.
3. Render detects `render.yaml` and shows the `restaurant-reservation-api` service. It
   will prompt you for the env vars marked `sync: false` — fill in:

   | Variable | Value |
   |---|---|
   | `MONGODB_URI` | The connection string from step 1.5 |
   | `JWT_ACCESS_SECRET` | A random 32+ character string — generate with `openssl rand -hex 32` |
   | `JWT_REFRESH_SECRET` | A **different** random 32+ character string |
   | `CLIENT_URL` | Your Vercel URL from Section 3 — leave a placeholder like `https://placeholder.vercel.app` for now if deploying the backend first, and update it after Section 3 (Render redeploys automatically on env var changes) |
   | `ADMIN_EMAIL` | The email for your seeded admin account |
   | `ADMIN_PASSWORD` | A strong password for that admin account |

4. Click **Apply**. Render builds and deploys — this takes a few minutes on the first
   deploy. Once live, your API is at `https://restaurant-reservation-api-XXXX.onrender.com`
   (Render assigns the exact subdomain; copy it from the dashboard).

### If you'd rather configure manually (no Blueprint)
New → **Web Service** → connect the repo → set **Root Directory** to `server` → **Build
Command** `npm install` → **Start Command** `npm start` → **Health Check Path**
`/api/health` → add the same env vars listed in the table above (plus the ones with
fixed values in `render.yaml` — `NODE_ENV=production`, `JWT_ACCESS_EXPIRES_IN=15m`, etc.)
manually in the dashboard's Environment tab.

### Seed the database
Once deployed, open a **Shell** from the Render service dashboard and run:
```bash
npm run seed
```
This creates your admin account and the 5 initial tables — see the
[BUILD_LOG's "Database Models" section](./BUILD_LOG.md#database-models) for exactly what gets
created and why it's safe to re-run.

### Verify
Visit `https://<your-render-url>/api/health` — you should see
`{"success":true,"message":"Service is healthy","data":{"status":"ok","database":"connected",...}}`.
If `database` says `"disconnected"`, double-check `MONGODB_URI` and that Network Access
in Atlas allows Render's IP (Section 1.4).

> **Free tier note:** Render's free web services spin down after 15 minutes of
> inactivity and take ~30-60 seconds to wake back up on the next request. That's normal,
> not a bug — the first request after idle time will be slow, then fast again.

---

## 3. Vercel (frontend)

1. Go to [vercel.com](https://vercel.com) → **Add New** → **Project** → import the same
   GitHub repo.
2. Vercel will try to detect the framework at the repo root, but the frontend lives in
   `client/`. Set:
   - **Root Directory**: `client`
   - **Framework Preset**: Vite (should auto-detect once Root Directory is set)
   - Build/Output settings can stay at their Vite defaults — `client/vercel.json` (in
     this repo) also declares them explicitly and adds the SPA rewrite rule React
     Router needs (without it, refreshing on a deep link like `/admin/reservations`
     would 404).
3. **Environment Variables** — add:

   | Name | Value |
   |---|---|
   | `VITE_API_BASE_URL` | `https://<your-render-url>/api` (from Section 2) |

4. Click **Deploy**. A few minutes later you'll have a live URL like
   `https://restaurant-reservation.vercel.app`.
5. **Go back to Render** and update `CLIENT_URL` to this real Vercel URL (Section 2 had
   you use a placeholder) — the backend's CORS config only allows requests from exactly
   this origin, so the app won't work end-to-end until this is set correctly. Render
   redeploys automatically when you save the env var change.

### Verify end-to-end
Visit your Vercel URL, register an account, and try booking a reservation. If you see a
network error, open the browser console — a CORS error there almost always means
`CLIENT_URL` on Render doesn't exactly match your Vercel URL (check for a trailing
slash mismatch, or `https` vs `http`).

---

## Updating a deployment later

- **Backend**: push to your GitHub repo's default branch — Render redeploys
  automatically. Or trigger a manual deploy from the Render dashboard.
- **Frontend**: same — push to GitHub, Vercel redeploys automatically. Every push also
  gets its own preview URL before you promote it to production, if you want to check a
  change first.
- **Env var changes**: both platforms redeploy automatically when you change an env var
  through their dashboard.

## Rotating secrets

If a `JWT_ACCESS_SECRET`/`JWT_REFRESH_SECRET` ever leaks, generate a new one
(`openssl rand -hex 32`) and update it in Render's dashboard. This invalidates every
existing session immediately (all users get logged out) — expected and correct for a
secret rotation, not a bug.
