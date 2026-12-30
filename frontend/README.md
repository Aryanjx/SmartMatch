# SmartMatch — AI-Powered Resume & Job Matching

SmartMatch is a full-stack resume screening and job-matching platform that analyzes resumes against job descriptions to identify relevant skills, experience, and candidate-job compatibility.

## Features
- Upload and parse PDF resumes using PyMuPDF.
- Extract candidate skills, experience and education.
- Create and manage job descriptions.
- Match resumes against job requirements.
- Rank candidates using explainable matching scores.
- Display matched and missing skills.
- Store resumes and jobs using SQLite.
- Interactive React dashboard for resume and job management.

> **Note:** Scores are experimental relevance indicators, not hiring probabilities or automated hiring decisions. Human review is required.

## Tech Stack
- **Frontend:** React, Vite, Tailwind CSS v4, Axios, Lucide React
- **Backend:** Python, FastAPI
- **PDF Processing:** PyMuPDF
- **Matching Engine:** Scikit-learn TF-IDF and cosine similarity
- **Database:** SQLite

## Project Structure

```text
SmartMatch/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py
│   │   ├── analyzer.py
│   │   └── database.py
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.jsx
│   │   ├── api.js
│   │   ├── main.jsx
│   │   └── index.css
│   ├── package.json
│   └── vite.config.js
├── .gitignore
└── README.md
```

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/Aryanjx/SmartMatch.git
cd SmartMatch
```

### 2. Start the backend

Open a terminal:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python -m uvicorn app.main:app --reload
```

Backend API: http://127.0.0.1:8000

API Documentation: http://127.0.0.1:8000/docs

### 3. Start the frontend

Open another terminal:

```powershell
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173

## Workflow

1. Upload one or more PDF resumes.
2. Add a job title and job description.
3. Open candidate rankings.
4. Review relevance scores, matched skills and missing skills.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/health` | API health check |
| GET | `/api/dashboard` | Dashboard statistics |
| GET | `/api/resumes` | List resumes |
| POST | `/api/resumes` | Upload a resume |
| DELETE | `/api/resumes/{id}` | Delete a resume |
| GET | `/api/jobs` | List jobs |
| POST | `/api/jobs` | Create a job |
| DELETE | `/api/jobs/{id}` | Delete a job |
| GET | `/api/jobs/{id}/matches` | Rank candidates |

## Matching Method

The matching engine combines four components:

- Semantic similarity: 40%
- Skills overlap: 35%
- Experience: 15%
- Education: 10%

The initial implementation uses TF-IDF cosine similarity and rule-based extraction.

## Notes
- SQLite database is created automatically at `backend/smartmatch.db`.
- Maximum PDF size: 10 MB.
- Scanned/image-only PDFs are not supported because OCR is not implemented.
- Matching scores are heuristic indicators and should not replace human evaluation.

---

**Built with React, FastAPI and Machine Learning.**