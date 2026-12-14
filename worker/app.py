import asyncio
import base64
import hashlib
import json
import os
import secrets
import shutil
import sqlite3
import subprocess
import time
import uuid
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Any

import jwt
import requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, Request, UploadFile
from fastapi.responses import JSONResponse, RedirectResponse
from fastapi.middleware.cors import CORSMiddleware
from google.auth.transport.requests import Request as GoogleRequest
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.http import MediaFileUpload
from google_auth_oauthlib.flow import Flow
from jwt import PyJWKClient
from pydantic import BaseModel, Field

DATA_DIR = Path(os.getenv("SHORTS_DATA_DIR", "/data")).resolve()
UPLOAD_DIR = DATA_DIR / "uploads"
OUTPUT_DIR = DATA_DIR / "processed"
DB_PATH = DATA_DIR / "shorts.sqlite3"
MAX_UPLOAD_BYTES = int(os.getenv("SHORTS_MAX_UPLOAD_BYTES", str(500 * 1024 * 1024)))
ALLOWED_EXTENSIONS = {".mp4", ".mov", ".m4v", ".mkv", ".webm"}
SCOPES = [
    "https://www.googleapis.com/auth/youtube.upload",
    "https://www.googleapis.com/auth/youtube.readonly",
]
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_JWT_SECRET = os.getenv("SUPABASE_JWT_SECRET", "")
SERVICE_TOKEN = os.getenv("AURORA_SHORTS_SERVICE_TOKEN", "")
TOKEN_ENCRYPTION_KEY = os.getenv("SHORTS_TOKEN_ENCRYPTION_KEY", "")
GOOGLE_CLIENT_JSON = os.getenv("GOOGLE_CLIENT_JSON", "")
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "")
AURORA_RETURN_URL = os.getenv("AURORA_SHORTS_RETURN_URL", "")
SCHEDULER_TIMEZONE = os.getenv("SCHEDULER_TIMEZONE", "Africa/Lagos")
ALLOWED_ORIGINS = [value.strip() for value in os.getenv("AURORA_ALLOWED_ORIGINS", "https://aurora-performance-studio.lovable.app,https://auroraperformancestudio.com").split(",") if value.strip()]
JWKS_CLIENT = PyJWKClient(f"{SUPABASE_URL}/auth/v1/.well-known/jwks.json") if SUPABASE_URL else None

for folder in (DATA_DIR, UPLOAD_DIR, OUTPUT_DIR):
    folder.mkdir(parents=True, exist_ok=True)

@contextmanager
def db():
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

def init_db() -> None:
    with db() as conn:
        conn.executescript("""
        CREATE TABLE IF NOT EXISTS oauth_states (
          state TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires_at REAL NOT NULL
        );
        CREATE TABLE IF NOT EXISTS youtube_accounts (
          user_id TEXT PRIMARY KEY, encrypted_credentials TEXT NOT NULL,
          channel_id TEXT, channel_title TEXT, updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS jobs (
          id TEXT PRIMARY KEY, user_id TEXT NOT NULL, source_path TEXT NOT NULL,
          output_path TEXT, filename TEXT NOT NULL, title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '', privacy TEXT NOT NULL DEFAULT 'private',
          status TEXT NOT NULL, scheduled_for TEXT, youtube_id TEXT, error TEXT,
          created_at TEXT NOT NULL, updated_at TEXT NOT NULL, approved_at TEXT, content_sha256 TEXT,
          category_id TEXT NOT NULL DEFAULT '10'
        );
        """)
        columns = {row["name"] for row in conn.execute("PRAGMA table_info(jobs)").fetchall()}
        if "content_sha256" not in columns:
            conn.execute("ALTER TABLE jobs ADD COLUMN content_sha256 TEXT")
        if "category_id" not in columns:
            conn.execute("ALTER TABLE jobs ADD COLUMN category_id TEXT NOT NULL DEFAULT '10'")
        conn.executescript("""
        CREATE INDEX IF NOT EXISTS jobs_user_created ON jobs(user_id, created_at DESC);
        CREATE INDEX IF NOT EXISTS jobs_queue ON jobs(status, scheduled_for, created_at);
        """)

