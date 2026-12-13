#!/usr/bin/env python3
"""
Scheduled Video Posting Engine
Automatically posts videos from the Video Vault at scheduled times
with 30-day cooldown to prevent reposts
"""

import os
import sys
import json
import time
import psycopg2
from datetime import datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

SCHEDULER_TZ = ZoneInfo(os.getenv("SCHEDULER_TIMEZONE", "Africa/Lagos"))

def local_now():
    return datetime.now(SCHEDULER_TZ)

SCRIPT_DIR = Path(__file__).parent
PROJECT_DIR = SCRIPT_DIR.parent
VIDEO_VAULT = PROJECT_DIR / "Video_Vault"
RAW_VIDEOS = PROJECT_DIR / "Raw_Videos"
TOKEN_FILE = Path(os.getenv("YOUTUBE_TOKEN_FILE", str(PROJECT_DIR / "automation" / "token.json"))).expanduser()

DATABASE_URL = os.getenv("DATABASE_URL")

def get_db_connection():
    """Get database connection"""
    return psycopg2.connect(DATABASE_URL)

def scan_vault_videos():
    """Scan Video Vault folder and add new videos to database"""
    if not VIDEO_VAULT.exists():
        VIDEO_VAULT.mkdir(parents=True)
        return []
    
    videos = []
    for f in VIDEO_VAULT.iterdir():
        if f.suffix.lower() in ['.mp4', '.mov', '.avi', '.mkv']:
            if f.stat().st_size > 0:
                videos.append(f.name)
    
    conn = get_db_connection()
    cur = conn.cursor()
    
    for filename in videos:
        cur.execute(
            """INSERT INTO video_vault (filename, status) 
               VALUES (%s, 'ready') 
               ON CONFLICT (filename) DO NOTHING""",
            (filename,)
        )
    
    conn.commit()
    cur.close()
    conn.close()
    
    print(f"Scanned vault: {len(videos)} videos found")
    return videos

def get_scheduler_settings():
    """Get scheduler settings from database"""
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute("SELECT posts_per_day, post_time_hour, cooldown_days, is_enabled, interval_minutes FROM scheduler_settings LIMIT 1")
    row = cur.fetchone()
    
    cur.close()
    conn.close()
    
    if row:
        return {
            "posts_per_day": row[0] or 3,
            "post_time_hour": row[1] or 12,
            "cooldown_days": row[2] or 30,
            "is_enabled": bool(row[3]),
            "interval_minutes": int(row[4] or 20)
        }
    return {"posts_per_day": 3, "post_time_hour": 12, "cooldown_days": 30, "is_enabled": False, "interval_minutes": 20}

def get_videos_to_post(limit, cooldown_days):
    """Get videos that are ready to post (respecting cooldown)"""
    conn = get_db_connection()
    cur = conn.cursor()
    
    cooldown_date = local_now().replace(tzinfo=None) - timedelta(days=cooldown_days)
    
    cur.execute("""
        SELECT id, filename FROM video_vault 
        WHERE status = 'ready' 
        AND (last_posted_at IS NULL OR last_posted_at < %s)
        ORDER BY 
            last_posted_at NULLS FIRST,
            post_count ASC,
            added_at ASC
        LIMIT %s
    """, (cooldown_date, limit))
    
    videos = cur.fetchall()
    cur.close()
    conn.close()
    
    return videos

def copy_to_raw_videos(filename):
    """Atomically copy a vault clip into the processing queue without overwriting."""
    import shutil
    RAW_VIDEOS.mkdir(parents=True, exist_ok=True)
    source = VIDEO_VAULT / filename
    dest = RAW_VIDEOS / filename
    if not source.is_file() or source.stat().st_size <= 0:
        return False
    if dest.exists() and dest.stat().st_size > 0:
        print(f"Already present in processing queue: {filename}")
        return True
    if dest.exists():
        dest.unlink()
    temporary = dest.with_name(dest.name + ".queueing")
    try:
        shutil.copy2(source, temporary)
        os.replace(temporary, dest)
        print(f"Copied {filename} to processing queue", flush=True)
        return True
    finally:
        if temporary.exists():
            temporary.unlink()

def mark_video_queued(video_id):
    """Atomically reserve one ready vault row before copying it to the upload queue."""
    conn = get_db_connection()
    try:
        with conn, conn.cursor() as cur:
            cur.execute(
                "UPDATE video_vault SET status = 'queued' WHERE id = %s AND status = 'ready'",
                (video_id,)
            )
            return cur.rowcount == 1
    finally:
        conn.close()

def release_video_queue(video_id):
    conn = get_db_connection()
    try:
        with conn, conn.cursor() as cur:
            cur.execute("UPDATE video_vault SET status = 'ready' WHERE id = %s AND status = 'queued'", (video_id,))
    finally:
        conn.close()

