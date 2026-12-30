import ipaddress
import socket

from urllib.parse import urlparse

import requests

from bs4 import BeautifulSoup

from fastapi import HTTPException

from ..analyzer import extract_skills


def validate_public_url(url: str):

    parsed = urlparse(url)

    if (
        parsed.scheme not in ("http", "https")
        or not parsed.hostname
    ):
        raise HTTPException(
            400,
            "Enter a valid public HTTP/HTTPS job URL."
        )

    try:

        addresses = socket.getaddrinfo(
            parsed.hostname,
            None
        )

        for item in addresses:

            ip = ipaddress.ip_address(
                item[4][0]
            )

            if not ip.is_global:

                raise HTTPException(
                    400,
                    "Private or local URLs are not allowed."
                )

    except socket.gaierror:

        raise HTTPException(
            400,
            "Could not resolve the job URL."
        )


def extract_job_from_url(url: str) -> dict:

    validate_public_url(url)

    try:

        response = requests.get(
            url,
            timeout=12,
            headers={
                "User-Agent": "Mozilla/5.0 SmartMatchBot/1.0"
            }
        )

        response.raise_for_status()

    except requests.RequestException as exc:

        raise HTTPException(
            422,
            f"Could not fetch this page: {exc}"
        )

    soup = BeautifulSoup(
        response.text,
        "html.parser"
    )

    for tag in soup([
        "script",
        "style",
        "nav",
        "footer",
        "header",
        "noscript"
    ]):
        tag.decompose()

    title = (
        soup.title.get_text(" ", strip=True)
        if soup.title
        else "Imported job"
    )

    description = ""

    selectors = [
        '[class*="description"]',
        '[id*="description"]',
        "main",
        "article"
    ]

    for selector in selectors:

        node = soup.select_one(selector)

        if node:

            content = node.get_text(
                "\n",
                strip=True
            )

            if len(content) > len(description):
                description = content

    if not description:
        description = soup.get_text(
            "\n",
            strip=True
        )

    description = description[:30000]

    if len(description.strip()) < 50:

        raise HTTPException(
            422,
            "Not enough job text found. "
            "Please paste the description manually."
        )

    return {
        "title": title[:120],

        "description": description,

        "skills": extract_skills(description),

        "source_url": url
    }