def encrypt_credentials(value: dict[str, Any]) -> str:
    if not TOKEN_ENCRYPTION_KEY:
        raise RuntimeError("SHORTS_TOKEN_ENCRYPTION_KEY is not configured")
    key = base64.urlsafe_b64decode(TOKEN_ENCRYPTION_KEY + "=" * (-len(TOKEN_ENCRYPTION_KEY) % 4))
    if len(key) != 32:
        raise RuntimeError("SHORTS_TOKEN_ENCRYPTION_KEY must decode to 32 bytes")
    nonce = secrets.token_bytes(12)
    ciphertext = AESGCM(key).encrypt(nonce, json.dumps(value).encode(), None)
    return base64.urlsafe_b64encode(nonce + ciphertext).decode()

def decrypt_credentials(value: str) -> dict[str, Any]:
    key = base64.urlsafe_b64decode(TOKEN_ENCRYPTION_KEY + "=" * (-len(TOKEN_ENCRYPTION_KEY) % 4))
    raw = base64.urlsafe_b64decode(value)
    return json.loads(AESGCM(key).decrypt(raw[:12], raw[12:], None))

def require_user(
    request: Request,
    authorization: str | None = Header(default=None),
    service_token: str | None = Header(default=None, alias="x-aurora-service-token"),
) -> str:
    if service_token:
        if not SERVICE_TOKEN or not secrets.compare_digest(service_token, SERVICE_TOKEN):
            raise HTTPException(401, "Invalid Aurora service credential")
    else:
        origin = request.headers.get("origin")
        if origin and origin not in ALLOWED_ORIGINS:
            raise HTTPException(403, "Origin is not allowed to access the Shorts worker")
    if not SUPABASE_URL or not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Aurora sign-in required")
    token = authorization[7:]
    try:
        algorithm = jwt.get_unverified_header(token).get("alg")
        if algorithm == "HS256":
            if not SUPABASE_JWT_SECRET:
                raise ValueError("Legacy Supabase JWT secret is not configured")
            signing_key = SUPABASE_JWT_SECRET
        elif algorithm in ("ES256", "RS256"):
            if not JWKS_CLIENT:
                raise ValueError("Supabase JWKS URL is not configured")
            signing_key = JWKS_CLIENT.get_signing_key_from_jwt(token).key
        else:
            raise ValueError("Unsupported Supabase JWT algorithm")
        claims = jwt.decode(
            token, signing_key, algorithms=[algorithm],
            audience="authenticated",
            issuer=f"{SUPABASE_URL}/auth/v1",
            options={"require": ["sub", "exp", "iss", "aud"]},
        )
        return str(claims["sub"])
    except Exception as exc:
        raise HTTPException(401, "Aurora session is invalid or expired") from exc

def require_oauth_config() -> dict[str, Any]:
    if not GOOGLE_CLIENT_JSON or not GOOGLE_REDIRECT_URI:
        raise HTTPException(503, "Google OAuth is not configured on the Shorts worker")
    try:
        config = json.loads(GOOGLE_CLIENT_JSON)
        client = config.get("web") or config.get("installed")
        if not client or not client.get("client_id") or not client.get("client_secret"):
            raise ValueError("Missing OAuth client fields")
        return config
    except Exception as exc:
        raise HTTPException(503, "Google OAuth client configuration is invalid") from exc

def flow_for(config: dict[str, Any], state: str | None = None) -> Flow:
    flow = Flow.from_client_config(config, scopes=SCOPES, state=state)
    flow.redirect_uri = GOOGLE_REDIRECT_URI
    return flow

def save_credentials(user_id: str, credentials: Credentials) -> None:
    payload = json.loads(credentials.to_json())
    encrypted = encrypt_credentials(payload)
    with db() as conn:
        conn.execute(
            """INSERT INTO youtube_accounts(user_id, encrypted_credentials, updated_at)
            VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET
            encrypted_credentials=excluded.encrypted_credentials, updated_at=excluded.updated_at""",
            (user_id, encrypted, datetime.now(timezone.utc).isoformat()),
        )

