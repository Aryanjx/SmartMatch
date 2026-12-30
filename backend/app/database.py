import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parents[1] / "smartmatch.db"


def get_connection():
    conn = sqlite3.connect(DB_PATH, timeout=30)
    conn.row_factory = sqlite3.Row

    conn.execute("PRAGMA foreign_keys = ON")
    conn.execute("PRAGMA busy_timeout = 30000")

    return conn


def init_db():

    with get_connection() as conn:

        conn.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                google_id TEXT UNIQUE NOT NULL,
                email TEXT UNIQUE NOT NULL,
                name TEXT NOT NULL,
                picture TEXT,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS resumes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                filename TEXT NOT NULL,
                text TEXT NOT NULL,
                skills TEXT NOT NULL,
                experience_years REAL DEFAULT 0,
                education TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                user_id INTEGER REFERENCES users(id),
                parsed_json TEXT NOT NULL DEFAULT '{}'
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS jobs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                description TEXT NOT NULL,
                skills TEXT NOT NULL,
                min_experience REAL DEFAULT 0,
                education TEXT DEFAULT '',
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                user_id INTEGER REFERENCES users(id),
                source_url TEXT
            )
        """)

        conn.execute("""
            CREATE TABLE IF NOT EXISTS bookmarks (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                user_id INTEGER NOT NULL REFERENCES users(id),
                job_id INTEGER NOT NULL REFERENCES jobs(id)
                    ON DELETE CASCADE,
                created_at TEXT DEFAULT CURRENT_TIMESTAMP,
                UNIQUE(user_id, job_id)
            )
        """)

        # Migrate existing tables without deleting user data.

        migrations = {
            "resumes": {
                "user_id": "INTEGER REFERENCES users(id)",
                "parsed_json": "TEXT NOT NULL DEFAULT '{}'"
            },
            "jobs": {
                "user_id": "INTEGER REFERENCES users(id)",
                "source_url": "TEXT"
            }
        }

        for table, columns_to_add in migrations.items():

            existing_columns = {
                row["name"]
                for row in conn.execute(
                    f"PRAGMA table_info({table})"
                )
            }

            for column, definition in columns_to_add.items():

                if column not in existing_columns:
                    conn.execute(
                        f"ALTER TABLE {table} "
                        f"ADD COLUMN {column} {definition}"
                    )

        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_resumes_user
            ON resumes(user_id)
        """)

        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_jobs_user
            ON jobs(user_id)
        """)

        conn.execute("""
            CREATE INDEX IF NOT EXISTS idx_bookmarks_user
            ON bookmarks(user_id)
        """)

        conn.commit()