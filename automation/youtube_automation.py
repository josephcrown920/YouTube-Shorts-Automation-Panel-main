#!/usr/bin/env python3
"""
YouTube Shorts Automation Engine
Monitors a folder for new videos, processes them, generates titles with AI, and uploads to YouTube
"""

import os
import sys
import json
import hashlib
import google_auth_oauthlib.flow
from google.oauth2.credentials import Credentials
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from moviepy import VideoFileClip
from openai import OpenAI
from datetime import datetime
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
import time
from pathlib import Path
import pandas as pd
import requests

# --- CONFIG ---
SCRIPT_DIR = Path(__file__).parent
PROJECT_DIR = SCRIPT_DIR.parent
VIDEO_FOLDER = PROJECT_DIR / "Raw_Videos"
PROCESSED_FOLDER = PROJECT_DIR / "AI_Processed" / "Clips"
CSV_FILE = PROJECT_DIR / "AI_Processed" / "Metadata_CSV" / "shorts_data.csv"
TOKEN_FILE = PROJECT_DIR / "automation" / "token.json"

# Combined scopes for uploading and metadata management
SCOPES = [
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube.force-ssl',
    'https://www.googleapis.com/auth/youtube.readonly'
]

# Get API keys from environment variables
# Use Replit AI Integration for OpenAI (no API key required - billed to Replit credits)
OPENAI_API_KEY = os.getenv("AI_INTEGRATIONS_OPENAI_API_KEY", os.getenv("OPENAI_API_KEY", ""))
OPENAI_BASE_URL = os.getenv("AI_INTEGRATIONS_OPENAI_BASE_URL", None)
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "")
TELEGRAM_CHAT_ID = os.getenv("TELEGRAM_CHAT_ID", "")

# Create folders if they don't exist
os.makedirs(VIDEO_FOLDER, exist_ok=True)
os.makedirs(PROCESSED_FOLDER, exist_ok=True)
os.makedirs(CSV_FILE.parent, exist_ok=True)

# Load or initialize CSV
if CSV_FILE.exists():
    df = pd.read_csv(CSV_FILE)
    # Ensure new columns exist
    for col in ["likes", "comments"]:
        if col not in df.columns:
            df[col] = 0
else:
    df = pd.DataFrame(columns=["filename", "youtube_id", "title", "views", "likes", "comments", "upload_time"])
    df.to_csv(CSV_FILE, index=False)


# --- CONTENT HASH ---
def compute_file_hash(filepath):
    """Compute SHA-256 hash of a file's content"""
    sha256 = hashlib.sha256()
    try:
        with open(filepath, "rb") as f:
            for chunk in iter(lambda: f.read(65536), b""):
                sha256.update(chunk)
        return sha256.hexdigest()
    except Exception as e:
        print(f"Error computing hash for {filepath}: {e}", flush=True)
        return None


def is_duplicate_hash(content_hash):
    """Check if a content hash already exists in the video_vault table"""
    if not content_hash:
        return False
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        return False
    try:
        import psycopg2
        conn = psycopg2.connect(db_url)
        cur = conn.cursor()
        cur.execute("SELECT id FROM video_vault WHERE content_hash = %s LIMIT 1", (content_hash,))
        row = cur.fetchone()
        cur.close()
        conn.close()
        return row is not None
    except Exception as e:
        print(f"Error checking duplicate hash: {e}", flush=True)
        return False


# --- YOUTUBE AUTH ---
def youtube_authenticate():
    """Authenticate with YouTube API using OAuth2"""
    creds = None
    
    if TOKEN_FILE.exists():
        try:
            creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
        except Exception as e:
            print(f"Warning: Could not load token file: {e}", flush=True)
            creds = None
    
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            try:
                creds.refresh(Request())
            except Exception as e:
                print(f"Token refresh failed: {e}", flush=True)
                print("Deleting expired token - please re-authenticate via YouTube Connect page", flush=True)
                if TOKEN_FILE.exists():
                    os.remove(TOKEN_FILE)
                raise ValueError("YouTube token expired. Please reconnect via the YouTube Connect page in the app.")
        else:
            raise ValueError("No valid YouTube token found. Please connect your YouTube account via the YouTube Connect page in the app.")
        
        with open(TOKEN_FILE, 'w') as token:
            token.write(creds.to_json())
    
    return build("youtube", "v3", credentials=creds)


