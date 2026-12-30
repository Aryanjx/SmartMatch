import json
import os

import fitz

from dotenv import load_dotenv

from fastapi import (
    FastAPI,
    UploadFile,
    File,
    HTTPException,
    Request
)

from fastapi.middleware.cors import CORSMiddleware

from pydantic import BaseModel

from starlette.middleware.sessions import SessionMiddleware

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from .database import get_connection, init_db
from .analyzer import extract_skills

from .services.resume_parser import parse_resume
from .services.matching_engine import calculate_match
from .services.job_extractor import extract_job_from_url
from .services.recommendation_engine import recommend_jobs
from .services.skill_gap_analyzer import analyze_skill_gaps
from .services.resume_assistant import suggest_resume_improvements

from .schemas.analysis import (
    JobCreate,
    JobUrlRequest,
    BookmarkRequest
)


load_dotenv()

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
SESSION_SECRET = os.getenv("SESSION_SECRET", "")

FRONTEND_ORIGIN = os.getenv(
    "FRONTEND_ORIGIN",
    "http://localhost:5173"
)

if not GOOGLE_CLIENT_ID or not SESSION_SECRET:
    raise RuntimeError(
        "GOOGLE_CLIENT_ID and SESSION_SECRET "
        "must be configured in backend/.env"
    )


app = FastAPI(
    title="SmartMatch API",
    version="4.0.0"
)


app.add_middleware(
    SessionMiddleware,
    secret_key=SESSION_SECRET,
    session_cookie="smartmatch_session",
    max_age=604800,
    same_site="lax",
    https_only=os.getenv(
        "COOKIE_SECURE",
        "false"
    ).lower() == "true"
)


app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_ORIGIN,
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)


@app.on_event("startup")
def startup():
    init_db()


class GoogleLogin(BaseModel):
    credential: str


# -----------------------------
# Authentication
# -----------------------------

def get_current_user(request: Request):

    user_id = request.session.get("user_id")

    if not user_id:
        raise HTTPException(
            401,
            "Please sign in with Google."
        )

    with get_connection() as conn:

        row = conn.execute(
            """
            SELECT id, google_id, email, name, picture
            FROM users
            WHERE id=?
            """,
            (user_id,)
        ).fetchone()

    if not row:

        request.session.clear()

        raise HTTPException(
            401,
            "Session expired. Please sign in again."
        )

    return dict(row)


def resume_dict(row):

    item = dict(row)

    item["skills"] = json.loads(
        item.get("skills") or "[]"
    )

    item["parsed"] = json.loads(
        item.pop("parsed_json", "{}") or "{}"
    )

    return item


def job_dict(row):

    item = dict(row)

    item["skills"] = json.loads(
        item.get("skills") or "[]"
    )

    return item


def owned_resume(conn, resume_id, user_id):

    row = conn.execute(
        """
        SELECT *
        FROM resumes
        WHERE id=? AND user_id=?
        """,
        (resume_id, user_id)
    ).fetchone()

    if not row:
        raise HTTPException(404, "Resume not found.")

    return resume_dict(row)


def owned_job(conn, job_id, user_id):

    row = conn.execute(
        """
        SELECT *
        FROM jobs
        WHERE id=? AND user_id=?
        """,
        (job_id, user_id)
    ).fetchone()

    if not row:
        raise HTTPException(404, "Job not found.")

    return job_dict(row)


@app.get("/")
def home():
    return {"message": "SmartMatch API is running"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}


@app.post("/api/auth/google")
def google_login(
    data: GoogleLogin,
    request: Request
):

    try:

        info = id_token.verify_oauth2_token(
            data.credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID
        )

    except Exception:

        raise HTTPException(
            401,
            "Google token verification failed."
        )

    if not info.get("email_verified"):

        raise HTTPException(
            403,
            "Your Google email is not verified."
        )

    google_id = info.get("sub")
    email = info.get("email")

    if not google_id or not email:

        raise HTTPException(
            400,
            "Google account information is incomplete."
        )

    name = info.get(
        "name",
        email.split("@")[0]
    )

    picture = info.get("picture")

    with get_connection() as conn:

        user = conn.execute(
            "SELECT * FROM users WHERE google_id=?",
            (google_id,)
        ).fetchone()

        if user:

            user_id = user["id"]

            conn.execute(
                """
                UPDATE users
                SET name=?, email=?, picture=?
                WHERE id=?
                """,
                (name, email, picture, user_id)
            )

        else:

            existing = conn.execute(
                "SELECT id FROM users WHERE email=?",
                (email,)
            ).fetchone()

            if existing:

                raise HTTPException(
                    409,
                    "Email already associated with another account."
                )

            cursor = conn.execute(
                """
                INSERT INTO users(
                    google_id,
                    email,
                    name,
                    picture
                )
                VALUES (?, ?, ?, ?)
                """,
                (google_id, email, name, picture)
            )

            user_id = cursor.lastrowid

        conn.commit()

    request.session.clear()
    request.session["user_id"] = user_id

    return {
        "message": "Login successful.",
        "user": {
            "id": user_id,
            "email": email,
            "name": name,
            "picture": picture
        }
    }


