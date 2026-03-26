# Migration Guide

This document covers two things:
1. **Deploying to Railway** — including pointing `youtubeshorts.autos` from Netlify to Railway.
2. **Local development with VS Code** — coding from your own machine with any AI assistant and auto-deploy to Railway on every push.

---

## Important note about authentication

This app uses **Replit OpenID Connect (OIDC)** for user login. The login flow, token refresh, and logout all call `https://replit.com/oidc` using your `REPL_ID` as the OAuth client identifier. This means:

- **`REPL_ID` is required everywhere the app runs**, including Railway and local development.
- Without it, `setupAuth()` will fail to initialize the OIDC client at startup and the `/api/login` route will be broken.
- Your `REPL_ID` is your Replit workspace/app identifier — it does not change when you move hosts. Users still log in through Replit's identity provider; the app just runs on Railway instead of Replit.

To find your `REPL_ID`: open the Replit project, go to **Tools → Secrets** or check the `.replit` file — it is the UUID shown as `REPL_ID` in the environment, or visible in the URL of your Replit project dashboard.

---

## Part A — Deploy to Railway

### Prerequisites
- A [Railway](https://railway.app) account (free tier works to start).
- Your GitHub repo pushed and up to date.
- The database export file created by `scripts/export-db.sh` (see step 2).

---

### Step 1 — Export the Replit database

Run this from inside the Replit shell while the app is live:

```bash
bash scripts/export-db.sh
```

This creates a timestamped file like `db_export_20260326_120000.sql` in the project root. Download it to your computer — you will import it into Railway's database in step 4.

---

### Step 2 — Create a new Railway project

1. Go to [railway.app](https://railway.app) and click **New Project**.
2. Choose **Deploy from GitHub repo** and select your repository.
3. Railway will detect the `railway.toml` at the project root and automatically use:
   - Build command: `npm run build`
   - Start command: `node dist/index.cjs`

---

### Step 3 — Add a PostgreSQL database

1. Inside your Railway project, click **+ New** → **Database** → **Add PostgreSQL**.
2. Railway will provision a database and automatically inject a `DATABASE_URL` environment variable into your service. No extra setup needed.

---

### Step 4 — Import your data

Once the Railway PostgreSQL service is running:

1. Find the **connection string** from the Railway PostgreSQL service dashboard (click the service → **Connect** tab).
2. From your local machine, run:

```bash
psql YOUR_RAILWAY_DATABASE_URL < db_export_20260326_120000.sql
```

This loads all your existing data into Railway's database.

---

### Step 5 — Set environment variables

In Railway, open your web service → **Variables** tab and add every variable from `.env.example`. The critical ones are:

| Variable | Required | Where to get it |
|---|---|---|
| `DATABASE_URL` | Yes | Auto-injected by Railway PostgreSQL — no action needed |
| `PORT` | Yes | Auto-injected by Railway — no action needed |
| `NODE_ENV` | Yes | Set to `production` |
| `APP_URL` | Yes | Your Railway domain or `https://youtubeshorts.autos` |
| `APP_ORIGIN` | Yes | Same as `APP_URL` |
| `SESSION_SECRET` | Yes | Generate: `openssl rand -hex 32` |
| `REPL_ID` | **Yes** | Your Replit workspace UUID (see auth note above — auth fails without this) |
| `ISSUER_URL` | No | Defaults to `https://replit.com/oidc`; omit unless you change auth providers |
| `GOOGLE_CLIENT_ID` | Yes | Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Yes | Google Cloud Console |
| `GOOGLE_CREDENTIALS_JSON` | Yes | Your YouTube OAuth credentials JSON |
| `AI_INTEGRATIONS_OPENAI_API_KEY` | Yes | OpenAI dashboard |
| `AI_INTEGRATIONS_OPENAI_BASE_URL` | No | `https://api.openai.com/v1` |
| `STRIPE_SECRET_KEY` | Yes | Stripe dashboard |
| `STRIPE_WEBHOOK_SECRET` | Yes | Stripe dashboard → Webhooks |
| `ADMIN_EMAILS` | Yes | Comma-separated admin email list |
| `TELEGRAM_BOT_TOKEN` | No | Telegram bot token for automation upload/error alerts |
| `TELEGRAM_CHAT_ID` | No | Telegram chat ID to receive automation alerts |
| `OPENAI_API_KEY` | No | Legacy fallback for the Python automation script (prefers `AI_INTEGRATIONS_OPENAI_API_KEY`) |

---

### Step 6 — Update Google OAuth redirect URIs

In [Google Cloud Console](https://console.cloud.google.com/) → APIs & Services → Credentials → your OAuth client:

- Add `https://youtubeshorts.autos` to **Authorized JavaScript origins**.
- Add `https://youtubeshorts.autos/api/callback` to **Authorized redirect URIs**.

---

### Step 7 — Update Stripe webhook endpoint

In the [Stripe Dashboard](https://dashboard.stripe.com) → Developers → Webhooks:

- Add a new endpoint: `https://youtubeshorts.autos/api/stripe/webhook`
- Copy the new **Signing secret** and update `STRIPE_WEBHOOK_SECRET` in Railway.

---

### Step 8 — Point `youtubeshorts.autos` from Netlify to Railway

#### Get Railway's IP / domain

In your Railway project, open your web service → **Settings** → **Networking** → **Custom Domain**. Add `youtubeshorts.autos` and Railway will give you either:
- A **CNAME target** like `yourapp.up.railway.app`, or
- An **IP address** (A record).

#### Update DNS in your domain registrar

> These steps assume your DNS is managed by Netlify DNS (common when a domain is set up through Netlify). If your registrar manages DNS directly, log in there instead.

1. Log in to [Netlify](https://app.netlify.com) → **Domains** → `youtubeshorts.autos` → **DNS settings**.
2. Find the existing `A` or `CNAME` record pointing to Netlify.
3. Replace it:
   - If Railway gave you a **CNAME**: change the record type to `CNAME` and set the value to `yourapp.up.railway.app`.
   - If Railway gave you an **IP**: set the `A` record value to that IP.
4. Save and wait for DNS propagation (usually 5–30 minutes, up to 48 hours).
5. Back in Railway → Custom Domain, click **Verify** once DNS has propagated.
6. Railway will automatically provision a TLS certificate via Let's Encrypt.

---

### Step 9 — Verify the deploy

1. Open `https://youtubeshorts.autos` — the app should load.
2. Click **Login** and confirm the Replit OIDC login flow works end-to-end.
3. Confirm your data is present after logging in.
4. Test a Stripe webhook using the Stripe CLI: `stripe listen --forward-to https://youtubeshorts.autos/api/stripe/webhook`.

---

## Part B — VS Code Local Development

Work on the app from your own computer using VS Code (or Cursor) with Railway as the production host. Every push to GitHub automatically redeploys.

---

### Step 1 — Install prerequisites

| Tool | Version | Download |
|---|---|---|
| Node.js | 20 (LTS) | [nodejs.org](https://nodejs.org) |
| Git | any recent | [git-scm.com](https://git-scm.com) |
| VS Code | latest | [code.visualstudio.com](https://code.visualstudio.com) |

---

### Step 2 — Clone the repo

```bash
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
npm install
```

---

### Step 3 — Set up local environment

Copy the example file and fill in real values:

```bash
cp .env.example .env
```

Edit `.env` with your actual credentials. Important points:

- **`REPL_ID`** must be set to your Replit workspace UUID — the same value used in production. Auth will fail at startup without it.
- **`SESSION_SECRET`** must be set to a long random string.
- For the database you have two options:

**Option A — Use the Railway database remotely** (easiest):
- Set `DATABASE_URL` to the Railway PostgreSQL connection string.
- Your local app talks to the live database — be careful with destructive operations.

**Option B — Run a local PostgreSQL database**:
- Install PostgreSQL locally (or use Docker: `docker run -e POSTGRES_PASSWORD=pass -p 5432:5432 postgres:16`).
- Set `DATABASE_URL=postgresql://postgres:pass@localhost:5432/youtube_automation`.
- Push the schema: `npm run db:push`.
- Import existing data if needed: `psql postgresql://... < db_export_*.sql`.

---

### Step 4 — Run the app locally

```bash
npm run dev
```

The app will be available at [http://localhost:5000](http://localhost:5000).

> **Note:** The Replit OIDC callback URL is dynamically set to `https://{req.hostname}/api/callback`. When running locally, the hostname will be `localhost`, so you must add `http://localhost:5000/api/callback` to your Replit app's authorized redirect URIs if you want login to work locally. Alternatively, test auth on your Railway deployment.

---

### Step 5 — Set up an AI coding assistant

#### Option A — Cursor (recommended)

Cursor is a VS Code fork with built-in AI powered by Claude and GPT-4.

1. Download Cursor from [cursor.sh](https://cursor.sh).
2. Open your project folder in Cursor — it replaces VS Code, so all your extensions work.
3. Press `Cmd/Ctrl + K` to generate code, or `Cmd/Ctrl + L` to open the AI chat panel.

#### Option B — GitHub Copilot inside VS Code

1. Install the **GitHub Copilot** extension from the VS Code marketplace.
2. Sign in with your GitHub account.
3. Copilot will autocomplete as you type and you can open the chat panel with `Cmd/Ctrl + Shift + P → "GitHub Copilot: Open Chat"`.

---

### Step 6 — Connect to Railway for automatic deploys

Railway redeploys automatically whenever you push to GitHub — no extra setup needed.

```bash
git add .
git commit -m "my change"
git push origin main
```

Railway picks up the push within seconds and runs `npm run build` → `node dist/index.cjs`.

#### Watch the deploy

In the Railway dashboard, open your service and click the **Deployments** tab to watch the build log in real time.

---

### Step 7 — Useful local commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start the dev server on port 5000 with hot reload |
| `npm run build` | Build the production bundle (same as Railway does) |
| `npm run db:push` | Apply schema changes to the database |
| `bash scripts/export-db.sh` | Export the database to a local `.sql` file |

---

### Tips

- Never commit `.env` — it is already in `.gitignore`.
- Keep `.env.example` updated whenever you add a new environment variable.
- If Railway shows a failed deploy, check the **Logs** tab in Railway for the exact error.
- To test Stripe webhooks locally, install the [Stripe CLI](https://stripe.com/docs/stripe-cli) and run `stripe listen --forward-to localhost:5000/api/stripe/webhook`.
- If you see an auth startup error like "REPL_ID is not set", make sure your `.env` file contains the correct `REPL_ID` value from your Replit project.