def get_credentials(user_id: str) -> Credentials | None:
    with db() as conn:
        row = conn.execute("SELECT encrypted_credentials FROM youtube_accounts WHERE user_id=?", (user_id,)).fetchone()
    if not row:
        return None
    credentials = Credentials.from_authorized_user_info(decrypt_credentials(row["encrypted_credentials"]), SCOPES)
    if credentials.expired and credentials.refresh_token:
        credentials.refresh(GoogleRequest())
        save_credentials(user_id, credentials)
    if not credentials.valid:
        return None
    return credentials

def youtube_client(user_id: str):
    credentials = get_credentials(user_id)
    if not credentials:
        raise HTTPException(409, "Connect your YouTube channel first")
    return build("youtube", "v3", credentials=credentials, cache_discovery=False)

def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()

def public_job(row: sqlite3.Row) -> dict[str, Any]:
    return {key: row[key] for key in (
        "id", "filename", "title", "description", "privacy", "status",
        "scheduled_for", "youtube_id", "error", "created_at", "updated_at", "category_id"
    )}

def process_and_publish(job: dict[str, Any]) -> None:
    job_id, user_id = job["id"], job["user_id"]
    source = Path(job["source_path"])
    output = OUTPUT_DIR / user_id / f"{job_id}.mp4"
    output.parent.mkdir(parents=True, exist_ok=True)
    try:
        if not source.is_file() or source.stat().st_size <= 0:
            raise RuntimeError("Source video is missing or empty")
        cmd = [
            "ffmpeg", "-y", "-i", str(source), "-t", "180",
            "-vf", "scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920",
            "-r", "30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "23",
            "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(output),
        ]
        subprocess.run(cmd, check=True, capture_output=True, timeout=1800)
        yt = youtube_client(user_id)
        request = yt.videos().insert(
            part="snippet,status",
            body={
                "snippet": {"title": job["title"][:100], "description": job["description"][:5000], "categoryId": job.get("category_id") or "10"},
                "status": {"privacyStatus": job["privacy"]},
            },
            media_body=MediaFileUpload(str(output), mimetype="video/mp4", resumable=True, chunksize=8 * 1024 * 1024),
        )
        response = request.execute()
        video_id = response.get("id")
        if not video_id:
            raise RuntimeError("YouTube did not return a video ID")
        with db() as conn:
            conn.execute("UPDATE jobs SET status='published', youtube_id=?, error=NULL, output_path=NULL, updated_at=? WHERE id=? AND status='processing'",
                         (video_id, now_iso(), job_id))
    except Exception as exc:
        with db() as conn:
            conn.execute("UPDATE jobs SET status='failed', error=?, updated_at=? WHERE id=? AND status='processing'",
                         (str(exc)[:1000], now_iso(), job_id))
    finally:
        # Keep failed source files so a retry can be approved; remove only after success.
        with db() as conn:
            result = conn.execute("SELECT status FROM jobs WHERE id=?", (job_id,)).fetchone()
        if result and result["status"] in ("published", "failed"):
            output.unlink(missing_ok=True)
            try:
                output.parent.rmdir()
            except OSError:
                pass
        if result and result["status"] == "published":
            source.unlink(missing_ok=True)

def claim_job() -> dict[str, Any] | None:
    with db() as conn:
        conn.execute("BEGIN IMMEDIATE")
        row = conn.execute(
            """SELECT * FROM jobs WHERE status='queued'
            AND (scheduled_for IS NULL OR scheduled_for <= ?)
            ORDER BY COALESCE(scheduled_for, created_at), created_at LIMIT 1""",
            (now_iso(),),
        ).fetchone()
        if not row:
            return None
        changed = conn.execute("UPDATE jobs SET status='processing', updated_at=? WHERE id=? AND status='queued'",
                               (now_iso(), row["id"])).rowcount
        if changed != 1:
            return None
        return dict(row)

async def worker_loop() -> None:
    while True:
        try:
            job = claim_job()
            if job:
                await asyncio.to_thread(process_and_publish, job)
                continue
        except Exception as exc:
            print(f"Shorts worker cycle error: {exc}", flush=True)
        await asyncio.sleep(3)

