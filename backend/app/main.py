import json
import os

import fitz
from dotenv import load_dotenv
from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from starlette.middleware.sessions import SessionMiddleware

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token

from .database import get_connection, init_db
from .analyzer import (
    extract_skills,
    extract_experience,
    extract_education,
    calculate_match
)

load_dotenv()

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
SESSION_SECRET = os.getenv("SESSION_SECRET", "")
FRONTEND_ORIGIN = os.getenv(
    "FRONTEND_ORIGIN", "http://localhost:5173"
)

if not SESSION_SECRET:
    raise RuntimeError("SESSION_SECRET is missing from backend/.env")

if not GOOGLE_CLIENT_ID:
    raise RuntimeError("GOOGLE_CLIENT_ID is missing from backend/.env")


app = FastAPI(title="SmartMatch API", version="3.0.0")

app.add_middleware(
    SessionMiddleware,
    secret_key=SESSION_SECRET,
    session_cookie="smartmatch_session",
    max_age=60 * 60 * 24 * 7,
    same_site="lax",
    https_only=os.getenv("COOKIE_SECURE", "false").lower() == "true",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        FRONTEND_ORIGIN,
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.on_event("startup")
def startup():
    init_db()


class GoogleLogin(BaseModel):
    credential: str


class JobCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=30)
    min_experience: float = Field(default=0, ge=0, le=50)
    education: str = Field(default="", max_length=80)


def get_current_user(request: Request):
    user_id = request.session.get("user_id")

    if not user_id:
        raise HTTPException(
            status_code=401,
            detail="Please sign in with Google."
        )

    with get_connection() as conn:
        user = conn.execute(
            "SELECT id, google_id, email, name, picture "
            "FROM users WHERE id = ?",
            (user_id,)
        ).fetchone()

    if not user:
        request.session.clear()
        raise HTTPException(
            status_code=401,
            detail="Session expired. Please sign in again."
        )

    return dict(user)


def row_to_resume(row):
    item = dict(row)
    item["skills"] = json.loads(item.pop("skills"))
    item.pop("text", None)
    item.pop("user_id", None)
    return item


def row_to_job(row):
    item = dict(row)
    item["skills"] = json.loads(item.pop("skills"))
    item.pop("description", None)
    item.pop("user_id", None)
    return item


@app.get("/")
def home():
    return {"message": "SmartMatch API is running"}


@app.get("/api/health")
def health():
    return {"status": "healthy"}


# ---------------- AUTHENTICATION ----------------

@app.post("/api/auth/google")
def google_login(data: GoogleLogin, request: Request):

    try:
        google_user = id_token.verify_oauth2_token(
            data.credential,
            google_requests.Request(),
            GOOGLE_CLIENT_ID
        )

    except ValueError as e:
        print("GOOGLE TOKEN VERIFICATION ERROR:", str(e))
        raise HTTPException(
            status_code=401,
            detail="Google token verification failed. Check backend logs."
        )

    except Exception as e:
        print("GOOGLE AUTH ERROR:", repr(e))
        raise HTTPException(
            status_code=401,
            detail="Google authentication failed."
        )

    if not google_user.get("email_verified"):
        raise HTTPException(
            status_code=403,
            detail="Your Google email is not verified."
        )

    google_id = google_user.get("sub")
    email = google_user.get("email")
    name = google_user.get("name", email.split("@")[0])
    picture = google_user.get("picture")

    if not google_id or not email:
        raise HTTPException(
            status_code=400,
            detail="Google account information is incomplete."
        )

    with get_connection() as conn:

        user = conn.execute(
            "SELECT * FROM users WHERE google_id = ?",
            (google_id,)
        ).fetchone()

        if user:
            conn.execute("""
                UPDATE users
                SET name = ?, email = ?, picture = ?
                WHERE id = ?
            """, (name, email, picture, user["id"]))

            user_id = user["id"]

        else:
            # Do not silently link a different Google identity
            # to an existing email account.
            existing_email = conn.execute(
                "SELECT id FROM users WHERE email = ?",
                (email,)
            ).fetchone()

            if existing_email:
                raise HTTPException(
                    status_code=409,
                    detail="This email is already associated with another account."
                )

            cursor = conn.execute("""
                INSERT INTO users (google_id, email, name, picture)
                VALUES (?, ?, ?, ?)
            """, (google_id, email, name, picture))

            user_id = cursor.lastrowid

        conn.commit()

    # Establish a fresh server-verified session.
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
def current_user(request: Request):
    user = get_current_user(request)

    return {"user": user}


@app.post("/api/auth/logout")
def logout(request: Request):
    request.session.clear()
    return {"message": "Logged out successfully."}


# ---------------- DASHBOARD ----------------

@app.get("/api/dashboard")
def dashboard(request: Request):
    user = get_current_user(request)

    with get_connection() as conn:
        resumes = conn.execute(
            "SELECT COUNT(*) AS count FROM resumes WHERE user_id = ?",
            (user["id"],)
        ).fetchone()["count"]

        jobs = conn.execute(
            "SELECT COUNT(*) AS count FROM jobs WHERE user_id = ?",
            (user["id"],)
        ).fetchone()["count"]

    return {
        "total_resumes": resumes,
        "total_jobs": jobs
    }


