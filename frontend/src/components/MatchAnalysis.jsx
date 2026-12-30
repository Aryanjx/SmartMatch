export default function MatchAnalysis({ match }) {

    if (!match) return null;

    const breakdown = Object.entries(
        match.score_breakdown || {}
    );

    return (

        <section className="panel">

            <h2>
                Match Analysis — {match.score}%
            </h2>

            <div className="score-grid">

                {breakdown.map(([key, value]) => (

                    <div
                        className="score-tile"
                        key={key}
                    >

                        <strong>{value}%</strong>

                        <span>
                            {key.replaceAll("_", " ")}
                        </span>

                    </div>

                ))}

            </div>

            <h3>Matched Skills</h3>

            <SkillList
                items={match.matched_skills}
            />

            <h3>Partially Matched Skills</h3>

            <SkillList
                items={match.partially_matched_skills}
            />

            <h3>Missing Skills</h3>

            <SkillList
                items={match.missing_skills}
            />

            <h3>Resume Evidence</h3>

            {Object.entries(
                match.evidence || {}
            ).map(([skill, evidence]) => (

                <p key={skill}>
                    <b>{skill}:</b>{" "}
                    {evidence || "Mentioned in parsed resume."}
                </p>

            ))}

        </section>

    );
}


function SkillList({ items = [] }) {

    return (

        <div className="chips">

            {items.length ? (

                items.map(skill => (

                    <span
                        className="chip"
                        key={skill}
                    >
                        {skill}
                    </span>

                ))

            ) : (

                <span>None identified</span>

            )}

        </div>

    );
}