# Aurora YouTube Shorts Worker

This is the persistent media/publishing service used by Aurora and the future Android client. It runs outside the Cloudflare Worker request runtime because FFmpeg and long-running uploads need a persistent compute process and disk.

## Features
- Supabase JWT validation and a private Aurora-to-worker service credential.
- Per-user Google OAuth; refresh tokens are encrypted at rest with AES-256-GCM.
- Tenant-scoped upload jobs and job history in SQLite (WAL mode) on a persistent volume.
- Resumable YouTube uploads, 9:16 FFmpeg processing, three-minute maximum duration.
- Preview/approval gate: new uploads are `awaiting_approval`; nothing is published until the owner approves the job and chooses privacy.
- Private is the default visibility. Public/unlisted publishing requires explicit approval.
- Worker marks interrupted publishing jobs as failed for manual channel verification rather than automatically requeueing a potentially accepted upload. Only a confirmed YouTube video ID marks a job published. Successful output files are deleted after upload to preserve disk space.

## Run locally
1. Copy `.env.example` to `.env` and fill the required values.
2. Generate an encryption key with `python -c "import secrets,base64; print(base64.urlsafe_b64encode(secrets.token_bytes(32)).decode().rstrip('='))"`.
3. Generate a separate service secret with `python -c "import secrets; print(secrets.token_urlsafe(48))"`.
4. Create a Google OAuth web client. Add the exact callback URL from `GOOGLE_REDIRECT_URI` to its authorized redirect URIs. Enable YouTube Data API v3. Add the required YouTube scopes and configure the consent screen for your intended users.
5. Run `docker compose up --build -d`; check `GET /health`.
6. Persist the `/data` volume and back it up. Do not deploy with ephemeral storage.

## API
All `/v1/*` endpoints require a signed-in Aurora Supabase access token. Requests proxied by Aurora also require `x-aurora-service-token`. Direct browser uploads use the same signed-in JWT without the private service secret; CORS and the worker's origin allowlist restrict browser origins. Native Android requests are authenticated by the JWT and do not receive the service secret.

Large video files upload directly to the worker host, not through Aurora's Cloudflare request handler, avoiding its request-body limits. Aurora exposes the authenticated worker origin at `GET /api/shorts/upload-target`.

- `GET /v1/status`
- `POST /v1/oauth/start` → returns Google authorization URL
- `GET /oauth/callback` → Google OAuth callback
- `POST /v1/uploads` multipart fields: `file`, `title`, `description`
- `GET /v1/jobs`
- `POST /v1/jobs/{id}/approve` JSON: `{"privacy":"private|unlisted|public","scheduled_for":"ISO-8601 optional"}`
- `POST /v1/jobs/{id}/retry`
- `DELETE /v1/jobs/{id}`
- `POST /v1/youtube/disconnect`
- `GET /v1/analytics`

The worker API does not expose OAuth tokens or credentials. The service secret and Google client JSON stay in the worker's private environment. Never add either to the Aurora browser bundle or Git.

## Deployment boundary
The repository contains a Dockerized worker, not a deployed service. Choose a persistent container host with durable disk, configure the secrets, and set the callback URL. This setup intentionally does not provision paid infrastructure or claim a live YouTube connection.