@app.get("/api/auth/me")
def auth_me(request: Request):

    return {
        "user": get_current_user(request)
    }


@app.post("/api/auth/logout")
def logout(request: Request):

    request.session.clear()

    return {
        "message": "Logged out successfully."
    }


@app.get("/api/dashboard")
def dashboard(request: Request):

    user = get_current_user(request)

    with get_connection() as conn:

        resumes = conn.execute(
            """
            SELECT COUNT(*) n
            FROM resumes
            WHERE user_id=?
            """,
            (user["id"],)
        ).fetchone()["n"]

        jobs = conn.execute(
            """
            SELECT COUNT(*) n
            FROM jobs
            WHERE user_id=?
            """,
            (user["id"],)
        ).fetchone()["n"]

    return {
        "total_resumes": resumes,
        "total_jobs": jobs
    }


# -----------------------------
# Resume management
# -----------------------------

@app.get("/api/resumes")
def list_resumes(request: Request):

    user = get_current_user(request)

    with get_connection() as conn:

        rows = conn.execute(
            """
            SELECT
                id,
                filename,
                skills,
                experience_years,
                education,
                created_at,
                parsed_json
            FROM resumes
            WHERE user_id=?
            ORDER BY id DESC
            """,
            (user["id"],)
        ).fetchall()

    return [
        resume_dict(row)
        for row in rows
    ]


