from collections import Counter

from ..analyzer import extract_skills


LEARNING_RESOURCES = {

    "python":
        "Learn Python, OOP, data structures and practical scripting.",

    "sql":
        "Practice joins, aggregations, indexes and query optimization.",

    "machine learning":
        "Study supervised learning, evaluation and feature engineering.",

    "react":
        "Learn components, hooks, state management and API integration.",

    "docker":
        "Learn Dockerfiles, images, containers and Docker Compose.",

    "system design":
        "Study APIs, caching, databases, queues and scalability."
}


def analyze_skill_gaps(
    resume: dict,
    jobs: list[dict]
):

    existing_skills = set(
        resume.get("skills", [])
    )

    demand = Counter()

    for job in jobs:

        job_skills = set(
            job.get("skills")
            or extract_skills(
                job.get("description", "")
            )
        )

        demand.update(job_skills)

    gaps = []

    for skill, frequency in demand.items():

        if skill not in existing_skills:

            gaps.append({
                "skill": skill,

                "job_frequency": frequency,

                "suggestion": LEARNING_RESOURCES.get(
                    skill,
                    f"Build a practical project demonstrating {skill}."
                )
            })

    gaps.sort(
        key=lambda item: (
            -item["job_frequency"],
            item["skill"]
        )
    )

    return {
        "existing_skills": sorted(existing_skills),

        "top_gaps": gaps[:20],

        "jobs_analyzed": len(jobs)
    }