# YouTube Shorts Automation for Creators

## Overview
"YouTube Shorts Automation for Creators" is a SaaS platform designed to help content creators convert their videos into viral YouTube Shorts. The platform automates the process of video trimming, AI-powered title and description generation, and direct uploading to YouTube. It aims to simplify content repurposing, increase creator reach, and monetize their audience effectively. Key features include geo-location based pricing, diverse payment options (crypto, local bank transfers), a free trial, an AI assistant, channel branding customization, and a comprehensive analytics dashboard with "Algorithm Levers" to optimize short-form content performance. The project focuses on empowering creators with tools to maximize their impact on short-form video platforms.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React with TypeScript, utilizing Vite for building.
- **Routing**: Lightweight client-side routing with Wouter.
- **State Management**: TanStack React Query for server state and data fetching.
- **UI Components**: shadcn/ui library built on Radix UI primitives.
- **Styling**: Tailwind CSS with a custom theme and CSS variables.
- **Animation**: CSS-only animations and utility classes for page transitions and element effects (e.g., `page-enter`, `float-up`, `shimmer`).
- **Video Upload**: Features `VideoDropZone` for drag-and-drop, multi-file selection, and iOS photo library integration.

### Backend
- **Runtime**: Node.js with Express.
- **Language**: TypeScript with ESM modules.
- **API Structure**: RESTful endpoints defined with Zod validation schemas.
- **Process Management**: Spawns Python child processes for automation tasks.
- **Authentication**: Replit Auth (OpenID Connect-based) with PostgreSQL-backed sessions.
- **API Call Handling**: Smart retry logic (2x on 5xx/network errors, exponential backoff), 30-second request timeouts, and standardized error message parsing.

### Error Handling
- **ErrorBoundary**: class component in `client/src/App.tsx` wraps the entire app tree. Any React crash shows a friendly "Something went wrong" screen with a Go Home button. Logs full stack trace to console.
- **404 page**: `client/src/pages/not-found.tsx` — now has descriptive copy and a "Go to Home" button.

### Notifications (Telegram)
- `server/notify.ts` — `sendTelegramAlert(message)` helper. Requires `TELEGRAM_BOT_TOKEN` + `TELEGRAM_CHAT_ID` env vars. Silently logs if not configured.
- **Crypto payment submitted** → Telegram alert with user email + TX hash + "Activate at /admin"
- **Bank transfer submitted** → Telegram alert with user email + sender name + "Activate at /admin"
- **Contact form** → Telegram alert with sender, subject, full message. No longer silently discarded.

### Admin Dashboard Additions
- **Payment Webhook URLs card** in Users tab: shows exact Flutterwave and Paystack webhook endpoints to register on their dashboards. Derived from `homepageUrl`. Each URL has a copy button.
  - Flutterwave: `{APP_URL}/api/payment/flutterwave/webhook` → Settings → Webhooks
  - Paystack: `{APP_URL}/api/payment/paystack/webhook` → Settings → API Keys & Webhooks
- **Referral System**: Endpoints for generating referral codes, tracking referrals, and conversion tracking.
- **Geo-Pricing**: Server-side IP-based geo-detection to offer localized pricing.

### Automation Engine (Python)
- **Language**: Python 3.
- **Video Processing**: MoviePy for video editing and trimming (60-second shorts).
- **AI Integration**: OpenAI API for generating viral titles and descriptions based on channel branding.
- **YouTube Upload**: Google API Python client for automated uploads with OAuth 2.0.
- **File Monitoring**: Watchdog library for detecting video uploads to designated folders.
- **Data Storage**: Pandas for managing metadata in CSV format.

### Data Flow
1. Videos are uploaded via the web UI or placed in the `Raw_Videos/` folder.
2. The Python automation script processes videos (trimming).
3. OpenAI generates titles and descriptions, incorporating channel branding.
4. Processed videos are uploaded to YouTube via the Google API.
5. Metadata is stored in `AI_Processed/Metadata_CSV/`.

### Public Access & Compliance
- Dedicated public pages for Privacy Policy, Terms of Service, and Contact.
- Comprehensive Google API Services Limited Use Disclosure and YouTube API compliance.

### Database Schema
- **Users**: Stores user data, authentication details, `storiesAddon` status, and `referralCode`.
- **Sessions**: Manages authentication sessions.
- **Shorts**: Tracks uploaded shorts metadata (filename, YouTube ID, views).
- **Platform_connections**: Stores OAuth tokens for various social media platforms.
- **Referrals**: Tracks referrer/referred relationships and conversion status.
- **Conversations & Messages**: Tables for AI chatbot functionality.
- **Channel_branding**: Stores user-configured channel branding settings.

## External Dependencies

### APIs and Services
- **OpenAI API**: For AI-driven content generation (titles, descriptions, hooks).
- **Google YouTube Data API v3**: For YouTube video uploads and management.
- **Flutterwave**: Payment gateway.
- **Paystack**: Payment gateway, specifically for Nigerian users.

### Database
- **PostgreSQL**: Used as the primary database, integrated with Drizzle ORM.

### Key Python Packages
- `openai`: OpenAI API client.
- `moviepy`: Video editing capabilities.
- `google-api-python-client`, `google-auth-oauthlib`: Google API and OAuth integration.
- `watchdog`: Filesystem event monitoring.
- `pandas`: Data manipulation and CSV handling.
- `ffmpeg`: Video encoding (system-level dependency).

### Key Node.js Packages
- `@tanstack/react-query`: Data fetching and state management.
- `drizzle-orm`: ORM for database interaction.
- `express`: Web application framework.
- `zod`: Schema validation.