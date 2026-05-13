# Onboarding Demo Video

## What the video shows

`onboarding-demo.webm` is a screen-captured walkthrough of the full user onboarding and signup flow for **YouTube Shorts Automation for Creators**. It was recorded at 1280×720 resolution and covers every screen a real user would see when connecting their YouTube channel.

### Flow captured

| # | Route / State | What is shown |
|---|---|---|
| 1 | `/` (unauthenticated) | **Landing page** — hero section, feature cards (Auto Ingestion, AI Captions, Analytics), creator testimonials, and the "Get Started" / "Sign In" buttons that initiate Google sign-in |
| 2 | `/` (authenticated, no subscription) | **Subscribe / plan selection** — welcome card, free 30-minute trial offer, monthly subscription pricing, and available payment options |
| 3 | Onboarding wizard (overlay) | **Google Cloud setup** — 5-step wizard: (1) Create Google Cloud Project, (2) Enable YouTube Data API v3, (3) Generate OAuth 2.0 Credentials, (4) Save Credentials Securely with AES-256 encryption, (5) Choose a plan |
| 4 | `/youtube` (authenticated, trial active) | **YouTube Connect** — OAuth token status, Google credentials status, "Connect YouTube" button interaction, and the authorization code input field that appears after initiating the Google OAuth redirect |

## Intended use

This video is submitted as part of the **Google OAuth app verification process** to demonstrate:

1. How the application requests Google/YouTube permissions (OAuth 2.0, YouTube Data API v3 scopes).
2. The exact screens a user sees before, during, and after account connection.
3. That the app collects only the permissions necessary to upload and manage YouTube Shorts on behalf of the authenticated user.
4. The authorization code entry flow: after Google redirects with an auth code, the user pastes it into the app to complete the connection.

Google's verification team can use this recording to confirm the complete user journey and validate that the OAuth scopes requested match the described use case.

## How to re-record

1. Make sure the application is running on port 5000 (`npm run dev`).
2. Run the recording script:

   ```bash
   node demo-videos/record-demo.js
   ```

3. The script uses Playwright with headless Chromium, API route mocking (to simulate auth/subscription state transitions), and video recording enabled.  
   Output is saved to `demo-videos/onboarding-demo.webm` (overwrites any previous file).

To record against a different URL (e.g. production):

```bash
APP_URL=https://your-deployed-app.replit.app node demo-videos/record-demo.js
```

## How the script works

The recording script (`record-demo.js`) uses Playwright's route interception to mock the API responses for:
- `GET /api/auth/user` — controls whether the landing page or authenticated app is shown
- `GET /api/subscription/status` — controls whether the subscribe page or the full app is shown
- `GET /api/youtube/status` — shows YouTube connection state on the `/youtube` route
- `POST /api/youtube/connect` — returns a mock `authUrl` to trigger the auth code input UI

This allows the full onboarding journey to be captured in a single continuous recording without requiring a real Google account.

## Technical details

- **Tool:** Playwright (headless Chromium)
- **Resolution:** 1280×720
- **Format:** WebM (VP8/VP9)
- **Audio:** None (muted; no narration)
- **Post-processing:** None — raw Playwright output