# ---------------- RESUMES ----------------

@app.get("/api/resumes")
def list_resumes(request: Request):
    user = get_current_user(request)

    with get_connection() as conn:
        rows = conn.execute("""
            SELECT id, filename, skills, experience_years,
                   education, created_at
            FROM resumes
            WHERE user_id = ?
            ORDER BY id DESC
        """, (user["id"],)).fetchall()

    return [row_to_resume(row) for row in rows]


@app.post("/api/resumes")
async def upload_resume(
    request: Request,
    file: UploadFile = File(...)
):
    user = get_current_user(request)

    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported."
        )

    content = await file.read()

    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(
            status_code=413,
            detail="PDF must be 10 MB or smaller."
        )

    try:
        with fitz.open(stream=content, filetype="pdf") as pdf:
            text = "\n".join(page.get_text() for page in pdf)

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Unable to read this PDF."
        )

    if not text.strip():
        raise HTTPException(
            status_code=422,
            detail="No selectable text found."
        )

    skills = extract_skills(text)
    experience = extract_experience(text)
    education = extract_education(text)

    with get_connection() as conn:
        cursor = conn.execute("""
            INSERT INTO resumes (
                filename, text, skills, experience_years,
                education, user_id
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            file.filename,
            text,
            json.dumps(skills),
            experience,
            education,
            user["id"]
        ))

        resume_id = cursor.lastrowid
        conn.commit()

    return {
        "id": resume_id,
        "filename": file.filename,
        "skills": skills,
        "experience_years": experience,
        "education": education,
        "message": "Resume uploaded successfully."
    }


@app.delete("/api/resumes/{resume_id}")
def delete_resume(resume_id: int, request: Request):
    user = get_current_user(request)

    with get_connection() as conn:
        cursor = conn.execute("""
            DELETE FROM resumes
            WHERE id = ? AND user_id = ?
        """, (resume_id, user["id"]))

        conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(
            status_code=404,
            detail="Resume not found."
        )

    return {"message": "Resume deleted."}


# ---------------- JOBS ----------------

@app.get("/api/jobs")
def list_jobs(request: Request):
    user = get_current_user(request)

    with get_connection() as conn:
        rows = conn.execute("""
            SELECT id, title, skills, min_experience,
                   education, created_at
            FROM jobs
            WHERE user_id = ?
            ORDER BY id DESC
        """, (user["id"],)).fetchall()

    return [row_to_job(row) for row in rows]


@app.post("/api/jobs")
def create_job(job: JobCreate, request: Request):
    user = get_current_user(request)

    skills = extract_skills(job.description)

    with get_connection() as conn:
        cursor = conn.execute("""
            INSERT INTO jobs (
                title, description, skills,
                min_experience, education, user_id
            )
            VALUES (?, ?, ?, ?, ?, ?)
        """, (
            job.title.strip(),
            job.description.strip(),
            json.dumps(skills),
            job.min_experience,
            job.education.strip(),
            user["id"]
        ))

        job_id = cursor.lastrowid
        conn.commit()

    return {
        "id": job_id,
        "title": job.title.strip(),
        "skills": skills,
        "min_experience": job.min_experience,
        "education": job.education.strip()
    }


@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: int, request: Request):
    user = get_current_user(request)

    with get_connection() as conn:
        cursor = conn.execute("""
            DELETE FROM jobs
            WHERE id = ? AND user_id = ?
        """, (job_id, user["id"]))

        conn.commit()

    if cursor.rowcount == 0:
        raise HTTPException(
            status_code=404,
            detail="Job not found."
        )

    return {"message": "Job deleted."}


# ---------------- MATCHING ----------------

@app.get("/api/jobs/{job_id}/matches")
def get_matches(job_id: int, request: Request):
    user = get_current_user(request)

    with get_connection() as conn:
        job_row = conn.execute("""
            SELECT * FROM jobs
            WHERE id = ? AND user_id = ?
        """, (job_id, user["id"])).fetchone()

        if not job_row:
            raise HTTPException(
                status_code=404,
                detail="Job not found."
            )

        resume_rows = conn.execute("""
            SELECT * FROM resumes
            WHERE user_id = ?
            ORDER BY id DESC
        """, (user["id"],)).fetchall()

    job = dict(job_row)
    job["skills"] = json.loads(job["skills"])

    resumes = []

    for row in resume_rows:
        item = dict(row)
        item["skills"] = json.loads(item["skills"])
        resumes.append(item)

    results = [
        calculate_match(resume, job)
        for resume in resumes
    ]

    results.sort(
        key=lambda item: item["score"],
        reverse=True
    )

    return {
        "job": {
            "id": job["id"],
            "title": job["title"],
            "skills": job["skills"]
        },
        "matches": results
    }
