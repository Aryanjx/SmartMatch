
import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[1] / "smartmatch.db"


def get_connection():
    connection = sqlite3.connect(DB_PATH)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    return connection


def init_db():
    with get_connection() as conn:
        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                google_id TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                picture TEXT,
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS resumes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                text TEXT NOT NULL,
                skills TEXT NOT NULL,
                experience_years REAL NOT NULL DEFAULT 0,
                education TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS jobs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                skills TEXT NOT NULL,
                min_experience REAL NOT NULL DEFAULT 0,
                education TEXT NOT NULL DEFAULT '',
                created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        """)

        # Add ownership columns to existing databases.
        resume_columns = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(resumes)")
        }

        job_columns = {
            row["name"]
            for row in conn.execute("PRAGMA table_info(jobs)")
        }

        if "user_id" not in resume_columns:
            conn.execute("""
                ALTER TABLE resumes
                ADD COLUMN user_id INTEGER REFERENCES users(id)
            """)

        if "user_id" not in job_columns:
            conn.execute("""
                ALTER TABLE jobs
                ADD COLUMN user_id INTEGER REFERENCES users(id)
            """)

        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_resumes_user
            ON resumes(user_id)
        """)

        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_jobs_user
            ON jobs(user_id)
        """)

        conn.commit()
