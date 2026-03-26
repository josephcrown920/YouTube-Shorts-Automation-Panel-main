# YouTube Shorts Automation for Creators

## Overview

This is a SaaS automation platform branded as "YouTube Shorts Automation for Creators" (by NBA Josh) for converting videos into viral YouTube Shorts. The application monitors a folder for video uploads, processes them using MoviePy (trimming to 60 seconds for shorts format), generates AI-powered titles and descriptions using OpenAI (trained to match channel branding), and automatically uploads to YouTube using Google APIs. Features include geolocation-based pricing ($2-5/month depending on region), payment via crypto USDC/USDT + Nigerian bank transfer, 30-minute free trial for new users with countdown timer, AI assistant chatbot, Channel Branding settings, Contact Us page, Privacy Policy, admin dashboard, and Replit Auth.

### Channel Branding
- Users can configure channel name, niche, tone, target audience, keywords, and sample titles
- AI prompts (both server-side preview and Python automation) incorporate branding context
- Upload privacy defaults to "private" (configurable to unlisted/public in branding settings)
- Branding data stored in `channel_branding` table (singleton row)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **Build Tool**: Vite with custom configuration for Replit integration
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state and data fetching
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom theme configuration and CSS variables for theming

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript with ESM modules
- **API Structure**: RESTful endpoints defined in `shared/routes.ts` with Zod validation schemas
- **Process Management**: Child process spawning for Python automation script execution

### Automation Engine
- **Language**: Python 3
- **Video Processing**: MoviePy for video editing and trimming
- **AI Integration**: OpenAI API for generating titles and descriptions
- **YouTube Upload**: Google API Python client with OAuth 2.0 authentication
- **File Monitoring**: Watchdog library for filesystem event detection
- **Data Storage**: Pandas with CSV for metadata tracking

### Video Upload Shortcuts
- **Drag & Drop**: Reusable `VideoDropZone` component (`client/src/components/video-drop-zone.tsx`) with drag-and-drop, multi-file selection, and per-file progress bars via XHR
- **iOS Photo Library**: Dedicated "Photo Library" button with `accept="video/mp4,video/quicktime,video/x-m4v,video/*"` triggers iOS photo picker directly
- **Quick Upload on Home**: Home page has "Upload to Queue" and "Upload to Vault" shortcut buttons with inline drop zone
- **Automation Page Upload**: "Add Videos" button on the automation page opens drop zone for direct queue upload
- **Vault Bulk Actions**: "Send All to Queue" button, multi-select checkboxes, "Send Selected to Queue" — backed by `/api/vault/send-all-to-queue` endpoint
- **Destinations**: "queue" uploads to `Raw_Videos/` (for automation), "vault" uploads to `Video_Vault/` (for storage)

### Data Flow
1. Videos placed in `Raw_Videos/` folder trigger watchdog events (or uploaded via web UI drop zone)
2. Python automation script processes videos (trim to 60s)
3. OpenAI generates engaging titles and descriptions
4. Processed videos uploaded to YouTube via Google API
5. Metadata stored in CSV file under `AI_Processed/Metadata_CSV/`

### Public Pages (No Auth Required)
- `/privacy` — Full privacy policy with Google API Services Limited Use Disclosure
- `/terms` — Terms of Service covering YouTube API usage, payments, content responsibilities
- `/contact` — Contact form accessible to anyone (authenticated or not)
- These pages are routed via `PublicRoutes` in `App.tsx` and bypass the auth/subscription gate

### Google API Verification Readiness
- Privacy policy includes: Limited Use disclosure, YouTube API scopes listed, data handling details, token storage description, revocation instructions, data retention/deletion policy, children's privacy section
- Terms of Service links to YouTube Terms and Google Privacy Policy
- OAuth scopes requested: `youtube.upload`, `youtube.readonly`, `youtube.force-ssl`
- Contact page is publicly accessible for Google reviewers

### Authentication
- **Replit Auth**: OpenID Connect-based authentication supporting Google, GitHub, X, Apple, and email/password sign-in
- **Session Management**: PostgreSQL-backed sessions with express-session and connect-pg-simple
- **Auth Files**: `server/replit_integrations/auth/` contains auth setup, routes, and storage
- **Client Auth**: `client/src/hooks/use-auth.ts` provides React hook for auth state

