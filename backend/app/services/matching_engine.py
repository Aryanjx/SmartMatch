from .embedding_service import semantic_similarity
from ..analyzer import extract_skills


def calculate_match(resume: dict, job: dict) -> dict:

    resume_text = resume.get("text", "")
    job_text = job.get("description", "")

    resume_skills = set(
        resume.get("skills")
        or extract_skills(resume_text)
    )

    job_skills = set(
        job.get("skills")
        or extract_skills(job_text)
    )

    matched_skills = sorted(
        resume_skills & job_skills
    )

    missing_skills = sorted(
        job_skills - resume_skills
    )

    skill_score = (
        100 * len(matched_skills) / len(job_skills)
        if job_skills else 0
    )

    # Experience score

    required_experience = float(
        job.get("min_experience") or 0
    )

    actual_experience = float(
        resume.get("experience_years") or 0
    )

    if required_experience <= 0:
        experience_score = 100
    else:
        experience_score = min(
            actual_experience / required_experience,
            1
        ) * 100

    # Education score

    required_education = str(
        job.get("education") or ""
    ).lower().strip()

    actual_education = str(
        resume.get("education") or ""
    ).lower().strip()

    if not required_education:
        education_score = 100

    elif (
        required_education in actual_education
        or actual_education in required_education
    ):
        education_score = 100

    else:
        education_score = 0

    # Semantic similarity

    semantic_score = semantic_similarity(
        resume_text,
        job_text
    )

    # Weighted final score

    final_score = (
        semantic_score * 0.40
        + skill_score * 0.35
        + experience_score * 0.15
        + education_score * 0.10
    )

    # Evidence extraction

    evidence = {}

    for skill in matched_skills:

        index = resume_text.lower().find(
            skill.lower()
        )

        if index >= 0:

            evidence[skill] = resume_text[
                max(0, index - 100):
                index + len(skill) + 180
            ].replace("\n", " ")

        else:
            evidence[skill] = ""

    # Approximate partial matches.
    # These are hints, not confirmed skill equivalences.

    partial_matches = []

    resume_words = " ".join(resume_skills)

    for skill in missing_skills:

        tokens = skill.split()

        if any(
            token in resume_words
            for token in tokens
            if len(token) > 3
        ):
            partial_matches.append(skill)

    return {
        "resume_id": resume.get("id"),

        "filename": resume.get("filename"),

        "score": round(final_score, 2),

        "score_breakdown": {
            "semantic_similarity": round(
                semantic_score, 2
            ),

            "skills": round(skill_score, 2),

            "experience": round(
                experience_score, 2
            ),

            "education": round(
                education_score, 2
            )
        },

        "matched_skills": matched_skills,

        "missing_skills": missing_skills,

        "partially_matched_skills": partial_matches,

        "evidence": evidence,

        "resume_skills": sorted(resume_skills),

        "experience_years": actual_experience,

        "education": resume.get("education", "")
    }