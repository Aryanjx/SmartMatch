import axios from "axios";

const api = axios.create({
    baseURL:
        import.meta.env.VITE_API_URL ||
        "http://127.0.0.1:8000",

    withCredentials: true,

    timeout: 30000
});

export const uploadResume = (file) => {

    const data = new FormData();

    data.append("file", file);

    return api.post(
        "/api/resumes",
        data
    ).then(res => res.data);
};


export const getResumes = () =>
    api.get("/api/resumes").then(res => res.data);


export const deleteResume = (id) =>
    api.delete(`/api/resumes/${id}`).then(res => res.data);


export const getJobs = () =>
    api.get("/api/jobs").then(res => res.data);


export const createJob = (payload) =>
    api.post("/api/jobs", payload).then(res => res.data);


export const deleteJob = (id) =>
    api.delete(`/api/jobs/${id}`).then(res => res.data);


export const extractJobUrl = (url) =>
    api.post(
        "/api/jobs/extract-url",
        { url }
    ).then(res => res.data);


export const getMatches = (id) =>
    api.get(
        `/api/jobs/${id}/matches`
    ).then(res => res.data);


export const getRecommendations = (
    resumeId,
    params = {}
) =>
    api.get(
        `/api/resumes/${resumeId}/recommendations`,
        { params }
    ).then(res => res.data);


export const getSkillGaps = (resumeId) =>
    api.get(
        `/api/resumes/${resumeId}/skill-gaps`
    ).then(res => res.data);


export const getImprovements = (
    resumeId,
    jobId
) =>
    api.post(
        `/api/resumes/${resumeId}/jobs/${jobId}/improvements`
    ).then(res => res.data);


export const setBookmark = (
    jobId,
    bookmarked
) =>
    api.put(
        `/api/jobs/${jobId}/bookmark`,
        { bookmarked }
    ).then(res => res.data);


export const getMe = () =>
    api.get("/api/auth/me").then(res => res.data);


export const logout = () =>
    api.post("/api/auth/logout").then(res => res.data);


export default api;