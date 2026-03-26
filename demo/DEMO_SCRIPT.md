# YouTube Shorts Automation Panel — Demo Script

## Overview

The YouTube Shorts Automation Panel is a professional-grade web application that lets creators fully automate their YouTube Shorts channel. Sign in with Google, connect your YouTube account via OAuth, drop videos into a vault, and let the AI engine handle everything else — GPT-powered titles, descriptions, scheduled uploads, and real-time performance analytics. The platform runs continuously, processing and publishing Shorts to your channel on autopilot so you can focus on creating content instead of managing uploads.

---

## Assets Reference

| Asset | Path |
|---|---|
| Branded Intro Clip (8s, 1080p 16:9) | `attached_assets/generated_videos/youtube_shorts_automation_panel_intro.mp4` |
| Landing / Sign-In Thumbnail | `attached_assets/generated_images/thumb_landing_signin.png` |
| Dashboard Thumbnail | `attached_assets/generated_images/thumb_dashboard.png` |
| Automation Queue Thumbnail | `attached_assets/generated_images/thumb_automation_queue.png` |
| Analytics Thumbnail | `attached_assets/generated_images/thumb_analytics.png` |
| Branding & Settings Thumbnail | `attached_assets/generated_images/thumb_branding_settings.png` |

---

## Section 1 — Intro (Branded Video Clip)

**Use:** Play `youtube_shorts_automation_panel_intro.mp4` as the video's opening shot.

**Estimated time:** 0:00 – 0:10

**What to say (voiceover):**
> "This is the YouTube Shorts Automation Panel — a fully automated engine that uploads your Shorts to YouTube around the clock, generates AI-powered titles and descriptions, and tracks your performance in real time. Let me show you exactly how it works."

---

## Section 2 — Landing Page / Sign-In

**Thumbnail:** `thumb_landing_signin.png`
**Estimated time:** 0:10 – 0:40 (~30 seconds)

**What to show on screen:**
- Navigate to the app's home URL.
- Show the full landing page: the YouTube icon in the nav bar, the headline "YouTube Shorts Automation", and the subheading about AI captions and analytics.
- Scroll down slowly to reveal the three feature cards: Auto Ingestion, AI Captions, Analytics.
- Continue scrolling to show the creator testimonials section.
- Click the **"Get Started"** button to trigger the Google sign-in flow.

**What to say:**
> "When you first land on the app, you're greeted with a clean overview of everything it offers. Auto ingestion, AI-powered captions, and analytics — all baked in. Hit 'Get Started' and it takes you straight to Google sign-in. One click and you're in."

**What to highlight:**
- The tagline "Professional-grade automation for viral content growth"
- The "30-min free trial / Google sign-in / YouTube connected" trust badges below the CTA

---

## Section 3 — Dashboard (Overview)

**Thumbnail:** `thumb_dashboard.png`
**Estimated time:** 0:40 – 1:10 (~30 seconds)

**What to show on screen:**
- After signing in, show the main Dashboard screen.
- Point to the three stat cards at the top: Total Views, Total Likes, Comments.
- Hover over or zoom into each card's number.
- Scroll down to show the "Views per Video" bar chart — hover over a bar to show the tooltip.
- Scroll further to show the Video List table with titles, view counts, and YouTube external links.
- Click one of the external link icons to demonstrate it opens the YouTube Short.

**What to say:**
> "Once you're signed in, the Dashboard gives you a real-time snapshot of your channel's performance. Total views, likes, comments — all synced from YouTube. The bar chart breaks down views per video, and the table below lists every Short you've uploaded, with a direct link to YouTube."

**What to highlight:**
- The live view counts updating from the YouTube API
- The external link buttons in the video table

---

## Section 4 — Automation Queue

**Thumbnail:** `thumb_automation_queue.png`
**Estimated time:** 1:10 – 2:00 (~50 seconds)

**What to show on screen:**
- Navigate to the Automation Queue page (via sidebar).
- Show the four stat cards: Pending Queue, Uploaded, Failed, Total Views.
- Click **"Add Videos"** to reveal the video upload drop zone — drag a sample `.mp4` file into it.
- Show the file appear in the Pending Queue table below with a "pending" badge.
- Point to the Engine Status bar (show it as "STOPPED" first).
- Click **"Start Engine"** — show the status indicator change to a pulsing green dot and "RUNNING".
- Optionally show the live logs appearing in the log box below the status bar.
- Point out the search bar and "Sync" button in the header.

