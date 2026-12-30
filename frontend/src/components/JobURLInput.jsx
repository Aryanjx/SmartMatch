import { useState } from "react";

import { extractJobUrl } from "../api";


export default function JobUrlInput({ onExtract }) {

    const [url, setUrl] = useState("");

    const [loading, setLoading] = useState(false);

    const [error, setError] = useState("");


    async function submit(e) {

        e.preventDefault();

        setLoading(true);

        setError("");

        try {

            const result = await extractJobUrl(url);

            onExtract(result);

        } catch (err) {

            setError(
                err.response?.data?.detail ||
                "Could not extract job page."
            );

        } finally {

            setLoading(false);

        }

    }


    return (

        <form
            className="panel"
            onSubmit={submit}
        >

            <h2>Import Job From URL</h2>

            <input
                type="url"
                required
                value={url}
                onChange={e => setUrl(e.target.value)}
                placeholder="https://company.com/careers/job"
            />

            <button disabled={loading}>

                {loading
                    ? "Extracting..."
                    : "Extract Job Details"}

            </button>

            {error && (

                <p className="error">
                    {error}
                </p>

            )}

            <small>
                Some job boards block automated access.
                You can always paste the description manually.
            </small>

        </form>

    );

}