def recover_interrupted_jobs() -> None:
    # Never auto-requeue a publish interrupted mid-request: YouTube may already have accepted it.
    # Mark it failed for manual channel verification before the owner explicitly retries.
    with db() as conn:
        interrupted = conn.execute("SELECT id,user_id FROM jobs WHERE status='processing'").fetchall()
        conn.execute("UPDATE jobs SET status='failed', error='Worker restarted during publishing. Check YouTube before retrying to avoid a duplicate.', updated_at=? WHERE status='processing'",
                     (now_iso(),))
    for row in interrupted:
        output = OUTPUT_DIR / row["user_id"] / f"{row['id']}.mp4"
        output.unlink(missing_ok=True)
        try:
            output.parent.rmdir()
        except OSError:
            pass


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    recover_interrupted_jobs()
    task = asyncio.create_task(worker_loop())
    yield
    task.cancel()
    try:
        await task
    except asyncio.CancelledError:
        pass

class UploadBodyTooLarge(Exception):
    pass


class UploadSizeLimitMiddleware:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http" or scope.get("path") != "/v1/uploads" or scope.get("method") != "POST":
            await self.app(scope, receive, send)
            return
        headers = {key.decode().lower(): value.decode() for key, value in scope.get("headers", [])}
        max_body = MAX_UPLOAD_BYTES + 1024 * 1024
        try:
            if int(headers.get("content-length", "0")) > max_body:
                response = JSONResponse({"error": "Video exceeds the configured upload limit"}, status_code=413)
                await response(scope, receive, send)
                return
        except ValueError:
            pass
        received = 0

        async def limited_receive():
            nonlocal received
            message = await receive()
            if message["type"] == "http.request":
                received += len(message.get("body", b""))
                if received > max_body:
                    raise UploadBodyTooLarge()
            return message

        try:
            await self.app(scope, limited_receive, send)
        except UploadBodyTooLarge:
            response = JSONResponse({"error": "Video exceeds the configured upload limit"}, status_code=413)
            await response(scope, receive, send)


app = FastAPI(title="Aurora YouTube Shorts Worker", version="1.0.0", lifespan=lifespan)
app.add_middleware(UploadSizeLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "x-aurora-service-token"],
)

@app.exception_handler(HTTPException)
async def http_error_handler(request, exc: HTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": str(exc.detail)},
        headers=exc.headers,
    )

class ApproveRequest(BaseModel):
    privacy: str = Field(default="private", pattern="^(private|unlisted|public)$")
    scheduled_for: datetime | None = None

class RetryRequest(BaseModel):
    confirm: bool = True

@app.get("/health")
def health():
    return {"ok": True, "service": "aurora-youtube-shorts-worker"}

@app.get("/v1/status")
def status(user_id: str = Depends(require_user)):
    with db() as conn:
        account = conn.execute("SELECT channel_id, channel_title FROM youtube_accounts WHERE user_id=?", (user_id,)).fetchone()
        counts = conn.execute("SELECT status, COUNT(*) AS count FROM jobs WHERE user_id=? GROUP BY status", (user_id,)).fetchall()
    by_status = {row["status"]: row["count"] for row in counts}
    return {
        "ok": True, "connected": bool(account), "channel": ({"id": account["channel_id"], "title": account["channel_title"]} if account else None),
        "queue": {"queued": by_status.get("queued", 0) + by_status.get("awaiting_approval", 0),
                  "processing": by_status.get("processing", 0), "failed": by_status.get("failed", 0),
                  "published": by_status.get("published", 0)},
        "scheduler": {"enabled": True, "timezone": SCHEDULER_TIMEZONE, "nextRunAt": None},
    }

@app.post("/v1/oauth/start")
def oauth_start(user_id: str = Depends(require_user)):
    config = require_oauth_config()
    state = secrets.token_urlsafe(32)
    with db() as conn:
        conn.execute("INSERT INTO oauth_states(state,user_id,expires_at) VALUES(?,?,?)",
                     (state, user_id, time.time() + 600))
    flow = flow_for(config, state)
    authorization_url, _ = flow.authorization_url(
        access_type="offline", include_granted_scopes="true", prompt="consent"
    )
    return {"authorizationUrl": authorization_url}

