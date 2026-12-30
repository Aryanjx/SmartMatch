from .matching_engine import calculate_match


def recommend_jobs(
    resume: dict,
    jobs: list[dict],
    limit: int = 10,
    min_score: float = 0
):

    results = []

    for job in jobs:

        match = calculate_match(
            resume,
            job
        )

        if match["score"] >= min_score:

            results.append({
                "job_id": job["id"],

                "title": job["title"],

                "source_url": job.get("source_url"),

                "match": match
            })

    results.sort(
        key=lambda item: item["match"]["score"],
        reverse=True
    )

    return results[:limit]