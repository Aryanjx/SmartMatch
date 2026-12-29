import { useState } from "react";

import { getImprovements } from "../api";


export default function ResumeAssistant({
    resumeId,
    jobs = []
}) {

    const [jobId, setJobId] = useState("");

    const [result, setResult] = useState(null);

    const [error, setError] = useState("");

    const [loading, setLoading] = useState(false);


    async function generateSuggestions() {

        setLoading(true);

        setError("");

        setResult(null);

        try {

            const response = await getImprovements(
                resumeId,
                jobId
            );

            setResult(response);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Could not generate suggestions."
            );

        } finally {

            setLoading(false);

        }

    }


    return (

        <section className="panel">

            <h2>Resume Improvement Assistant</h2>

            <select
                value={jobId}
                onChange={e => setJobId(e.target.value)}
            >

                <option value="">
                    Choose a saved job
                </option>

                {jobs.map(job => (

                    <option
                        key={job.id}
                        value={job.id}
                    >
                        {job.title}
                    </option>

                ))}

            </select>

            <button
                disabled={!resumeId || !jobId || loading}
                onClick={generateSuggestions}
            >

                {loading
                    ? "Generating..."
                    : "Generate Suggestions"}

            </button>

            {error && (
                <p className="error">{error}</p>
            )}

            {result && (

                <>

                    <h3>Relevant Skills</h3>

                    <p>
                        {result.relevant_skills.join(", ") ||
                            "None detected"}
                    </p>

                    <h3>Bullet Suggestions</h3>

                    {result.bullet_suggestions.map(
                        (bullet, index) => (

                            <article key={index}>

                                <p>
                                    <b>Original:</b>{" "}
                                    {bullet.original}
                                </p>

                                <p>
                                    <b>Suggestion:</b>{" "}
                                    {bullet.suggestion}
                                </p>

                                <small>
                                    {bullet.note}
                                </small>

                            </article>

                        )
                    )}

                    <h3>Skills Not to Fabricate</h3>

                    <p>
                        {result.missing_skills_not_to_fabricate.join(", ") ||
                            "No missing skills identified."}
                    </p>

                    <h3>General Tips</h3>

                    {result.general_tips.map(tip => (

                        <p key={tip}>{tip}</p>

                    ))}

                </>

            )}

        </section>

    );

}