# --- BRANDING FROM DATABASE ---
def get_channel_branding():
    """Fetch channel branding settings from the database"""
    db_url = os.getenv("DATABASE_URL")
    if not db_url:
        return {}
    try:
        import psycopg2
        conn = psycopg2.connect(db_url)
        cur = conn.cursor()
        cur.execute("SELECT channel_name, niche, tone, target_audience, keywords, sample_titles, upload_privacy FROM channel_branding LIMIT 1")
        row = cur.fetchone()
        cur.close()
        conn.close()
        if row:
            return {
                "channel_name": row[0] or "",
                "niche": row[1] or "",
                "tone": row[2] or "energetic",
                "target_audience": row[3] or "18-35",
                "keywords": row[4] or "",
                "sample_titles": row[5] or "",
                "upload_privacy": row[6] or "private",
            }
    except Exception as e:
        print(f"Could not fetch branding: {e}")
    return {}


# --- AI TITLE/HOOK GENERATION ---
def generate_title_hook(filename):
    """Generate catchy YouTube Shorts title and description using OpenAI, matching channel branding"""
    if not OPENAI_API_KEY:
        return f"Check out this short!", f"Video: {filename} #shorts #viral"
    
    branding = get_channel_branding()
    branding_context = ""
    if branding:
        parts = []
        if branding.get("channel_name"): parts.append(f'Channel: "{branding["channel_name"]}"')
        if branding.get("niche"): parts.append(f'Niche: {branding["niche"]}')
        if branding.get("tone"): parts.append(f'Tone: {branding["tone"]}')
        if branding.get("target_audience"): parts.append(f'Target audience: {branding["target_audience"]}')
        if branding.get("keywords"): parts.append(f'Brand keywords: {branding["keywords"]}')
        if branding.get("sample_titles"): parts.append(f'Example titles for style reference:\n{branding["sample_titles"]}')
        if parts:
            branding_context = "\n\nChannel Branding (match this style closely):\n" + "\n".join(parts)
    
    try:
        client_kwargs = {"api_key": OPENAI_API_KEY}
        if OPENAI_BASE_URL:
            client_kwargs["base_url"] = OPENAI_BASE_URL
        client = OpenAI(**client_kwargs)
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=[
                {
                    "role": "system",
                    "content": """You are an elite YouTube Shorts SEO strategist. Your goal is to MAXIMIZE views and CTR.

CRITICAL RULES:
- Return ONLY valid JSON with "title" and "description" keys
- The title must be PLAIN TEXT only — no markdown, no bold, no asterisks, no labels like "TITLE:" or "**TITLE:**"
- The title IS the hook itself, not a label followed by a hook
- Keep title under 50 characters
- Use CAPS on 1-2 words for emphasis
- Start with power hooks: "Wait for it...", "Nobody expected this", "POV:", "When you..."

DESCRIPTION RULES:
- Plain text only — no markdown formatting
- First line: Hook expanding on the title
- Include 3-5 long-tail keywords naturally
- Add call to action
- Include 8-12 hashtags (mix of mega, niche, micro)
- Last line: Most searchable keyword phrase

Match the channel's branding style if provided.

EXAMPLE of correct output:
{"title": "Wait for it... THIS is INSANE", "description": "You won't believe what happens next..."}

WRONG output (never do this):
{"title": "**TITLE:** Wait for it...", "description": "..."}"""
                },
                {
                    "role": "user",
                    "content": f"Generate a YouTube Shorts title and description for a video named: {filename}.{branding_context}\n\nRespond with JSON only: {{\"title\": \"...\", \"description\": \"...\"}}"
                }
            ],
            max_tokens=300,
            response_format={"type": "json_object"}
        )
        
        import json as json_mod
        result = json_mod.loads(response.choices[0].message.content.strip())
        
        title = result.get("title", "Check out this short!").strip()
        title = title.replace("**TITLE:**", "").replace("**TITLE**:", "").replace("TITLE:", "").replace("**", "").strip()
        title = title.strip('"').strip("'")[:50]
        
        description = result.get("description", f"Video: {filename} #shorts #viral").strip()
        description = description.replace("**DESCRIPTION:**", "").replace("**DESCRIPTION**:", "").replace("DESCRIPTION:", "").replace("**", "").strip()
        
        if "#shorts" not in description.lower():
            description += "\n\n#shorts #viral #trending #fyp"
            
        return title, description
    except Exception as e:
        print(f"Error generating title: {e}")
        return f"Check out this short!", f"Video: {filename} #shorts"


