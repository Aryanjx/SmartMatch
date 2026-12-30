export default function ResumeInsights({ resume }) {

    if (!resume) return null;

    const parsed = resume.parsed || {};

    const skills =
        resume.skills ||
        parsed.skills ||
        [];

    return (

        <section className="panel">

            <h2>Resume Intelligence</h2>

            <p>
                <b>Experience:</b>{" "}
                {resume.experience_years ??
                    parsed.experience_years ??
                    0} years
            </p>

            <p>
                <b>Education:</b>{" "}
                {resume.education ||
                    parsed.education ||
                    "Not detected"}
            </p>

            <h3>Skills</h3>

            <div className="chips">

                {skills.map(skill => (

                    <span
                        className="chip"
                        key={skill}
                    >
                        {skill}
                    </span>

                ))}

            </div>

            {[
                "experience",
                "projects",
                "certifications"
            ].map(section => (

                <div key={section}>

                    <h3>{section}</h3>

                    <pre>
                        {parsed[section] ||
                            "No dedicated section detected."}
                    </pre>

                </div>

            ))}

        </section>

    );
}