@app.get("/oauth/callback")
def oauth_callback(code: str, state: str):
    with db() as conn:
        row = conn.execute("SELECT user_id, expires_at FROM oauth_states WHERE state=?", (state,)).fetchone()
        conn.execute("DELETE FROM oauth_states WHERE state=?", (state,))
    if not row or row["expires_at"] < time.time():
        raise HTTPException(400, "OAuth state is invalid or expired. Restart the connection flow.")
    config = require_oauth_config()
    flow = flow_for(config, state)
    try:
        flow.fetch_token(code=code)
        credentials = flow.credentials
        user_id = row["user_id"]
        save_credentials(user_id, credentials)
        yt = build("youtube", "v3", credentials=credentials, cache_discovery=False)
        channels = yt.channels().list(part="snippet", mine=True).execute().get("items", [])
        if channels:
            channel = channels[0]
            with db() as conn:
                conn.execute("UPDATE youtube_accounts SET channel_id=?, channel_title=?, updated_at=? WHERE user_id=?",
                             (channel["id"], channel["snippet"]["title"], now_iso(), user_id))
        if AURORA_RETURN_URL:
            return RedirectResponse(AURORA_RETURN_URL.rstrip("/") + "/?shorts_connected=1", status_code=303)
        return {"ok": True, "message": "YouTube channel connected"}
    except Exception as exc:
        raise HTTPException(400, "Google authorization failed. Restart the connection flow.") from exc

@app.post("/v1/uploads")
async def upload_video(
    file: UploadFile = File(...),
    title: str = Form(..., min_length=1, max_length=100),
    description: str = Form(default="", max_length=5000),
    category_id: str = Form(default="10", min_length=1, max_length=3),
    user_id: str = Depends(require_user),
):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(415, "Upload an MP4, MOV, M4V, MKV or WebM video")
    clean_title = title.strip()
    if not clean_title:
        raise HTTPException(400, "A non-empty YouTube title is required")
    if not category_id.isdigit():
        raise HTTPException(400, "YouTube category ID must be numeric")
    job_id = str(uuid.uuid4())
    user_dir = UPLOAD_DIR / user_id
    user_dir.mkdir(parents=True, exist_ok=True)
    destination = user_dir / f"{job_id}{suffix}"
    total = 0
    digest = hashlib.sha256()
    try:
        with destination.open("wb") as target:
            while chunk := await file.read(1024 * 1024):
                total += len(chunk)
                if total > MAX_UPLOAD_BYTES:
                    raise HTTPException(413, "Video exceeds the configured upload limit")
                digest.update(chunk)
                target.write(chunk)
        if total == 0:
            raise HTTPException(400, "Video file is empty")
        content_hash = digest.hexdigest()
        with db() as conn:
            duplicate = conn.execute(
                """SELECT id FROM jobs WHERE user_id=? AND content_sha256=?
                AND status IN ('awaiting_approval','queued','processing','published')
                AND created_at >= ? LIMIT 1""",
                (user_id, content_hash, (datetime.now(timezone.utc) - timedelta(days=14)).isoformat()),
            ).fetchone()
            if duplicate:
                raise HTTPException(409, "This video was already queued or published in the last 14 days")
            conn.execute(
                """INSERT INTO jobs(id,user_id,source_path,filename,title,description,privacy,status,created_at,updated_at,content_sha256,category_id)
                VALUES(?,?,?,?,?,?, 'private','awaiting_approval',?,?,?,?)""",
                (job_id, user_id, str(destination), Path(file.filename or "video").name, clean_title, description.strip(), now_iso(), now_iso(), content_hash, category_id),
            )
        return {"jobId": job_id, "status": "awaiting_approval", "filename": Path(file.filename or "video").name}
    except Exception:
        destination.unlink(missing_ok=True)
        raise
    finally:
        await file.close()