# --- VIDEO STATISTICS ---
def get_video_stats(youtube_id, youtube_client):
    """Fetch views, likes, and comments for a video"""
    try:
        request = youtube_client.videos().list(
            part="statistics",
            id=youtube_id
        )
        response = request.execute()
        
        if not response["items"]:
            return 0, 0, 0
            
        stats = response["items"][0]["statistics"]
        return (
            int(stats.get("viewCount", 0)),
            int(stats.get("likeCount", 0)),
            int(stats.get("commentCount", 0))
        )
    except Exception as e:
        print(f"Error fetching stats for {youtube_id}: {e}")
        return 0, 0, 0


# --- VIDEO PROCESSING ---
def process_video(filepath):
    """Process video: trim to max 60 seconds for Shorts"""
    try:
        clip = VideoFileClip(filepath)
        duration = clip.duration
        
        if duration > 60:
            clip = clip.with_subclip(0, 60)
        
        new_path = PROCESSED_FOLDER / Path(filepath).name
        print(f"Processing video: {filepath} -> {new_path}")
        
        clip.write_videofile(
            str(new_path),
            codec="libx264",
            audio_codec="aac"
        )
        
        clip.close()
        return str(new_path)
    except Exception as e:
        print(f"Error processing video {filepath}: {e}")
        return None


# --- TELEGRAM NOTIFICATIONS ---
def send_telegram_message(message):
    """Send notification to Telegram"""
    if not TELEGRAM_BOT_TOKEN or not TELEGRAM_CHAT_ID:
        print("✗ Telegram credentials missing, skipping notification")
        return False

    try:
        url = f"https://api.telegram.org/bot{TELEGRAM_BOT_TOKEN}/sendMessage"
        payload = {
            "chat_id": TELEGRAM_CHAT_ID,
            "text": message,
            "parse_mode": "HTML"
        }
        response = requests.post(url, json=payload)
        if response.status_code == 200:
            print("✓ Telegram notification sent")
            return True
        else:
            print(f"✗ Failed to send Telegram message: {response.text}")
            return False
    except Exception as e:
        print(f"✗ Error sending Telegram message: {e}")
        return False


# --- UPLOAD TO YOUTUBE ---
def upload_video(filepath, youtube_client):
    """Upload processed video to YouTube (privacy from branding settings, defaults to private)"""
    try:
        title, description = generate_title_hook(Path(filepath).name)
        
        branding = get_channel_branding()
        privacy = branding.get("upload_privacy", "private") or "private"
        
        tags = ["shorts", "viral", "trending", "fyp", "youtubeshorts"]
        if branding.get("keywords"):
            brand_tags = [t.strip().lower().replace(" ", "") for t in branding["keywords"].split(",") if t.strip()]
            tags.extend(brand_tags[:10])
        if branding.get("niche"):
            tags.append(branding["niche"].lower().replace(" ", ""))
        tags = list(dict.fromkeys(tags))[:20]
        
        request = youtube_client.videos().insert(
            part="snippet,status",
            body={
                "snippet": {
                    "title": title,
                    "description": description,
                    "tags": tags,
                    "categoryId": "22"
                },
                "status": {"privacyStatus": privacy}
            },
            media_body=filepath
        )
        
        response = request.execute()
        youtube_id = response["id"]
        video_url = f"https://youtube.com/shorts/{youtube_id}"
        print(f"Uploaded: {title} (ID: {youtube_id})")
        
        # Send Telegram notification
        notification_text = f"YTSHORTS is Live! 🔥\n\n{video_url}"
        send_telegram_message(notification_text)
        
        return youtube_id, title
    except Exception as e:
        print(f"Error uploading video: {e}")
        return None, None


