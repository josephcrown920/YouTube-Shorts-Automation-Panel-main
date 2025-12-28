#!/usr/bin/env python3
"""
YouTube Shorts Automation Engine
Monitors a folder for new videos, processes them, generates titles with AI, and uploads to YouTube
"""

import os
import sys
import json
import pickle
import pandas as pd
from pathlib import Path
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from google.auth.transport.requests import Request
from googleapiclient.discovery import build
from moviepy import VideoFileClip
from openai import OpenAI
from datetime import datetime
from watchdog.observers import Observer
from watchdog.events import FileSystemEventHandler
import time

# --- CONFIG ---
SCRIPT_DIR = Path(__file__).parent
PROJECT_DIR = SCRIPT_DIR.parent
VIDEO_FOLDER = PROJECT_DIR / "Raw_Videos"
PROCESSED_FOLDER = PROJECT_DIR / "AI_Processed" / "Clips"
CSV_FILE = PROJECT_DIR / "AI_Processed" / "Metadata_CSV" / "shorts_data.csv"
CREDENTIALS_FILE = PROJECT_DIR / "automation" / "google_credentials.json"
TOKEN_FILE = PROJECT_DIR / "automation" / "token.json"

SCOPES = ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.force-ssl"]

# Get API keys from environment variables
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
GOOGLE_CREDENTIALS = os.getenv("GOOGLE_CREDENTIALS_JSON", "")

# Create folders if they don't exist
os.makedirs(VIDEO_FOLDER, exist_ok=True)
os.makedirs(PROCESSED_FOLDER, exist_ok=True)
os.makedirs(CSV_FILE.parent, exist_ok=True)
os.makedirs(CREDENTIALS_FILE.parent, exist_ok=True)

# Load or initialize CSV
if CSV_FILE.exists():
    df = pd.read_csv(CSV_FILE)
else:
    df = pd.DataFrame(columns=["filename", "youtube_id", "title", "views", "upload_time"])
    df.to_csv(CSV_FILE, index=False)


# --- YOUTUBE AUTH ---
def youtube_authenticate():
    """Authenticate with YouTube API using OAuth2"""
    creds = None
    
    # Load existing token if available
    if TOKEN_FILE.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN_FILE), SCOPES)
    
    # Create new credentials if needed
    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            if not CREDENTIALS_FILE.exists():
                setup_credentials()
            
            if not CREDENTIALS_FILE.exists():
                raise FileNotFoundError(
                    f"Google credentials file not found at {CREDENTIALS_FILE}. "
                    "Please set GOOGLE_CREDENTIALS_JSON environment variable with the JSON content."
                )
            
            flow = InstalledAppFlow.from_client_secrets_file(
                str(CREDENTIALS_FILE), SCOPES
            )
            # Use run_local_server for modern OAuth flow
            creds = flow.run_local_server(port=5001, open_browser=False)
        
        # Save the credentials for the next run
        with open(TOKEN_FILE, 'w') as token:
            token.write(creds.to_json())
    
    return build("youtube", "v3", credentials=creds)


# --- AI TITLE/HOOK GENERATION ---
def generate_title_hook(filename):
    """Generate catchy YouTube Shorts title and description using OpenAI"""
    if not OPENAI_API_KEY:
        # Fallback if no API key
        return f"Check out this short!", f"Video: {filename}"
    
    try:
        client = OpenAI(api_key=OPENAI_API_KEY)
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {
                    "role": "user",
                    "content": f"Generate a catchy YouTube Shorts title (max 100 chars) and a 2-3 line description for a video named: {filename}. Format: TITLE\n\nDESCRIPTION"
                }
            ],
            max_tokens=150
        )
        
        text = response.choices[0].message.content.strip()
        parts = text.split("\n\n", 1)
        
        title = parts[0].strip()[:100]
        description = parts[1].strip() if len(parts) > 1 else ""
        
        return title, description
    except Exception as e:
        print(f"Error generating title: {e}")
        return f"Check out this short!", f"Video: {filename}"


