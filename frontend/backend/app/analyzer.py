import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SKILL_TERMS = [
    "python", "java", "c++", "javascript", "typescript", "react", "node.js",
    "fastapi", "django", "flask", "spring boot", "html", "css", "tailwind",
    "sql", "postgresql", "mysql", "mongodb", "redis", "sqlite",
    "machine learning", "deep learning", "natural language processing",
    "nlp", "pytorch", "tensorflow", "scikit-learn", "pandas", "numpy",
    "data analysis", "data structures", "algorithms", "dsa", "git", "github",
    "docker", "kubernetes", "aws", "azure", "gcp", "linux", "rest api",
    "graphql", "system design", "computer vision", "llm", "generative ai",
    "excel", "power bi", "tableau", "communication", "leadership"
]

EDUCATION_TERMS = [
    "phd", "doctorate", "master", "m.tech", "m.e.", "mba",
    "bachelor", "b.tech", "b.e.", "bsc", "b.sc", "degree", "diploma"
]

def extract_skills(text: str):
    lower = text.lower()
    found = []
    for skill in SKILL_TERMS:
        pattern = r"(?<![a-z0-9])" + re.escape(skill) + r"(?![a-z0-9])"
        if re.search(pattern, lower):
            found.append(skill)
    return sorted(set(found))

def extract_experience(text: str) -> float:
    lower = text.lower()
    matches = re.findall(r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?(?:experience|exp)", lower)
    matches += re.findall(r"(?:experience|exp)\s*(?:of)?\s*(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)", lower)
    try:
        return max((float(value) for value in matches), default=0.0)
    except ValueError:
        return 0.0

def extract_education(text: str) -> str:
    lower = text.lower()
    for term in EDUCATION_TERMS:
        if term in lower:
            return term.upper() if len(term) <= 4 else term.title()
    return ""

def semantic_score(resume_text: str, job_text: str) -> float:
    if not resume_text.strip() or not job_text.strip():
        return 0.0
    try:
        matrix = TfidfVectorizer(stop_words="english", ngram_range=(1, 2), max_features=8000).fit_transform(
            [resume_text[:100000], job_text[:100000]]
        )
        return float(cosine_similarity(matrix[0:1], matrix[1:2])[0][0] * 100)
    except ValueError:
        return 0.0

def calculate_match(resume: dict, job: dict) -> dict:
    resume_skills = set(resume["skills"])
    job_skills = set(job["skills"])
    matched = sorted(resume_skills & job_skills)
    missing = sorted(job_skills - resume_skills)
    skill_score = (len(matched) / len(job_skills) * 100) if job_skills else 0.0

    required_years = float(job.get("min_experience", 0) or 0)
    actual_years = float(resume.get("experience_years", 0) or 0)
    experience_score = 100.0 if required_years <= 0 else min(actual_years / required_years, 1.0) * 100

    required_education = str(job.get("education", "")).strip().lower()
    actual_education = str(resume.get("education", "")).strip().lower()
    education_score = 100.0 if not required_education else (
        100.0 if required_education in actual_education or actual_education in required_education else 0.0
    )

    semantic = semantic_score(resume["text"], job["description"])
    total = semantic * 0.40 + skill_score * 0.35 + experience_score * 0.15 + education_score * 0.10

    return {
        "resume_id": resume["id"],
        "filename": resume["filename"],
        "score": round(total, 2),
        "semantic_score": round(semantic, 2),
        "skills_score": round(skill_score, 2),
        "experience_score": round(experience_score, 2),
        "education_score": round(education_score, 2),
        "matched_skills": matched,
        "missing_skills": missing,
        "resume_skills": sorted(resume_skills),
        "experience_years": actual_years,
        "education": resume.get("education", ""),
    }