### Stories Hub (Multi-Platform Add-on)
- **Price**: Flat $1.00 USD one-time payment regardless of region (not affected by geo-pricing)
- **Stripe checkout**: `/api/stories/create-checkout` charges exactly 100 cents USD
- **Platforms**: Instagram Stories, TikTok Stories, Snapchat Stories, Facebook Stories
- **Payment**: Stripe checkout, crypto (USDC/USDT) + Nigerian bank transfer (UBA)
- **Schema Fields**: `storiesAddon` (boolean) and `storiesAddonStatus` (varchar) on users table
- **Platform Connections**: Stored in `platform_connections` table, scoped by userId, tokens never exposed to frontend
- **Admin**: Can activate Stories add-on for users via admin dashboard
- **Owner emails get free access** to Stories add-on (same admin emails)

### Referral System
- **Referral codes**: Auto-generated hex codes stored as `referralCode` on users table
- **Referral table**: `referrals` table tracks referrerId, referredId, referralCode, converted status
- **Flow**: Landing page captures `?ref=` param into sessionStorage, tracked after login via `/api/referral/track`
- **UI**: Settings page shows referral link + stats. Landing page shows "Referred by a creator!" banner for ref visitors
- **Admin**: Admin dashboard shows referral program stats (total referrals, conversions, top referrers)
- **Conversion tracking**: Webhook marks referrals as converted when referred user completes subscription or stories checkout

### Geo-Pricing
- **Endpoint**: `/api/pricing` returns detected region and localized price
- **Subscribe page**: Shows "Pricing for your region: [Region]" label with geo-detected price
- **Detection**: Server-side IP-based geo detection via ip-api.com
- **Regions**: Africa ($2), Asia ($3), South America ($3), Europe ($5), North America ($5), Oceania ($5)

### Database Schema
- **Users Table** (auth): Managed by Replit Auth with id (varchar UUID), email, firstName, lastName, profileImageUrl, storiesAddon, storiesAddonStatus, referralCode (unique), timestamps
- **Sessions Table**: Stores authentication sessions (managed by connect-pg-simple)
- **Shorts Table**: Tracks uploaded shorts with filename, youtube_id, title, description, views, upload_time, processed status
- **Platform Connections Table**: Stores OAuth tokens for Instagram, TikTok, Snapchat, Facebook per user
- **Referrals Table**: Tracks referrer/referred relationships with referrerId, referredId (unique), referralCode, converted status, convertedAt timestamp

## External Dependencies

### APIs and Services
- **OpenAI API**: Used for AI-generated titles and descriptions (requires `OPENAI_API_KEY` environment variable)
- **Google YouTube Data API v3**: Handles video uploads to YouTube (requires `GOOGLE_CREDENTIALS_JSON` environment variable with OAuth 2.0 credentials)

### Database
- **PostgreSQL**: Uses Drizzle ORM with PostgreSQL dialect (requires `DATABASE_URL` environment variable)

### Key Python Packages
- `openai` - AI text generation
- `moviepy` - Video processing and editing
- `google-api-python-client` - YouTube API integration
- `google-auth-oauthlib` - Google OAuth authentication
- `watchdog` - Filesystem monitoring
- `pandas` - Data management and CSV handling
- `ffmpeg` - Video encoding (system dependency)

### Key Node.js Packages
- `@tanstack/react-query` - Data fetching and caching
- `drizzle-orm` - Database ORM
- `express` - HTTP server
- `zod` - Runtime type validation

## Security & Performance Notes

### Rate Limiting
- `express-rate-limit` applied globally and per-category in `server/index.ts`:
  - General API: 200 requests per 15 minutes
  - Auth endpoints (`/api/login`, `/api/auth`): 30 requests per 15 minutes
  - AI endpoints (`/api/ai/`, `/api/chat`, `/api/greeting`): 10 requests per minute
  - Upload endpoints (`/api/upload`): 20 requests per minute
- Returns standard `RateLimit-*` headers, no legacy `X-RateLimit-*` headers

### Authentication
- All API routes require `isAuthenticated` middleware (Replit Auth)
- Only multer upload callbacks and the auth routes themselves are exempt

### Path Safety
- Vault file operations use `sanitizeFilename()` to prevent path traversal attacks
- Filenames are validated via `path.basename()` and checked for `..` sequences

### Stripe Webhooks
- Handles: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_succeeded`
- Signature verification via `STRIPE_WEBHOOK_SECRET` when set

### Performance
- All filesystem operations use async `fs/promises` (except multer destination callbacks which require sync per API)
- Single shared OpenAI client (`openaiClient`) initialized at module level instead of per-request instantiation
- Database index on `platform_connections.user_id` for efficient user-scoped queries

### OpenAI Integration
- Uses Replit AI Integration environment variables: `AI_INTEGRATIONS_OPENAI_API_KEY` and `AI_INTEGRATIONS_OPENAI_BASE_URL`
- Shared across all AI endpoints: chat, preview, greeting, analytics suggestions