**What to say:**
> "The Automation Queue is where the magic happens. You can add videos by dragging them into the drop zone — they instantly appear in the pending queue. When you're ready, hit 'Start Engine' and watch it go. That green pulsing dot means it's actively processing and uploading videos right now. The sync button pulls in the latest data from your CSV if you're using the file-based workflow."

**What to highlight:**
- The Start/Stop Engine button (green vs red destructive)
- The pulsing green engine status indicator
- The live log output showing what the engine is doing

---

## Section 5 — Analytics

**Thumbnail:** `thumb_analytics.png`
**Estimated time:** 2:00 – 2:50 (~50 seconds)

**What to show on screen:**
- Navigate to the Analytics page.
- Show the three top metric cards: Total Views (blue), Videos Uploaded (green), Avg Views/Video (yellow).
- If the "Views Over Time" line chart is visible, point to the upward trend line.
- Scroll to the "Recent Uploads" section — show the list of videos with view counts and upload dates.
- Click **"Export CSV"** to demonstrate downloading performance data.
- Scroll to the **"Viral Algorithm Levers"** section — wait for the animated progress bars to fill.
- Point to the three levers: First 1.5 Seconds (35%), Loop/Rewatch Rate (28%), Comment Bait (20%).
- Click **"Get AI Tips"** to trigger the AI content improvement suggestions — wait for results.
- Show one or two tips generated by GPT.

**What to say:**
> "The Analytics page tracks everything. Views, total videos, average views per video — all live from YouTube. You can export all your data to CSV in one click. Scroll down and you'll see the Viral Algorithm Levers — a breakdown of what actually drives views on Shorts in 2026. Then hit 'Get AI Tips' and GPT analyzes your data and gives you personalized suggestions to grow faster."

**What to highlight:**
- The animated progress bars on the Algorithm Levers
- The AI-generated tips (show the numbered tip cards appearing)
- The CSV export button

---

## Section 6 — Branding & Settings

**Thumbnail:** `thumb_branding_settings.png`
**Estimated time:** 2:50 – 3:40 (~50 seconds)

### Branding

**What to show on screen:**
- Navigate to the Channel Branding page.
- Fill in or show existing values:
  - Channel Name: e.g. "NBA Josh"
  - Niche: e.g. "Basketball, Sports Highlights"
  - Content Tone: select "Energetic / Hype"
  - Target Audience: select "Gen Z + Millennials (18-35)"
  - Brand Keywords: e.g. "NBA, basketball, highlights, dunks"
  - Sample Titles: paste 2-3 example titles
- Click **"Save Branding Settings"** and show the success toast.

**What to say:**
> "On the Branding page, you tell the AI who you are. Your channel name, niche, tone, audience, and sample titles — the AI uses all of this to write titles and descriptions that sound exactly like you. The more you give it, the better it matches your style."

### Scheduler Settings

**What to show on screen:**
- Navigate to Settings.
- Show the Posting Schedule card: Posts Per Day (set to 6), Start Time (set to 12), Interval (20 minutes).
- Toggle the **Enable Scheduler** switch on.
- Show the Cooldown Settings card: Cooldown Period set to 30 days.
- Click **"Save Settings"** — show the success toast.
- Scroll to the Video Vault section — show files listed (or show the upload instructions).
- Click **"Run Scheduler Now"** to demonstrate queueing videos.
- Scroll to the AI Caption Preview — type a filename, click **"Generate"**, show the AI title and description result.

**What to say:**
> "In Settings, you control the posting schedule. Six Shorts a day, starting at noon, every 20 minutes — fully automated. Enable the scheduler, set your cooldown so videos don't repeat too soon, and hit 'Run Scheduler Now' to immediately queue everything from your vault. And down here in AI Caption Preview, you can test exactly what title and description GPT will generate for any video before it goes live."

**What to highlight:**
- The scheduler toggle and how it interacts with the automation engine
- The 30-day cooldown feature (prevents duplicate uploads)
- The AI Caption Preview live demo

