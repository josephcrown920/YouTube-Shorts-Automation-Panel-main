#!/usr/bin/env python3
"""
YouTube Shorts Automation Engine
Monitors a folder for new videos, processes them, generates titles with AI, and uploads to YouTube
"""

import os
import sys
import json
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
TOKEN_FILE = Path(os.getenv("YOUTUBE_TOKEN_FILE", str(PROJECT_DIR / "automation" / "token.json"))).expanduser()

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
    for col in ["likes", "comments", "content_sha256"]:
        if col not in df.columns:
            df[col] = 0
else:
    df = pd.DataFrame(columns=["filename", "youtube_id", "title", "views", "likes", "comments", "upload_time", "content_sha256"])
    df.to_csv(CSV_FILE, index=False)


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
                    "content": """You are an elite YouTube Shorts SEO strategist and viral content expert. Your ONLY goal is to MAXIMIZE views, impressions, and click-through rate (CTR). You understand the YouTube algorithm deeply.

TITLE RULES (critical for CTR):
- Start with a POWER HOOK: "Wait for it...", "Nobody expected this", "POV:", "When you..."
- Use CURIOSITY GAPS that force clicks
- Include 1-2 HIGH-VOLUME search keywords naturally
- Use CAPS on 1-2 words for emphasis (e.g., "This is INSANE")
- Keep under 50 characters for mobile optimization
- Use numbers when possible ("3 seconds in...", "Watch until 0:45")

DESCRIPTION RULES (critical for SEO):
- First line: Hook that expands on the title
- Second line: 3-5 long-tail keywords in a natural sentence
- Third line: Call to action ("Follow for more", "Save this")
- Include 8-12 strategic hashtags:
  * 3-4 MEGA hashtags: #shorts #viral #trending #fyp
  * 3-4 NICHE hashtags for the content category
  * 2-4 MICRO hashtags for targeted discovery
- Last line: Most searchable keyword phrase

Match the channel's branding style if provided."""
                },
                {
                    "role": "user",
                    "content": f"Generate a high-CTR YouTube Shorts title (max 50 chars) and a fully SEO-optimized description with hashtag strategy for a video named: {filename}.{branding_context}\n\nFormat: TITLE\\n\\nDESCRIPTION"
                }
            ],
            max_tokens=300
        )
        
        text = response.choices[0].message.content.strip()
        parts = text.split("\n\n", 1)
        
        title = parts[0].strip().strip('"').strip("'")[:50]
        description = parts[1].strip() if len(parts) > 1 else ""
        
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
    """Prepare a vertical 9:16 YouTube Short, capped at three minutes."""
    clip = None
    final_clip = None
    resized = None
    vertical = None
    try:
        clip = VideoFileClip(filepath)
        if not clip.duration or clip.duration <= 0:
            raise ValueError("Video has no readable duration")
        if clip.duration > 180:
            final_clip = clip.subclipped(0, 180)
        else:
            final_clip = clip

        # Fill a 1080x1920 frame and center-crop, preserving the original audio.
        scale = max(1080 / final_clip.w, 1920 / final_clip.h)
        resized = final_clip.resized(scale)
        vertical = resized.cropped(
            x_center=resized.w / 2,
            y_center=resized.h / 2,
            width=1080,
            height=1920,
        )
        new_path = PROCESSED_FOLDER / Path(filepath).name
        print(f"Processing vertical Short: {filepath} -> {new_path}", flush=True)
        vertical.write_videofile(
            str(new_path),
            codec="libx264",
            audio_codec="aac",
            fps=30,
            preset="medium",
            threads=max(1, min(4, os.cpu_count() or 1)),
            logger=None,
        )
        return str(new_path)
    except Exception as e:
        print(f"Error processing video {filepath}: {e}", flush=True)
        return None
    finally:
        if vertical is not None:
            try: vertical.close()
            except Exception: pass
        if resized is not None:
            try: resized.close()
            except Exception: pass
        if final_clip is not None and final_clip is not clip:
            try: final_clip.close()
            except Exception: pass
        if clip is not None:
            try: clip.close()
            except Exception: pass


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


