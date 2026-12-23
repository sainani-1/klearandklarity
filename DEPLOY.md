# Deploy: backend on Render + frontend on Cloudflare Pages

> **Already have a deployment and just need to update it?** Jump to
> [Part 0](#part-0--updating-an-existing-deployment) first, then come back for
> the connect/verify steps.

You are deploying from the GitHub repo
`https://github.com/sainani-1/klearandklarity` (branch `master`).

```
            HTTPS                JDBC (PostgreSQL)
  Browser ─────────► Cloudflare Pages ─────┐
  App     calls      (React SPA, /dist)    │  no, the SPA calls the API:
                                           ▼
                            Render (Spring Boot) ──► PostgreSQL database
```

- **Frontend** = static React build → **Cloudflare Pages** (free, Git-connected).
- **Backend** = Spring Boot jar → **Render** (free web service, from `render.yaml`).
- **Database** = PostgreSQL → a PostgreSQL database you provision separately.

The two connect through two settings:
- Frontend `VITE_API_URL` → the Render URL + `/api`
- Backend `CORS_ALLOWED_ORIGINS` → the Cloudflare Pages URL

> Do the parts in order. Part 3 gives you the Pages URL that Part 2 needs, so if
> you set the backend up first, come back and add the CORS value afterwards.

---

## Part 0 — Updating an existing deployment

Use this if you **already have** Render + Cloudflare Pages running (old code)
and just want to ship this updated repo. The DB still lives with your PostgreSQL
provider; you do **not** need to recreate it — its credentials are stored in
your Render service env vars.

### 0.1 Grab your existing values from Render
1. Render → service `klear-and-klarity-api` → **Environment** tab.
2. Copy `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`,
   `CORS_ALLOWED_ORIGINS`, `MAIL_BASE_URL` into a notepad.

### 0.2 Point the backend at the new repo and redeploy
1. Render → service → **Settings** → **Build & Deploy** → **Connected Repo**.
2. Change repo to `sainani-1/klearandklarity`, branch `master`.
3. **Manual Deploy** → **Clear build cache and deploy** → wait for green.
   (Hibernate updates the schema automatically; your data is kept.)

### 0.3 Point Cloudflare Pages at the new repo + set the API URL
1. Cloudflare → Pages project → **Settings** → **Build & deployments**.
2. Switch the connected repo to `sainani-1/klearandklarity`, branch `master`.
   (If it can't be switched, disconnect Git and reconnect to the new repo.)
3. **Environment variables (Production):**
   - `VITE_API_URL` = `https://klear-and-klarity-api.onrender.com/api`
   - `NODE_VERSION` = `22.12.0`
4. **Build settings:** root `frontend`, cmd `npm run build`, output `dist`.
5. **Deployments** → **Clear cache and deploy**.

### 0.4 Confirm the connect (CORS + mail base)
1. Render **Environment** → `CORS_ALLOWED_ORIGINS` must include your Pages URL
   `https://<project>.pages.dev` (exact match).
2. `MAIL_BASE_URL` = the same Pages URL. Save (auto-redeploys).

### 0.5 Turn on email (if it wasn't already)
1. Google account → enable **2-Step Verification**.
2. https://myaccount.google.com/apppasswords → create one, copy the 16-char value.
3. Render env: `MAIL_USERNAME` (Gmail), `MAIL_PASSWORD` (app password),
   `MAIL_FROM_ADDRESS` (Gmail), `MAIL_FROM_NAME` = `Klear And Klarity`,
   `MAIL_VERIFICATION_REQUIRED` = blank. Save.

### 0.6 Verify + update apps
- Wake the API: open `/api/public/settings`, then open the Pages URL and register
  a test account (you should get a verification email).
- Repoint the native/desktop apps: set `frontend/.env.production` to the Render
  URL and rebuild (`REBUILD.md`).

Then continue with Parts 5 and 6 below for detail.

---

## Part 1 — Set up a PostgreSQL database

1. Provision a PostgreSQL database with your chosen provider. Prefer a region
   close to the Render service (`singapore` is configured in `render.yaml`).
2. Copy the database **host**, **port**, **database name**, **username**, and
   **password**. Configure the provider's network access so the Render service
   can connect.
3. Set `DB_URL` to a JDBC URL in this form (include `?sslmode=require` if your
   provider requires TLS):

   ```
   jdbc:postgresql://<host>:<port>/<database>
   ```

4. Keep `DB_URL`, `DB_USERNAME`, and `DB_PASSWORD` handy for Part 2. Hibernate
   creates/updates the schema on first boot.

---

## Part 2 — Deploy the backend on Render

`render.yaml` is already in the repo. Two ways:

### Option A — Blueprint (recommended)
1. Sign in at https://render.com (GitHub login is easiest).
2. **New → Blueprint** → choose repo `sainani-1/klearandklarity` → **Connect**.
3. Render reads `render.yaml` and shows the service `klear-and-klarity-api`.
4. It will ask for the `sync: false` variables. Fill them (see table below).
   Leave the others at their defaults; `JWT_SECRET` is generated for you.
5. **Apply** — Render builds and deploys.

### Option B — Manual Web Service
**New → Web Service** → repo → set:
- **Runtime:** Docker
- **Dockerfile path:** `backend/Dockerfile`
- **Docker context:** `backend`
- **Health check path:** `/api/public/settings`
- Add the same environment variables below.

### Environment variables

| Key | Value | Required? |
| --- | --- | --- |
| `DB_URL` | the JDBC URL from Part 1 | **Yes** |
| `DB_USERNAME` | PostgreSQL username | **Yes** |
| `DB_PASSWORD` | PostgreSQL password | **Yes** |
| `JWT_SECRET` | any long random string (blueprint auto-generates) | Yes |
| `JWT_EXPIRATION_MINUTES` | `720` | default |
| `CORS_ALLOWED_ORIGINS` | `https://<your-pages-project>.pages.dev` | **Yes** (set after Part 3) |
| `MAIL_BASE_URL` | `https://<your-pages-project>.pages.dev` | **Yes** |
| `MAIL_FROM_NAME` | `Klear And Klarity` | default |
| `MAIL_FROM_ADDRESS` | your sending address | optional |
| `MAIL_USERNAME` | Gmail address | optional |
| `MAIL_PASSWORD` | Gmail **App Password** (16 chars) | optional |
| `MAIL_VERIFICATION_REQUIRED` | leave **blank** | default |

**Mail is optional.** If `MAIL_USERNAME`/`MAIL_PASSWORD` are blank, email
verification is simply turned off (per `application.yml`). You can add real mail
later without touching anything else. If you do want it, create a Gmail App
Password at https://myaccount.google.com/apppasswords.

### After the first deploy
- Your API URL is `https://klear-and-klarity-api.onrender.com` (Render shows the
  exact name). Health check:
  `https://klear-and-klarity-api.onrender.com/api/public/settings`
- **Free tier sleeps** after ~15 min idle; the first request takes ~50s to wake.
  Open the health URL once before testing the site.
- Logs, redeploys: Render dashboard → your service → **Manual Deploy / Logs**.

---

## Part 3 — Deploy the frontend on Cloudflare Pages (Git-connected)

1. Sign in at https://dash.cloudflare.com → **Workers & Pages** → **Create** →
   **Pages** → **Connect to Git**.
2. Authorize GitHub and pick `sainani-1/klearandklarity`, branch `master`.
3. **Build settings:**
   - **Framework preset:** `Vite` (or None)
   - **Root directory:** `frontend`   ← important, the app is in a subfolder
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
4. **Environment variables** (Production):
   - `VITE_API_URL` = `https://klear-and-klarity-api.onrender.com/api`
   - `NODE_VERSION` = `22.12.0`
5. **Save and Deploy.** First build takes a few minutes.
6. Note your URL: `https://<your-pages-project>.pages.dev`.
   Every future `git push` to `master` rebuilds automatically.

`frontend/public/_redirects` already sends unknown paths to `index.html`, so
React Router deep links (`/career-tree`, `/admin/...`) work on refresh.

> `VITE_API_URL` set here **overrides** `frontend/.env.production` during the
> Cloudflare build, so you don't have to edit any file for the website.

---

## Part 4 — Connect the two (the important bit)

1. Copy the Cloudflare Pages URL from Part 3.
2. In **Render → your service → Environment**, set:
   - `CORS_ALLOWED_ORIGINS` = `https://<your-pages-project>.pages.dev`
     (comma-separate to add more, e.g. a custom domain:
     `https://app.klearandklarity.com,https://<project>.pages.dev`)
   - `MAIL_BASE_URL` = `https://<your-pages-project>.pages.dev`
3. **Save** → Render redeploys the backend.
4. If you change `VITE_API_URL` later, hit **Retry deployment / Redeploy** in
   Cloudflare Pages so the new value is baked into the build.

---

## Part 5 — Verify

1. Wake the backend: open
   `https://klear-and-klarity-api.onrender.com/api/public/settings` (wait ~50s).
2. Open `https://<your-pages-project>.pages.dev` and:
   - load the home page and the career tree,
   - register a test account and log in.
3. Troubleshooting:
   - **Browser console "blocked by CORS policy"** → `CORS_ALLOWED_ORIGINS` in
     Render doesn't exactly match the Pages URL. Fix and redeploy backend.
   - **"Cannot reach the server"** → `VITE_API_URL` is wrong; fix in Cloudflare
     and redeploy the Pages build.
   - **Backend 500 on start** → check Render logs; usually the DB URL/user/pass
     or PostgreSQL network access settings.

---

## Part 6 — After the API is live: repoint the native & desktop apps

The Android / iOS / Windows / macOS apps currently point at the old placeholder.
Once the Render URL works:

1. Edit `frontend/.env.production`:
   ```
   VITE_API_URL=https://klear-and-klarity-api.onrender.com/api
   ```
2. Rebuild them (see `REBUILD.md`):
   ```powershell
   cd frontend
   npm run build
   npx cap sync
   cd android ; $env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk" ; .\gradlew.bat bundleRelease assembleRelease
   cd ..\..\desktop ; npx electron-builder --win
   ```
3. For iOS/macOS/Linux, re-run the GitHub Actions workflows with the same URL.

---

## Quick reference

| Thing | Value |
| --- | --- |
| Repo | `github.com/sainani-1/klearandklarity` (branch `master`) |
| Frontend build | root `frontend`, cmd `npm run build`, output `dist` |
| Backend runtime | Docker (`backend/Dockerfile`, context `backend`) |
| Backend health | `GET /api/public/settings` |
| Connect keys | FE `VITE_API_URL` ↔ BE `CORS_ALLOWED_ORIGINS` |

See `BUILD.md` for app-store uploads and `REBUILD.md` for what to rebuild when
things change.
