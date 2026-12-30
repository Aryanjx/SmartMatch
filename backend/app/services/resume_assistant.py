def suggest_resume_improvements(
    resume: dict,
    job: dict
):

    resume_text = resume.get("text", "")

    resume_skills = set(
        resume.get("skills", [])
    )

    job_skills = set(
        job.get("skills", [])
    )

    matched = resume_skills & job_skills

    missing = sorted(
        job_skills - resume_skills
    )

    lines = [
        line.strip(" •-\t")
        for line in resume_text.splitlines()
        if len(line.strip()) > 35
    ]

    candidates = [
        line
        for line in lines
        if any(
            skill.lower() in line.lower()
            for skill in matched
        )
    ]

    suggestions = []

    for line in candidates[:5]:

        suggestions.append({

            "original": line[:500],

            "suggestion": (
                "Reframe this bullet to emphasize "
                + ", ".join(sorted(matched)[:4])
                + ". Add a measurable outcome only "
                  "if you can verify it."
            ),

            "note": (
                "Use your actual contribution and "
                "truthful metrics."
            )
        })

    return {

        "relevant_skills": sorted(matched),

        "missing_skills_not_to_fabricate": missing,

        "bullet_suggestions": suggestions,

        "general_tips": [

            "Prioritize projects relevant to this job.",

            "Use action + technical approach + "
            "verified outcome in each bullet.",

            "Never add skills, tools or achievements "
            "you cannot substantiate."
        ]
    }