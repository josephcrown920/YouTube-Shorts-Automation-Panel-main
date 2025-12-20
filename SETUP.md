# YouTube Shorts Automation Engine - Setup Guide

## Overview
This is a full-stack automation system that:
- Monitors a folder for video uploads
- Processes videos using MoviePy (trim to 60s for shorts)
- Generates AI-powered titles and descriptions using OpenAI
- Automatically uploads to YouTube using Google APIs

## Prerequisites

### 1. Google OAuth Setup
1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project named "YouTube Shorts Automation"
3. Enable the **YouTube Data API v3**
4. Create an OAuth 2.0 Desktop Application credential
5. Download the JSON file and save the content

### 2. OpenAI API Key
1. Go to [OpenAI API Keys](https://platform.openai.com/api-keys)
2. Create a new API key
3. Keep this safe - it will be used for title generation

## Installation

### Step 1: Add Environment Variables
In your Replit project, go to **Secrets** (left sidebar) and add:

```
GOOGLE_CREDENTIALS_JSON = (paste the entire JSON content from Google)
OPENAI_API_KEY = sk-...
```

### Step 2: Create Video Folder
In your project root, create a folder called `Raw_Videos`:
```bash
mkdir -p Raw_Videos
```

### Step 3: Start the Automation
1. Open the application in your browser
2. Navigate to the "Automation Control Panel"
3. Click "Start Automation"
4. The system will begin monitoring the Raw_Videos folder

## Usage

### Uploading Videos
1. Copy video files (MP4, MOV, AVI, MKV) to the `Raw_Videos` folder
2. The automation will:
   - Detect the new video
   - Process it (trim to 60 seconds)
   - Generate a title using AI
   - Upload to your YouTube channel
   - Track it in the database

### Output
- **Processed videos** are saved to: `AI_Processed/Clips/`
- **Metadata** is saved to: `AI_Processed/Metadata_CSV/shorts_data.csv`
- **Logs** are printed to the console

## Project Structure

```
.
├── automation/
│   ├── youtube_automation.py      # Main automation script
│   └── google_credentials.json    # Auto-generated from env var
├── server/
│   ├── automation.ts              # Backend automation manager
│   ├── routes.ts                  # API endpoints
│   └── index.ts                   # Express server
├── client/
│   └── src/pages/
│       ├── automation.tsx         # Control panel UI
│       └── home.tsx               # Setup guide UI
├── Raw_Videos/                    # Drop videos here
├── AI_Processed/
│   ├── Clips/                     # Processed videos
│   └── Metadata_CSV/
│       └── shorts_data.csv        # Upload tracking
└── automation.ts                  # Typescript bridge
```

## API Endpoints

### Automation Control
- `GET /api/automation/status` - Get current automation status
- `POST /api/automation/start` - Start the automation
- `POST /api/automation/stop` - Stop the automation

### Data
- `GET /api/shorts` - List all uploaded shorts

## Troubleshooting

### "Google credentials not configured"
- Check that `GOOGLE_CREDENTIALS_JSON` is set in Secrets
- Verify it's valid JSON from Google Cloud Console

### "OpenAI API key not found"
- Set `OPENAI_API_KEY` in Secrets
- Ensure it starts with `sk-`

### Videos not being detected
- Check that videos are in the `Raw_Videos` folder
- Verify file extensions are: `.mp4`, `.mov`, `.avi`, or `.mkv`
- Check the browser console and server logs for errors

### Upload fails
- Verify your YouTube channel is authorized
- Check that the video is less than 60 seconds
- Ensure you're not hitting YouTube's rate limits

## Features

✅ Automatic video file detection  
✅ Video processing and trimming  
✅ AI-generated titles and descriptions  
✅ YouTube Shorts upload  
✅ Metadata tracking in CSV  
✅ Web-based control panel  
✅ Real-time status monitoring  

## Security Notes

- Never commit your Google credentials or API keys to version control
- Use Replit Secrets to store sensitive information
- The automation runs in a controlled environment within your Replit project
- Credentials are never logged or exposed in the UI

## Support

For issues or questions, check:
1. Environment variables are set correctly in Secrets
2. Google OAuth app is properly configured
3. YouTube channel allows third-party uploads
4. OpenAI account has available credits