# --- VIDEO PROCESSING ---
def process_video(filepath):
    """Process video: trim to max 60 seconds for Shorts"""
    try:
        clip = VideoFileClip(filepath)
        duration = clip.duration
        
        # Trim to max 60 seconds for Shorts
        if duration > 60:
            clip = clip.subclip(0, 60)
        
        new_path = PROCESSED_FOLDER / Path(filepath).name
        print(f"Processing video: {filepath} -> {new_path}")
        
        clip.write_videofile(
            str(new_path),
            codec="libx264",
            audio_codec="aac",
            verbose=False,
            logger=None
        )
        
        clip.close()
        return str(new_path)
    except Exception as e:
        print(f"Error processing video {filepath}: {e}")
        return None


# --- UPLOAD TO YOUTUBE ---
def upload_video(filepath, youtube_client):
    """Upload processed video to YouTube"""
    try:
        title, description = generate_title_hook(Path(filepath).name)
        
        request = youtube_client.videos().insert(
            part="snippet,status",
            body={
                "snippet": {
                    "title": title,
                    "description": description,
                    "tags": ["shorts", "automation"],
                    "categoryId": "22"  # People & Blogs
                },
                "status": {"privacyStatus": "public"}
            },
            media_body=filepath
        )
        
        response = request.execute()
        youtube_id = response["id"]
        print(f"Uploaded: {title} (ID: {youtube_id})")
        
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
    
    def on_created(self, event):
        if event.is_directory:
            return
        
        filepath = event.src_path.lower()
        if not filepath.endswith((".mp4", ".mov", ".avi", ".mkv")):
            return
        
        # Avoid processing the same file twice
        if event.src_path in self.processing:
            return
        
        self.processing.add(event.src_path)
        
        try:
            print(f"\nNew video detected: {event.src_path}")
            
            # Give file time to fully copy
            time.sleep(2)
            
            processed_path = process_video(event.src_path)
            if not processed_path:
                return
            
            youtube_id, title = upload_video(processed_path, self.youtube_client)
            if not youtube_id:
                return
            
            # Update CSV
            new_row = {
                "filename": Path(event.src_path).name,
                "youtube_id": youtube_id,
                "title": title,
                "views": 0,
                "upload_time": datetime.now()
            }
            df.loc[len(df)] = new_row
            df.to_csv(CSV_FILE, index=False)
            
            print(f"Successfully uploaded: {title}")
        
        except Exception as e:
            print(f"Error processing {event.src_path}: {e}")
        
        finally:
            self.processing.discard(event.src_path)


# --- SAVE CREDENTIALS TO FILE ---
def setup_credentials():
    """Save Google credentials from environment variable to file"""
    if GOOGLE_CREDENTIALS and not CREDENTIALS_FILE.exists():
        try:
            creds_data = json.loads(GOOGLE_CREDENTIALS)
            with open(CREDENTIALS_FILE, "w") as f:
                json.dump(creds_data, f)
            print(f"Credentials saved to {CREDENTIALS_FILE}")
        except Exception as e:
            print(f"Error saving credentials: {e}")


# --- MAIN RUN ---
def run_automation():
    """Start the YouTube Shorts automation"""
    print("=" * 60)
    print("YouTube Shorts Automation Engine")
    print("=" * 60)
    print(f"Monitoring folder: {VIDEO_FOLDER}")
    print(f"Output folder: {PROCESSED_FOLDER}")
    print(f"Metadata: {CSV_FILE}")
    print("\nDrop MP4 videos into the Raw_Videos folder to begin automation.")
    print("Press Ctrl+C to stop.")
    print("=" * 60)
    
    # Setup credentials if needed
    setup_credentials()
    
    try:
        # Authenticate with YouTube
        youtube_client = youtube_authenticate()
        print("✓ YouTube API authenticated")
    except Exception as e:
        print(f"✗ Failed to authenticate with YouTube: {e}")
        print("Please ensure GOOGLE_CREDENTIALS_JSON environment variable is set")
        return
    
    # Start file system watcher
    event_handler = NewVideoHandler(youtube_client)
    observer = Observer()
    observer.schedule(event_handler, str(VIDEO_FOLDER), recursive=False)
    observer.start()
    
    try:
        while True:
            time.sleep(10)
    except KeyboardInterrupt:
        print("\n\nShutting down...")
        observer.stop()
    
    observer.join()
    print("Automation stopped.")


if __name__ == "__main__":
    run_automation()