---

## Section 7 — Google Cloud OAuth Verification

**Estimated time:** 3:40 – 4:30 (~50 seconds)

**What to show on screen:**
1. Navigate to the **YouTube Connect** page (via sidebar).
2. Show the Setup Progress stepper — four steps: Create Google Cloud Project → Enable YouTube Data API → Generate OAuth Credentials → Save Your Credentials.
3. Show the **Connection Status** card:
   - Point to "OAuth Token" row → show "Valid" in green OR "Not Connected" in yellow.
   - Point to "Google Credentials" row → show "Configured" in green.
4. If not yet connected, click **"Connect YouTube"** — this triggers the Google OAuth consent screen.
5. **Show the Google OAuth consent screen (in a new browser tab):**
   - The app name should appear: "YouTube Shorts Automation for Creators"
   - Scopes requested should include: YouTube Data API v3 (upload and manage videos)
   - The "This app isn't verified" warning screen will appear for apps not yet through Google's review — explain this is expected during development.
   - Click **"Continue"** (or "Advanced" → "Go to [app name]") to proceed.
   - Log in with the Google account associated with the YouTube channel.
   - Grant the requested permissions.
6. Copy the authorization code from Google and paste it into the **"Paste Authorization Code"** input field in the app.
7. Click **"Submit Code"** — show the success toast and the status updating to "Connected".
8. Show the final "Ready to Upload" confirmation card with three green checkmarks:
   - OAuth tokens are valid and stored securely
   - YouTube Data API v3 access enabled
   - Automatic token refresh configured

**What to say:**
> "To connect your YouTube channel, you'll go through a standard Google Cloud OAuth flow. Navigate to YouTube Connect, and you'll see the four-step setup process. Once your Google credentials are saved, click 'Connect YouTube' and Google will open a consent screen. You may see a message that the app isn't verified — this is completely normal for apps still in development or awaiting Google's review process. Click 'Continue' to proceed. Once you grant access, paste the authorization code back into the app, hit Submit, and you're fully connected. The app stores your OAuth tokens securely and automatically refreshes them, so you won't need to reconnect unless you explicitly disconnect."

**Data usage to disclose on screen:**
- The app requests access to YouTube Data API v3 scopes for: uploading videos, reading channel data, and retrieving video analytics.
- Credentials (Client ID and Client Secret) are stored as encrypted environment secrets — never exposed in the UI.
- OAuth tokens are stored server-side and used exclusively for automated video uploads to the authenticated channel.

---

## Section 8 — Closing / Call to Action

**Estimated time:** 4:30 – 5:00 (~30 seconds)

**What to show on screen:**
- Navigate back to the Landing page or Dashboard.
- Show the app running with live data (if available).
- Optionally show a recent video in the queue with a "uploaded" badge and a YouTube link.

**What to say:**
> "And that's the full YouTube Shorts Automation Panel. Drop your videos in, configure your branding and schedule, start the engine, and your channel runs itself. If you want to get started, the link is in the description. It takes about five minutes to set up and you'll be posting Shorts automatically within the hour."

---

## Full Runtime Summary

| Section | Screen | Estimated Time |
|---|---|---|
| 1 | Branded Intro Clip | 0:00 – 0:10 |
| 2 | Landing / Sign-In | 0:10 – 0:40 |
| 3 | Dashboard | 0:40 – 1:10 |
| 4 | Automation Queue | 1:10 – 2:00 |
| 5 | Analytics | 2:00 – 2:50 |
| 6 | Branding & Settings | 2:50 – 3:40 |
| 7 | Google Cloud OAuth Verification | 3:40 – 4:30 |
| 8 | Closing / CTA | 4:30 – 5:00 |
| **Total** | | **~5 minutes** |

---

## Production Tips

- Record at 1080p or higher. The app renders crisply on dark backgrounds — minimal post-processing needed.
- Use a clean browser window with no extra tabs visible.
- If recording the OAuth flow, use a test Google account that is already added as a "Test User" in your Google Cloud project to avoid the "unverified app" block.
- Trim the branded intro clip into your screen recording at the edit stage.
- Use the thumbnail images as chapter card overlays in YouTube Studio after upload.
