import json
import fitz
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .database import get_connection, init_db
from .analyzer import extract_skills, extract_experience, extract_education, calculate_match

app = FastAPI(title="SmartMatch API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def startup():
    init_db()

class JobCreate(BaseModel):
    title: str = Field(min_length=2, max_length=120)
    description: str = Field(min_length=30)
    min_experience: float = Field(default=0, ge=0, le=50)
    education: str = Field(default="", max_length=80)

def row_to_resume(row):
    item = dict(row)
    item["skills"] = json.loads(item.pop("skills"))
    item.pop("text", None)
    return item

def row_to_job(row):
    item = dict(row)
    item["skills"] = json.loads(item.pop("skills"))
    item.pop("description", None)
    return item

@app.get("/")
def home():
    return {"message": "SmartMatch API is running", "docs": "/docs"}

@app.get("/api/health")
def health():
    return {"status": "healthy"}

@app.get("/api/dashboard")
def dashboard():
    with get_connection() as conn:
        resumes = conn.execute("SELECT COUNT(*) AS count FROM resumes").fetchone()["count"]
        jobs = conn.execute("SELECT COUNT(*) AS count FROM jobs").fetchone()["count"]
    return {"total_resumes": resumes, "total_jobs": jobs}

@app.get("/api/resumes")
def list_resumes():
    with get_connection() as conn:
        rows = conn.execute("SELECT id, filename, skills, experience_years, education, created_at FROM resumes ORDER BY id DESC").fetchall()
    return [row_to_resume(row) for row in rows]

@app.post("/api/resumes")
async def upload_resume(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    content = await file.read()
    if len(content) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="PDF must be 10 MB or smaller.")
    try:
        with fitz.open(stream=content, filetype="pdf") as pdf:
            text = "\n".join(page.get_text() for page in pdf)
    except Exception:
        raise HTTPException(status_code=400, detail="Unable to read this PDF.")
    if not text.strip():
        raise HTTPException(status_code=422, detail="No selectable text found. Scanned PDFs are not supported yet.")
    skills = extract_skills(text)
    experience = extract_experience(text)
    education = extract_education(text)
    with get_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO resumes (filename, text, skills, experience_years, education) VALUES (?, ?, ?, ?, ?)",
            (file.filename, text, json.dumps(skills), experience, education),
        )
        resume_id = cursor.lastrowid
        conn.commit()
    return {
        "id": resume_id, "filename": file.filename, "skills": skills,
        "experience_years": experience, "education": education,
        "message": "Resume uploaded and analyzed successfully."
    }

@app.delete("/api/resumes/{resume_id}")
def delete_resume(resume_id: int):
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM resumes WHERE id = ?", (resume_id,))
        conn.commit()
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Resume not found.")
    return {"message": "Resume deleted."}

@app.get("/api/jobs")
def list_jobs():
    with get_connection() as conn:
        rows = conn.execute("SELECT id, title, skills, min_experience, education, created_at FROM jobs ORDER BY id DESC").fetchall()
    return [row_to_job(row) for row in rows]

@app.post("/api/jobs")
def create_job(job: JobCreate):
    skills = extract_skills(job.description)
    with get_connection() as conn:
        cursor = conn.execute(
            "INSERT INTO jobs (title, description, skills, min_experience, education) VALUES (?, ?, ?, ?, ?)",
            (job.title.strip(), job.description.strip(), json.dumps(skills), job.min_experience, job.education.strip()),
        )
        job_id = cursor.lastrowid
        conn.commit()
    return {"id": job_id, "title": job.title.strip(), "skills": skills, "min_experience": job.min_experience, "education": job.education.strip()}

@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: int):
    with get_connection() as conn:
        cursor = conn.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
        conn.commit()
    if cursor.rowcount == 0:
        raise HTTPException(status_code=404, detail="Job not found.")
    return {"message": "Job deleted."}

@app.get("/api/jobs/{job_id}/matches")
def get_matches(job_id: int):
    with get_connection() as conn:
        job_row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
        if not job_row:
            raise HTTPException(status_code=404, detail="Job not found.")
        resume_rows = conn.execute("SELECT * FROM resumes ORDER BY id DESC").fetchall()
    job = dict(job_row)
    job["skills"] = json.loads(job["skills"])
    resumes = []
    for row in resume_rows:
        item = dict(row)
        item["skills"] = json.loads(item["skills"])
        resumes.append(item)
    results = [calculate_match(resume, job) for resume in resumes]
    results.sort(key=lambda item: item["score"], reverse=True)
    return {"job": {"id": job["id"], "title": job["title"], "skills": job["skills"]}, "matches": results}
