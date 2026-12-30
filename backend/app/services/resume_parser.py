import re

from ..analyzer import (
    extract_skills,
    extract_experience,
    extract_education
)

SECTION_ALIASES = {
    "experience": [
        "experience",
        "work experience",
        "professional experience",
        "employment"
    ],
    "education": [
        "education",
        "academic background",
        "qualification"
    ],
    "projects": [
        "projects",
        "personal projects",
        "academic projects"
    ],
    "certifications": [
        "certifications",
        "certificates",
        "licenses"
    ]
}


def extract_section(text: str, headings: list[str]) -> str:

    lines = text.splitlines()
    start = None

    for i, line in enumerate(lines):

        if any(
            re.fullmatch(
                r"\s*" + re.escape(h) + r"\s*:?\s*",
                line.strip(),
                re.I
            )
            for h in headings
        ):
            start = i + 1
            break

    if start is None:
        return ""

    stop_words = [
        heading
        for group in SECTION_ALIASES.values()
        for heading in group
    ]

    collected = []

    for line in lines[start:]:

        if any(
            re.fullmatch(
                r"\s*" + re.escape(h) + r"\s*:?\s*",
                line.strip(),
                re.I
            )
            for h in stop_words
        ):
            break

        if line.strip():
            collected.append(line.strip())

    return "\n".join(collected)[:12000]


def parse_resume(text: str) -> dict:

    return {
        "skills": extract_skills(text),

        "experience_years": extract_experience(text),

        "education": extract_education(text),

        "experience": extract_section(
            text,
            SECTION_ALIASES["experience"]
        ),

        "projects": extract_section(
            text,
            SECTION_ALIASES["projects"]
        ),

        "certifications": extract_section(
            text,
            SECTION_ALIASES["certifications"]
        )
    }