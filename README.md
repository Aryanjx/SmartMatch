# SmartMatch – AI-Powered Resume & Job Matching System

SmartMatch is an intelligent resume screening and job matching platform that analyzes resumes against job descriptions to identify relevant skills, experience, and candidate-job compatibility.

## Features
- Upload resumes in PDF format.
- Extract text from resumes automatically.
- Analyze candidate skills and experience.
- Match resumes with job descriptions.
- Generate compatibility scores and candidate rankings.

## Tech Stack

**Frontend:** React, Tailwind CSS, Axios  
**Backend:** Python, FastAPI  
**PDF Processing:** PyMuPDF  
**Database:** PostgreSQL (planned)  
**AI/ML:** Scikit-learn, Sentence Transformers (planned)

## Project Structure

```text
SmartMatch/
├── backend/
│   ├── app/
│   │   └── main.py
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── components/
    │   └── pages/
    └── package.json
```

## Getting Started

**1. Clone the repository**
```bash
git clone https://github.com/Aryanjx/SmartMatch.git
cd SmartMatch
```

**2. Start the backend**
```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Backend API: `http://127.0.0.1:8000`  
API Documentation: `http://127.0.0.1:8000/docs`

**3. Start the frontend**

Open another terminal:
```bash
cd frontend
npm install
npm run dev
```

Frontend: `http://localhost:5173`

## Vision

Build an AI-powered platform that makes resume analysis and job matching faster, more transparent, and more efficient.

---

**Built with React, FastAPI, and AI/ML.**
