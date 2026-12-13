# YouTube Shorts Automation — Setup and Operations

## What the pipeline does

1. Accepts MP4, MOV, AVI, and MKV files into `Raw_Videos/` or the Video Vault.
2. Waits for file copies to finish, then creates a centered 9:16 vertical version at 1080×1920.
3. Trims videos to a maximum of three minutes, preserving audio.
4. Generates a title and description from channel branding (OpenAI is optional; fallback metadata is used without a key).
5. Uploads to YouTube using the connected OAuth account.
6. Records confirmed YouTube IDs and engagement metrics in the CSV history and dashboard database.
7. When the scheduler is enabled, queues one clip at a time, applies the configured start hour, interval, daily cap, and cooldown, and marks a clip posted only after YouTube returns a video ID.

## Required deployment configuration

Set these as private deployment secrets/environment variables. Do not commit credentials.

- `DATABASE_URL`: PostgreSQL connection string.
- `SESSION_SECRET`: long random session secret.
- `GOOGLE_CREDENTIALS_JSON`: complete Google OAuth client JSON from Google Cloud Console.
- `YOUTUBE_TOKEN_FILE`: optional path for the OAuth token file. Default is `automation/token.json`; keep this path on persistent private storage.
- `SCHEDULER_TIMEZONE`: defaults to `Africa/Lagos`.

Optional:
- `OPENAI_API_KEY` or `AI_INTEGRATIONS_OPENAI_API_KEY` for AI-generated titles/descriptions.
- `AI_INTEGRATIONS_OPENAI_BASE_URL` if using an OpenAI-compatible endpoint.
- `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID` for upload notifications.

## Install and build

Use Node.js 20+, Python 3.11+, and FFmpeg (the Replit Nix configuration already includes FFmpeg).

```bash
npm ci
python -m pip install .
npm run check
npm run build
```

The database schema is managed with Drizzle. If provisioning a new database, run:

```bash
npm run db:push
```

## Connect YouTube

1. Enable YouTube Data API v3 in Google Cloud Console.
2. Create an OAuth 2.0 client and store its JSON in `GOOGLE_CREDENTIALS_JSON`.
3. Open the app's **YouTube Connect** page and complete the authorization-code flow.
4. The app writes the resulting token to `YOUTUBE_TOKEN_FILE` with owner-only file permissions.
5. Keep that token file on a persistent, private volume. If it is lost, reconnect the channel.

The app no longer stores OAuth client JSON or token files in Git. The OAuth token file is ignored by `.gitignore`.

## Run the automation

- Upload individual clips to the queue or place them in `Raw_Videos/`.
- Add scheduled clips to `Video_Vault/`.
- Connect YouTube before enabling automatic posting.
- In **Scheduler Settings**, choose the daily start hour (Nigeria time by default), posts per day, interval, and cooldown, then enable the scheduler.
- Enabling the scheduler starts the scheduler and upload worker. On app startup, they resume if scheduling remains enabled and the YouTube token file is present.
- **Run Scheduler Now** queues one eligible clip immediately, subject to the scheduler's enabled state and cooldown rules.

The worker stores source clips in `Raw_Videos/`, processed vertical clips in `AI_Processed/Clips/`, and upload history in `AI_Processed/Metadata_CSV/shorts_data.csv`.

## Hosting requirements

The web server must be allowed to run long-lived Python child processes, and the token file plus video folders must be on persistent storage. Scale-to-zero/autoscale deployments may stop background workers or discard local files when idle or when an instance is replaced. For reliable scheduled posting, use an always-on deployment with persistent disk, or run the two Python workers as dedicated always-on worker processes:

```bash
python -u automation/youtube_automation.py
python -u automation/scheduler.py daemon
```

The app's scheduler status endpoint is `GET /api/scheduler/status`; worker status and recent logs are available at `GET /api/automation/status`.

## Security

- Never commit `automation/token.json`, `automation/google_credentials.json`, or OAuth client secrets.
- Keep `GOOGLE_CREDENTIALS_JSON` and `YOUTUBE_TOKEN_FILE` private.
- If OAuth material was ever committed, deleting it from the current branch is not enough: revoke the exposed refresh token, rotate the Google OAuth client secret, and purge the credential blobs from Git history before making the repository public or sharing it.
