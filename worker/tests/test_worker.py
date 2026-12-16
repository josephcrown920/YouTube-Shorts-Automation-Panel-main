import base64
import os
import secrets
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
os.environ.setdefault("SHORTS_DATA_DIR", tempfile.mkdtemp(prefix="aurora-shorts-tests-"))

from fastapi import HTTPException
from worker import app as worker


class WorkerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        worker.DATA_DIR = Path(self.temp.name)
        worker.DB_PATH = worker.DATA_DIR / "test.sqlite3"
        worker.UPLOAD_DIR = worker.DATA_DIR / "uploads"
        worker.OUTPUT_DIR = worker.DATA_DIR / "processed"
        worker.TOKEN_ENCRYPTION_KEY = base64.urlsafe_b64encode(secrets.token_bytes(32)).decode().rstrip("=")
        worker.init_db()

    def tearDown(self):
        self.temp.cleanup()

    def test_credentials_are_encrypted_and_round_trip(self):
        payload = {"refresh_token": "do-not-log-this", "client_id": "client"}
        encrypted = worker.encrypt_credentials(payload)
        self.assertNotIn("do-not-log-this", encrypted)
        self.assertEqual(worker.decrypt_credentials(encrypted), payload)

    def test_claim_is_atomic_and_only_claims_approved_jobs(self):
        now = worker.now_iso()
        with worker.db() as conn:
            conn.execute(
                """INSERT INTO jobs(id,user_id,source_path,filename,title,status,created_at,updated_at)
                VALUES('waiting','user-a','/tmp/a.mp4','a.mp4','A','awaiting_approval',?,?)""",
                (now, now),
            )
            conn.execute(
                """INSERT INTO jobs(id,user_id,source_path,filename,title,status,created_at,updated_at)
                VALUES('approved','user-a','/tmp/b.mp4','b.mp4','B','queued',?,?)""",
                (now, now),
            )
        job = worker.claim_job()
        self.assertEqual(job["id"], "approved")
        with worker.db() as conn:
            state = conn.execute("SELECT status FROM jobs WHERE id='approved'").fetchone()["status"]
            waiting = conn.execute("SELECT status FROM jobs WHERE id='waiting'").fetchone()["status"]
        self.assertEqual(state, "processing")
        self.assertEqual(waiting, "awaiting_approval")

    def test_job_reads_are_tenant_scoped(self):
        now = worker.now_iso()
        with worker.db() as conn:
            conn.execute(
                """INSERT INTO jobs(id,user_id,source_path,filename,title,status,created_at,updated_at)
                VALUES('private-job','user-a','/tmp/a.mp4','a.mp4','A','awaiting_approval',?,?)""",
                (now, now),
            )
            row = conn.execute("SELECT * FROM jobs WHERE id=? AND user_id=?", ("private-job", "user-b")).fetchone()
        self.assertIsNone(row)

    def test_approval_requires_explicit_visibility_choice(self):
        self.assertEqual(worker.ApproveRequest().privacy, "private")
        with self.assertRaises(Exception):
            worker.ApproveRequest(privacy="friends")

    def test_restart_does_not_auto_republish_interrupted_job(self):
        now = worker.now_iso()
        source = worker.UPLOAD_DIR / "user-a" / "interrupted.mp4"
        output = worker.OUTPUT_DIR / "user-a" / "interrupted.mp4"
        source.parent.mkdir(parents=True, exist_ok=True)
        output.parent.mkdir(parents=True, exist_ok=True)
        source.write_bytes(b"source")
        output.write_bytes(b"processed")
        with worker.db() as conn:
            conn.execute(
                """INSERT INTO jobs(id,user_id,source_path,filename,title,status,created_at,updated_at)
                VALUES('interrupted','user-a',?,'interrupted.mp4','Short','processing',?,?)""",
                (str(source), now, now),
            )
        worker.recover_interrupted_jobs()
        with worker.db() as conn:
            row = conn.execute("SELECT status,error FROM jobs WHERE id='interrupted'").fetchone()
        self.assertEqual(row["status"], "failed")
        self.assertIn("Check YouTube", row["error"])
        self.assertTrue(source.exists())
        self.assertFalse(output.exists())

    def test_job_category_defaults_to_music(self):
        now = worker.now_iso()
        with worker.db() as conn:
            conn.execute(
                """INSERT INTO jobs(id,user_id,source_path,filename,title,status,created_at,updated_at)
                VALUES('category','user-a','/tmp/a.mp4','a.mp4','A','awaiting_approval',?,?)""",
                (now, now),
            )
            row = conn.execute("SELECT category_id FROM jobs WHERE id='category'").fetchone()
        self.assertEqual(row["category_id"], "10")


if __name__ == "__main__":
    unittest.main()
