import re
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

SKILL_ALIASES = {
    "py": "python",
    "python3": "python",
    "reactjs": "react",
    "react.js": "react",
    "nodejs": "node.js",
    "postgres": "postgresql",
    "ml": "machine learning",
    "nlp": "natural language processing",
    "sklearn": "scikit-learn",
    "js": "javascript",
    "ts": "typescript",
}

SKILL_TERMS = [
    "python", "java", "c++", "javascript", "typescript",
    "react", "node.js", "fastapi", "django", "flask",
    "spring boot", "html", "css", "tailwind",
    "sql", "postgresql", "mysql", "mongodb", "redis",
    "sqlite", "machine learning", "deep learning",
    "natural language processing", "pytorch", "tensorflow",
    "scikit-learn", "pandas", "numpy", "data analysis",
    "data structures", "algorithms", "git", "github",
    "docker", "kubernetes", "aws", "azure", "gcp",
    "linux", "rest api", "graphql", "system design",
    "computer vision", "llm", "generative ai",
    "excel", "power bi", "tableau"
]

EDUCATION_TERMS = [
    "phd", "doctorate", "master", "m.tech",
    "m.e.", "mba", "bachelor", "b.tech",
    "b.e.", "bsc", "b.sc", "degree", "diploma"
]


def normalize_skill(skill: str) -> str:
    value = re.sub(r"\s+", " ", skill.lower().strip())
    return SKILL_ALIASES.get(value, value)


def extract_skills(text: str) -> list[str]:
    lower = text.lower()
    found = []

    for skill in SKILL_TERMS:
        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(skill)
            + r"(?![a-z0-9])"
        )

        if re.search(pattern, lower):
            found.append(normalize_skill(skill))

    for alias, canonical in SKILL_ALIASES.items():
        pattern = (
            r"(?<![a-z0-9])"
            + re.escape(alias)
            + r"(?![a-z0-9])"
        )

        if re.search(pattern, lower):
            found.append(canonical)

    return sorted(set(found))


def extract_experience(text: str) -> float:
    lower = text.lower()

    matches = re.findall(
        r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)"
        r"\s+(?:of\s+)?(?:experience|exp)",
        lower
    )

    matches += re.findall(
        r"(?:experience|exp)\s*(?:of)?\s*"
        r"(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)",
        lower
    )

    return max(
        (float(value) for value in matches),
        default=0.0
    )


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
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            max_features=8000
        )

        matrix = vectorizer.fit_transform([
            resume_text[:100000],
            job_text[:100000]
        ])

        score = cosine_similarity(
            matrix[0:1],
            matrix[1:2]
        )[0][0]

        return float(score * 100)

    except ValueError:
        return 0.0


def calculate_match(resume: dict, job: dict) -> dict:
    from .services.matching_engine import calculate_match as engine
    return engine(resume, job)