# --- WATCHDOG EVENT HANDLER ---
class NewVideoHandler(FileSystemEventHandler):
    """Watch for new video files and process them"""
    
    def __init__(self, youtube_client):
        self.youtube_client = youtube_client
        self.processing = set()  # Track files being processed
    
    def process_file(self, filepath):
        global df
        if filepath in self.processing:
            return

        filename = os.path.basename(filepath).lower()
        if not filename.endswith((".mp4", ".mov", ".avi", ".mkv")):
            return

        if any(df['filename'] == os.path.basename(filepath)):
            print(f"Skipping {os.path.basename(filepath)} — already uploaded (duplicate prevention)", flush=True)
            return

        # Check content hash for exact duplicates regardless of filename
        content_hash = compute_file_hash(filepath)
        if content_hash and is_duplicate_hash(content_hash):
            print(f"[Duplicate] Skipping {os.path.basename(filepath)} - content already uploaded (hash: {content_hash[:12]}...)", flush=True)
            return

        self.processing.add(filepath)
        try:
            print(f"\nProcessing file: {filepath}")
            
            # Wait for file to be fully written
            file_size = -1
            while file_size != os.path.getsize(filepath):
                file_size = os.path.getsize(filepath)
                time.sleep(2)
            
            processed_path = process_video(filepath)
            if not processed_path:
                return
            
            if not self.youtube_client:
                print(f"Video processed but skipping upload - YouTube not connected", flush=True)
                return
            
            youtube_id, title = upload_video(processed_path, self.youtube_client)
            if not youtube_id:
                return
            
            new_row = {
                "filename": Path(filepath).name,
                "youtube_id": youtube_id,
                "title": title,
                "views": 0,
                "likes": 0,
                "comments": 0,
                "upload_time": datetime.now()
            }
            df.loc[len(df)] = new_row
            df.to_csv(CSV_FILE, index=False)
            
            print(f"Successfully uploaded: {title}", flush=True)
        
        except Exception as e:
            print(f"Error processing {filepath}: {e}")
        
        finally:
            self.processing.discard(filepath)

    def on_created(self, event):
        if event.is_directory:
            return
        self.process_file(event.src_path)

    def on_moved(self, event):
        if event.is_directory:
            return
        self.process_file(event.dest_path)


# --- MAIN RUN ---
def run_automation():
    """Start the YouTube Shorts automation by Nba Josh"""
    print("=" * 60, flush=True)
    print("YouTube Shorts Automation by Nba Josh", flush=True)
    print("=" * 60, flush=True)
    print(f"Monitoring folder: {VIDEO_FOLDER}", flush=True)
    print(f"Output folder: {PROCESSED_FOLDER}", flush=True)
    print(f"Metadata: {CSV_FILE}", flush=True)
    print("", flush=True)
    
    youtube_client = None
    try:
        youtube_client = youtube_authenticate()
        print("YouTube API authenticated successfully", flush=True)
    except Exception as e:
        print(f"YouTube auth warning: {e}", flush=True)
        print("Engine will keep running but cannot upload videos.", flush=True)
        print("Go to YouTube Connect page to reconnect your account.", flush=True)
    
    print("", flush=True)
    print("Monitoring for new videos... Drop MP4 files into Raw_Videos folder.", flush=True)
    print("=" * 60, flush=True)
    
    event_handler = NewVideoHandler(youtube_client)
    
    print("Checking for existing videos...", flush=True)
    existing_count = 0
    for file in os.listdir(VIDEO_FOLDER):
        full_path = str(VIDEO_FOLDER / file)
        if os.path.isfile(full_path):
            existing_count += 1
            event_handler.process_file(full_path)
    print(f"Found {existing_count} existing files in Raw_Videos", flush=True)

    observer = Observer()
    observer.schedule(event_handler, str(VIDEO_FOLDER), recursive=False)
    observer.start()
    print("File watcher started - engine is running", flush=True)
    
    try:
        while True:
            if youtube_client and not df.empty:
                try:
                    print("Updating video statistics...", flush=True)
                    for index, row in df.iterrows():
                        yid = row['youtube_id']
                        v, l, c = get_video_stats(yid, youtube_client)
                        df.at[index, 'views'] = v
                        df.at[index, 'likes'] = l
                        df.at[index, 'comments'] = c
                    df.to_csv(CSV_FILE, index=False)
                    print("Statistics updated", flush=True)
                except Exception as e:
                    print(f"Stats update error: {e}", flush=True)

            time.sleep(3600)
    except KeyboardInterrupt:
        print("Shutting down...", flush=True)
        observer.stop()
    except Exception as e:
        print(f"Engine error: {e}", flush=True)
        observer.stop()
    
    observer.join()
    print("Automation stopped.", flush=True)


if __name__ == "__main__":
    run_automation()