def release_vault_queue(filename, duplicate=False):
    """Release a queued vault item after a failed attempt, or cool down a duplicate."""
    try:
        import psycopg2
        db_url = os.getenv("DATABASE_URL")
        if not db_url:
            return
        conn = psycopg2.connect(db_url)
        with conn, conn.cursor() as cur:
            if duplicate:
                cur.execute(
                    "UPDATE video_vault SET last_posted_at = timezone(%s, NOW()), status = 'cooldown' WHERE filename = %s AND status = 'queued'",
                    (os.getenv("SCHEDULER_TIMEZONE", "Africa/Lagos"), Path(filename).name)
                )
            else:
                cur.execute(
                    "UPDATE video_vault SET status = 'ready' WHERE filename = %s AND status = 'queued'",
                    (Path(filename).name,)
                )
        conn.close()
    except Exception as error:
        print(f"Could not update vault queue state for {filename}: {error}", flush=True)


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

        # Wait until the file size is stable; never block the worker indefinitely.
        self.processing.add(filepath)
        try:
            print(f"\nProcessing file: {filepath}", flush=True)
            deadline = time.monotonic() + 300
            previous_size = -1
            stable_checks = 0
            while time.monotonic() < deadline:
                current_size = os.path.getsize(filepath)
                if current_size > 0 and current_size == previous_size:
                    stable_checks += 1
                    if stable_checks >= 3:
                        break
                else:
                    stable_checks = 0
                previous_size = current_size
                time.sleep(2)
            else:
                raise TimeoutError("Video file did not finish copying within 5 minutes")

            import hashlib
            digest = hashlib.sha256()
            with open(filepath, "rb") as source_file:
                for chunk in iter(lambda: source_file.read(1024 * 1024), b""):
                    digest.update(chunk)
            content_hash = digest.hexdigest()
            matching = df[df["content_sha256"].fillna("") == content_hash] if "content_sha256" in df.columns else df.iloc[0:0]
            if not matching.empty:
                last_upload = pd.to_datetime(matching.iloc[-1]["upload_time"], errors="coerce")
                if pd.notna(last_upload) and (datetime.now() - last_upload).days < 14:
                    print(f"Skipping duplicate content uploaded within 14 days: {filepath}", flush=True)
                    release_vault_queue(filepath, duplicate=True)
                    return
            elif any(df["filename"].fillna("") == os.path.basename(filepath)):
                row = df[df["filename"] == os.path.basename(filepath)].iloc[-1]
                last_upload = pd.to_datetime(row["upload_time"], errors="coerce")
                if pd.notna(last_upload) and (datetime.now() - last_upload).days < 14:
                    print(f"Skipping recently uploaded filename: {filepath}", flush=True)
                    release_vault_queue(filepath, duplicate=True)
                    return

            processed_path = process_video(filepath)
            if not processed_path:
                release_vault_queue(filepath)
                return

            if not self.youtube_client:
                print("Video processed but skipping upload - YouTube not connected", flush=True)
                release_vault_queue(filepath)
                return

            youtube_id, title = upload_video(processed_path, self.youtube_client)
            if not youtube_id:
                release_vault_queue(filepath)
                return
            
            new_row = {
                "filename": Path(filepath).name,
                "youtube_id": youtube_id,
                "title": title,
                "views": 0,
                "likes": 0,
                "comments": 0,
                "upload_time": datetime.now(),
                "content_sha256": content_hash
            }
            df.loc[len(df)] = new_row
            df.to_csv(CSV_FILE, index=False)

            # Persist the confirmed upload in the dashboard database.
            try:
                import psycopg2
                db_url = os.getenv("DATABASE_URL")
                if db_url:
                    conn = psycopg2.connect(db_url)
                    with conn, conn.cursor() as cur:
                        cur.execute("""
                            INSERT INTO shorts (filename, youtube_id, title, views, upload_time, status)
                            SELECT %s, %s, %s, 0, NOW(), 'uploaded'
                            WHERE NOT EXISTS (SELECT 1 FROM shorts WHERE youtube_id = %s)
                        """, (Path(filepath).name, youtube_id, title, youtube_id))
                        cur.execute(
                            "UPDATE video_vault SET last_posted_at = timezone(%s, NOW()), post_count = COALESCE(post_count, 0) + 1, status = 'cooldown' WHERE filename = %s",
                            (os.getenv("SCHEDULER_TIMEZONE", "Africa/Lagos"), Path(filepath).name)
                        )
                    conn.close()
            except Exception as db_error:
                print(f"Uploaded successfully, but dashboard/vault sync failed: {db_error}", flush=True)
            print(f"Successfully uploaded: {title}", flush=True)
        
        except Exception as e:
            print(f"Error processing {filepath}: {e}", flush=True)
            try:
                import psycopg2
                db_url = os.getenv("DATABASE_URL")
                if db_url:
                    conn = psycopg2.connect(db_url)
                    with conn, conn.cursor() as cur:
                        cur.execute("UPDATE video_vault SET status = 'ready' WHERE filename = %s AND status = 'queued'", (Path(filepath).name,))
                    conn.close()
            except Exception as db_error:
                print(f"Could not release queued vault item: {db_error}", flush=True)
        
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
                        try:
                            import psycopg2
                            db_url = os.getenv("DATABASE_URL")
                            if db_url:
                                conn = psycopg2.connect(db_url)
                                with conn, conn.cursor() as cur:
                                    cur.execute(
                                        "UPDATE shorts SET views = %s WHERE youtube_id = %s",
                                        (v, yid)
                                    )
                                conn.close()
                        except Exception as db_error:
                            print(f"Could not sync analytics for {yid}: {db_error}", flush=True)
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