@app.get("/v1/jobs")
def list_jobs(user_id: str = Depends(require_user)):
    with db() as conn:
        rows = conn.execute("SELECT * FROM jobs WHERE user_id=? ORDER BY created_at DESC LIMIT 100", (user_id,)).fetchall()
    return {"jobs": [public_job(row) for row in rows]}

@app.post("/v1/jobs/{job_id}/approve")
def approve_job(job_id: str, body: ApproveRequest, user_id: str = Depends(require_user)):
    if body.scheduled_for and body.scheduled_for.tzinfo is None:
        raise HTTPException(400, "Scheduled time must include a timezone")
    scheduled = body.scheduled_for.astimezone(timezone.utc).isoformat() if body.scheduled_for else None
    with db() as conn:
        row = conn.execute("SELECT id,status FROM jobs WHERE id=? AND user_id=?", (job_id, user_id)).fetchone()
        if not row:
            raise HTTPException(404, "Short not found")
        if row["status"] != "awaiting_approval":
            raise HTTPException(409, "This Short is not awaiting approval")
        conn.execute("UPDATE jobs SET status='queued', privacy=?, scheduled_for=?, approved_at=?, updated_at=? WHERE id=?",
                     (body.privacy, scheduled, now_iso(), now_iso(), job_id))
    return {"ok": True, "jobId": job_id, "status": "queued", "privacy": body.privacy, "scheduledFor": scheduled}

@app.post("/v1/jobs/{job_id}/retry")
def retry_job(job_id: str, body: RetryRequest, user_id: str = Depends(require_user)):
    if not body.confirm:
        raise HTTPException(400, "Retry confirmation required")
    with db() as conn:
        changed = conn.execute("UPDATE jobs SET status='awaiting_approval', error=NULL, scheduled_for=NULL, updated_at=? WHERE id=? AND user_id=? AND status='failed'",
                               (now_iso(), job_id, user_id)).rowcount
    if not changed:
        raise HTTPException(404, "Failed Short not found")
    return {"ok": True, "jobId": job_id, "status": "awaiting_approval"}

@app.delete("/v1/jobs/{job_id}")
def delete_job(job_id: str, user_id: str = Depends(require_user)):
    with db() as conn:
        row = conn.execute("SELECT source_path,status FROM jobs WHERE id=? AND user_id=?", (job_id, user_id)).fetchone()
        if not row:
            raise HTTPException(404, "Short not found")
        if row["status"] in ("processing", "published"):
            raise HTTPException(409, "Processing or published Shorts cannot be deleted")
        conn.execute("DELETE FROM jobs WHERE id=? AND user_id=?", (job_id, user_id))
    Path(row["source_path"]).unlink(missing_ok=True)
    return {"ok": True}

@app.post("/v1/youtube/disconnect")
def disconnect(user_id: str = Depends(require_user)):
    with db() as conn:
        conn.execute("DELETE FROM youtube_accounts WHERE user_id=?", (user_id,))
        conn.execute("UPDATE jobs SET status='awaiting_approval', error='YouTube channel disconnected', updated_at=? WHERE user_id=? AND status='queued'",
                     (now_iso(), user_id))
    return {"ok": True}

@app.get("/v1/analytics")
def analytics(user_id: str = Depends(require_user)):
    yt = youtube_client(user_id)
    with db() as conn:
        ids = [row["youtube_id"] for row in conn.execute("SELECT youtube_id FROM jobs WHERE user_id=? AND status='published' AND youtube_id IS NOT NULL ORDER BY created_at DESC LIMIT 50", (user_id,)).fetchall()]
    if not ids:
        return {"videos": [], "totals": {"views": 0, "likes": 0, "comments": 0}}
    videos = yt.videos().list(part="snippet,statistics", id=",".join(ids[:50])).execute().get("items", [])
    result = [{"id": item["id"], "title": item["snippet"]["title"], "publishedAt": item["snippet"].get("publishedAt"),
               "views": int(item["statistics"].get("viewCount", 0)), "likes": int(item["statistics"].get("likeCount", 0)),
               "comments": int(item["statistics"].get("commentCount", 0))} for item in videos]
    return {"videos": result, "totals": {key: sum(v[key] for v in result) for key in ("views", "likes", "comments")}}
