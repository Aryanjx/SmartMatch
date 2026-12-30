import os
from functools import lru_cache

import numpy as np
from sentence_transformers import SentenceTransformer


MODEL_NAME = os.getenv(
    "EMBEDDING_MODEL",
    "sentence-transformers/all-MiniLM-L6-v2"
)


@lru_cache(maxsize=1)
def get_model():

    return SentenceTransformer(MODEL_NAME)


def semantic_similarity(text_a: str, text_b: str) -> float:

    if not text_a.strip() or not text_b.strip():
        return 0.0

    try:

        model = get_model()

        embeddings = model.encode(
            [text_a[:100000], text_b[:100000]],
            normalize_embeddings=True
        )

        score = np.dot(
            embeddings[0],
            embeddings[1]
        )

        return float(
            np.clip(score, 0, 1) * 100
        )

    except Exception:

        # Fallback to TF-IDF if the embedding model
        # cannot be loaded or inference fails.

        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity

        try:

            matrix = TfidfVectorizer(
                stop_words="english",
                ngram_range=(1, 2),
                max_features=8000
            ).fit_transform([
                text_a,
                text_b
            ])

            return float(
                cosine_similarity(
                    matrix[0:1],
                    matrix[1:2]
                )[0][0] * 100
            )

        except ValueError:
            return 0.0