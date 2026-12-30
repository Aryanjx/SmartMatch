import { useEffect, useState } from "react";

import {
    getRecommendations,
    setBookmark
} from "../api";


export default function JobRecommendations({
    resumeId
}) {

    const [items, setItems] = useState([]);

    const [minScore, setMinScore] = useState(0);

    const [error, setError] = useState("");


    useEffect(() => {

        if (!resumeId) return;

        getRecommendations(
            resumeId,
            {
                limit: 20,
                min_score: minScore
            }
        )
            .then(result => {
                setItems(result.recommendations);
                setError("");
            })
            .catch(err => {
                setError(
                    err.response?.data?.detail ||
                    "Unable to load recommendations."
                );
            });

    }, [resumeId, minScore]);


    async function toggleBookmark(item) {

        try {

            const result = await setBookmark(
                item.job_id,
                !item.bookmarked
            );

            setItems(oldItems =>
                oldItems.map(old =>
                    old.job_id === item.job_id
                        ? {
                            ...old,
                            bookmarked: result.bookmarked
                        }
                        : old
                )
            );

        } catch {

            setError("Could not update bookmark.");

        }

    }


    return (

        <section className="panel">

            <h2>Recommended Jobs</h2>

            <label>
                Minimum Match: {minScore}%

                <input
                    type="range"
                    min="0"
                    max="100"
                    value={minScore}
                    onChange={e =>
                        setMinScore(Number(e.target.value))
                    }
                />

            </label>

            {error && (
                <p className="error">{error}</p>
            )}

            {items.map(item => (

                <article
                    className="job-card"
                    key={item.job_id}
                >

                    <h3>{item.title}</h3>

                    <b>
                        {item.match.score}% match
                    </b>

                    <p>
                        Matched:{" "}
                        {item.match.matched_skills.join(", ") ||
                            "None"}
                    </p>

                    <p>
                        Missing:{" "}
                        {item.match.missing_skills.join(", ") ||
                            "None"}
                    </p>

                    <button
                        onClick={() => toggleBookmark(item)}
                    >

                        {item.bookmarked
                            ? "Remove Bookmark"
                            : "Bookmark"}

                    </button>

                    {item.source_url && (

                        <a
                            href={item.source_url}
                            target="_blank"
                            rel="noreferrer"
                        >
                            Original Job Post
                        </a>

                    )}

                </article>

            ))}

            {!items.length && !error && (

                <p>
                    No matching saved jobs yet.
                    Add job descriptions first.
                </p>

            )}

        </section>

    );

}