def scheduler_is_due(settings, force=False):
    """Enforce daily cap and interval using successful upload timestamps only."""
    conn = get_db_connection()
    try:
        with conn.cursor() as cur:
            cur.execute("""
                SELECT COUNT(*), MAX(last_posted_at),
                       (SELECT COUNT(*) FROM video_vault WHERE status = 'queued')
                FROM video_vault
                WHERE last_posted_at >= date_trunc('day', timezone(%s, NOW()))
            """, (SCHEDULER_TZ.key,))
            count_today, last_upload, queued_count = cur.fetchone()
        if int(queued_count or 0) > 0:
            print("A Short is already queued and awaiting upload confirmation", flush=True)
            return False
        if not force and local_now().hour < int(settings.get("post_time_hour", 12)):
            print("Waiting for the configured daily start hour", flush=True)
            return False
        if int(count_today or 0) >= int(settings["posts_per_day"]):
            print("Daily successful-upload limit reached", flush=True)
            return False
        interval = max(1, int(settings.get("interval_minutes", 20)))
        current_time = local_now()
        if last_upload and last_upload.tzinfo is None:
            current_time = current_time.replace(tzinfo=None)
        if not force and last_upload and current_time < last_upload + timedelta(minutes=interval):
            print("Waiting for the next scheduled interval", flush=True)
            return False
        return True
    finally:
        conn.close()

def reset_cooldowns():
    """Reset videos that have passed their cooldown period"""
    conn = get_db_connection()
    cur = conn.cursor()
    
    settings = get_scheduler_settings()
    cooldown_date = local_now().replace(tzinfo=None) - timedelta(days=settings["cooldown_days"])
    
    cur.execute("""
        UPDATE video_vault 
        SET status = 'ready'
        WHERE status = 'cooldown' 
        AND last_posted_at < %s
    """, (cooldown_date,))
    
    updated = cur.rowcount
    conn.commit()
    cur.close()
    conn.close()
    
    if updated > 0:
        print(f"Reset {updated} videos from cooldown")
    return updated

def run_scheduled_posts(force=False):
    """Run the scheduled posting process"""
    print("=" * 60)
    print("OTM Records - Scheduled Video Poster")
    print("=" * 60)

    if not TOKEN_FILE.is_file():
        print("YouTube OAuth token is missing; scheduler will wait for reconnection.", flush=True)
        return

    scan_vault_videos()
    reset_cooldowns()
    
    settings = get_scheduler_settings()
    
    if not settings["is_enabled"]:
        print("Scheduler is disabled. Enable it in settings.")
        return
    
    print(f"Settings: {settings['posts_per_day']} posts/day, {settings['cooldown_days']} day cooldown")
    
    if not scheduler_is_due(settings, force=force):
        return
    videos = get_videos_to_post(1, settings["cooldown_days"])
    
    if not videos:
        print("No videos ready to post (all on cooldown or vault empty)")
        return
    
    print(f"Found {len(videos)} videos ready to post")
    
    for video_id, filename in videos:
        print(f"Queuing: {filename}")
        if mark_video_queued(video_id):
            try:
                if not copy_to_raw_videos(filename):
                    release_video_queue(video_id)
            except Exception:
                release_video_queue(video_id)
                raise
        else:
            print(f"Already claimed by another scheduler process: {filename}", flush=True)
    
    print("Video queued. Cooldown and post count will update only after YouTube confirms the upload.", flush=True)

def get_vault_status():
    """Get status of all videos in vault"""
    conn = get_db_connection()
    cur = conn.cursor()
    
    cur.execute("""
        SELECT filename, status, last_posted_at, post_count 
        FROM video_vault 
        ORDER BY added_at DESC
    """)
    
    videos = cur.fetchall()
    cur.close()
    conn.close()
    
    print(f"\n{'Filename':<40} {'Status':<12} {'Last Posted':<20} {'Posts'}")
    print("-" * 80)
    for v in videos:
        last_posted = v[2].strftime("%Y-%m-%d %H:%M") if v[2] else "Never"
        print(f"{v[0][:40]:<40} {v[1]:<12} {last_posted:<20} {v[3]}")
    
    return videos

def run_scheduler_daemon():
    """Long-running scheduler. It is safe to restart; queued items are not counted as posted."""
    print("Scheduler daemon started", flush=True)
    while True:
        try:
            run_scheduled_posts()
        except Exception as exc:
            print(f"Scheduler cycle failed: {exc}", flush=True)
        time.sleep(60)

if __name__ == "__main__":
    if len(sys.argv) > 1:
        if sys.argv[1] == "status":
            get_vault_status()
        elif sys.argv[1] == "scan":
            scan_vault_videos()
        elif sys.argv[1] == "post":
            run_scheduled_posts(force=True)
        elif sys.argv[1] == "daemon":
            run_scheduler_daemon()
    else:
        run_scheduled_posts()
