import { useEffect, useState } from "react";

import { getSkillGaps } from "../api";


export default function SkillGapAnalysis({
    resumeId
}) {

    const [data, setData] = useState(null);

    const [error, setError] = useState("");


    useEffect(() => {

        if (!resumeId) return;

        getSkillGaps(resumeId)
            .then(result => {
                setData(result);
                setError("");
            })
            .catch(err => {
                setError(
                    err.response?.data?.detail ||
                    "Unable to analyze skill gaps."
                );
            });

    }, [resumeId]);


    return (

        <section className="panel">

            <h2>Skill Gap Analysis</h2>

            {error && (
                <p className="error">{error}</p>
            )}

            {!data && !error && (
                <p>Loading skill analysis...</p>
            )}

            {data && (

                <>

                    <p>
                        Compared against{" "}
                        {data.jobs_analyzed} saved jobs.
                    </p>

                    {data.top_gaps.map(gap => (

                        <article
                            className="gap-row"
                            key={gap.skill}
                        >

                            <b>{gap.skill}</b>

                            <span>
                                Appears in {gap.job_frequency} job(s)
                            </span>

                            <p>
                                {gap.suggestion}
                            </p>

                        </article>

                    ))}

                    {!data.top_gaps.length && (

                        <p>
                            No skill gaps detected
                            across your saved jobs.
                        </p>

                    )}

                </>

            )}

        </section>

    );

}