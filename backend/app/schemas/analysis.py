from pydantic import BaseModel, Field


class JobCreate(BaseModel):

    title: str = Field(
        min_length=2,
        max_length=120
    )

    description: str = Field(
        min_length=30,
        max_length=30000
    )

    min_experience: float = Field(
        default=0,
        ge=0,
        le=50
    )

    education: str = Field(
        default="",
        max_length=80
    )

    source_url: str | None = None


class JobUrlRequest(BaseModel):

    url: str


class BookmarkRequest(BaseModel):

    bookmarked: bool = True