@app.post("/api/resumes")
async def upload_resume(
    request: Request,
    file: UploadFile = File(...)
):

    user = get_current_user(request)

    if (
        not file.filename
        or not file.filename.lower().endswith(".pdf")
    ):
        raise HTTPException(
            400,
            "Only PDF files are supported."
        )

    content = await file.read()

    if len(content) > 10 * 1024 * 1024:

        raise HTTPException(
            413,
            "PDF must be 10 MB or smaller."
        )

    try:

        with fitz.open(
            stream=content,
            filetype="pdf"
        ) as pdf:

            text = "\n".join(
                page.get_text()
                for page in pdf
            )

    except Exception:

        raise HTTPException(
            400,
            "Unable to read this PDF."
        )

    if not text.strip():

        raise HTTPException(
            422,
            "No selectable text found. Scanned PDFs need OCR."
        )

    parsed = parse_resume(text)

    with get_connection() as conn:

        cursor = conn.execute(
            """
            INSERT INTO resumes(
                filename,
                text,
                skills,
                experience_years,
                education,
                user_id,
                parsed_json
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                file.filename,
                text,
                json.dumps(parsed["skills"]),
                parsed["experience_years"],
                parsed["education"],
                user["id"],
                json.dumps(parsed)
            )
        )

        resume_id = cursor.lastrowid

        conn.commit()

    return {
        "id": resume_id,
        "filename": file.filename,
        **parsed,
        "message": "Resume uploaded successfully."
    }


@app.get("/api/resumes/{resume_id}")
def get_resume(
    resume_id: int,
    request: Request
):

    user = get_current_user(request)

    with get_connection() as conn:

        resume = owned_resume(
            conn,
            resume_id,
            user["id"]
        )

    resume.pop("text", None)

    return resume


@app.delete("/api/resumes/{resume_id}")
def delete_resume(
    resume_id: int,
    request: Request
):

    user = get_current_user(request)

    with get_connection() as conn:

        cursor = conn.execute(
            """
            DELETE FROM resumes
            WHERE id=? AND user_id=?
            """,
            (resume_id, user["id"])
        )

        conn.commit()

    if not cursor.rowcount:
        raise HTTPException(404, "Resume not found.")

    return {"message": "Resume deleted."}


# -----------------------------
# Job management
# -----------------------------

@app.post("/api/jobs/extract-url")
def extract_job_url(
    data: JobUrlRequest,
    request: Request
):

    get_current_user(request)

    return extract_job_from_url(data.url)


@app.get("/api/jobs")
def list_jobs(request: Request):

    user = get_current_user(request)

    with get_connection() as conn:

        rows = conn.execute(
            """
            SELECT *
            FROM jobs
            WHERE user_id=?
            ORDER BY id DESC
            """,
            (user["id"],)
        ).fetchall()

        bookmarked = {
            row["job_id"]
            for row in conn.execute(
                """
                SELECT job_id
                FROM bookmarks
                WHERE user_id=?
                """,
                (user["id"],)
            )
        }

    result = [
        job_dict(row)
        for row in rows
    ]

    for job in result:

        job.pop("description", None)

        job["bookmarked"] = (
            job["id"] in bookmarked
        )

    return result


@app.post("/api/jobs")
def create_job(
    job: JobCreate,
    request: Request
):

    user = get_current_user(request)

    skills = extract_skills(
        job.description
    )

    with get_connection() as conn:

        cursor = conn.execute(
            """
            INSERT INTO jobs(
                title,
                description,
                skills,
                min_experience,
                education,
                user_id,
                source_url
            )
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """,
            (
                job.title.strip(),
                job.description.strip(),
                json.dumps(skills),
                job.min_experience,
                job.education.strip(),
                user["id"],
                job.source_url
            )
        )

        job_id = cursor.lastrowid

        conn.commit()

    return {
        "id": job_id,
        "title": job.title.strip(),
        "skills": skills,
        "source_url": job.source_url
    }


@app.delete("/api/jobs/{job_id}")
def delete_job(
    job_id: int,
    request: Request
):

    user = get_current_user(request)

    with get_connection() as conn:

        cursor = conn.execute(
            """
            DELETE FROM jobs
            WHERE id=? AND user_id=?
            """,
            (job_id, user["id"])
        )

        conn.commit()

    if not cursor.rowcount:
        raise HTTPException(404, "Job not found.")

    return {"message": "Job deleted."}


# -----------------------------
# Feature 1 + 2
# Hybrid matching and explainability
# -----------------------------

@app.get("/api/jobs/{job_id}/matches")
def get_matches(
    job_id: int,
    request: Request
):

    user = get_current_user(request)

    with get_connection() as conn:

        job = owned_job(
            conn,
            job_id,
            user["id"]
        )

        rows = conn.execute(
            """
            SELECT *
            FROM resumes
            WHERE user_id=?
            ORDER BY id DESC
            """,
            (user["id"],)
        ).fetchall()

    matches = [
        calculate_match(
            resume_dict(row),
            job
        )
        for row in rows
    ]

    matches.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return {
        "job": {
            "id": job["id"],
            "title": job["title"],
            "skills": job["skills"]
        },
        "matches": matches
    }


# -----------------------------
# Feature 5
# Personalized recommendations
# -----------------------------

@app.get("/api/resumes/{resume_id}/recommendations")
def recommendations(
    resume_id: int,
    request: Request,
    limit: int = 10,
    min_score: float = 0
):

    user = get_current_user(request)

    if not 1 <= limit <= 50:
        raise HTTPException(400, "Invalid limit.")

    if not 0 <= min_score <= 100:
        raise HTTPException(400, "Invalid minimum score.")

    with get_connection() as conn:

        resume = owned_resume(
            conn,
            resume_id,
            user["id"]
        )

        jobs = [
            job_dict(row)
            for row in conn.execute(
                """
                SELECT *
                FROM jobs
                WHERE user_id=?
                """,
                (user["id"],)
            ).fetchall()
        ]

        bookmarks = {
            row["job_id"]
            for row in conn.execute(
                """
                SELECT job_id
                FROM bookmarks
                WHERE user_id=?
                """,
                (user["id"],)
            )
        }

    result = recommend_jobs(
        resume,
        jobs,
        limit,
        min_score
    )

    for item in result:

        item["bookmarked"] = (
            item["job_id"] in bookmarks
        )

    return {
        "resume_id": resume_id,
        "recommendations": result
    }


# -----------------------------
# Feature 6
# Skill-gap analysis
# -----------------------------

@app.get("/api/resumes/{resume_id}/skill-gaps")
def skill_gaps(
    resume_id: int,
    request: Request
):

    user = get_current_user(request)

    with get_connection() as conn:

        resume = owned_resume(
            conn,
            resume_id,
            user["id"]
        )

        jobs = [
            job_dict(row)
            for row in conn.execute(
                """
                SELECT *
                FROM jobs
                WHERE user_id=?
                """,
                (user["id"],)
            ).fetchall()
        ]

    return analyze_skill_gaps(
        resume,
        jobs
    )


# -----------------------------
# Feature 7
# Resume improvement assistant
# -----------------------------

@app.post(
    "/api/resumes/{resume_id}/jobs/{job_id}/improvements"
)
def resume_improvements(
    resume_id: int,
    job_id: int,
    request: Request
):

    user = get_current_user(request)

    with get_connection() as conn:

        resume = owned_resume(
            conn,
            resume_id,
            user["id"]
        )

        job = owned_job(
            conn,
            job_id,
            user["id"]
        )

    return suggest_resume_improvements(
        resume,
        job
    )


# -----------------------------
# Bookmarks
# -----------------------------

@app.put("/api/jobs/{job_id}/bookmark")
def bookmark_job(
    job_id: int,
    data: BookmarkRequest,
    request: Request
):

    user = get_current_user(request)

    with get_connection() as conn:

        owned_job(
            conn,
            job_id,
            user["id"]
        )

        if data.bookmarked:

            conn.execute(
                """
                INSERT OR IGNORE INTO bookmarks(
                    user_id,
                    job_id
                )
                VALUES (?, ?)
                """,
                (user["id"], job_id)
            )

        else:

            conn.execute(
                """
                DELETE FROM bookmarks
                WHERE user_id=? AND job_id=?
                """,
                (user["id"], job_id)
            )

        conn.commit()

    return {
        "job_id": job_id,
        "bookmarked": data.bookmarked
    }