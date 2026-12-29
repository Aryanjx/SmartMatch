
import { useEffect, useState } from "react";
import { GoogleLogin } from "@react-oauth/google";
import {
  LayoutDashboard,
  FileText,
  BriefcaseBusiness,
  Target,
  Sparkles,
  LogOut,
  Upload,
  Trash2,
  Plus,
  ArrowUpRight,
  ShieldCheck,
  BrainCircuit,
  ChevronRight,
  UserRound,
} from "lucide-react";

import {
  uploadResume,
  getResumes,
  deleteResume,
  getJobs,
  createJob,
  deleteJob,
  getMatches,
  getMe,
  logout,
} from "./api";

import MatchAnalysis from "./components/MatchAnalysis";
import ResumeInsights from "./components/ResumeInsights";
import JobUrlInput from "./components/JobUrlInput";
import JobRecommendations from "./components/JobRecommendations";
import SkillGapAnalysis from "./components/SkillGapAnalysis";
import ResumeAssistant from "./components/ResumeAssistant";

import "./index.css";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://127.0.0.1:8000";

export default function App() {
  const [user, setUser] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [jobs, setJobs] = useState([]);

  const [selectedResume, setSelectedResume] = useState("");
  const [file, setFile] = useState(null);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [experience, setExperience] = useState(0);
  const [education, setEducation] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");

  const [matches, setMatches] = useState([]);
  const [activeMatch, setActiveMatch] = useState(null);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [activeSection, setActiveSection] = useState("overview");

  async function refresh() {
    const [resumeData, jobData] = await Promise.all([
      getResumes(),
      getJobs(),
    ]);

    setResumes(resumeData);
    setJobs(jobData);

    setSelectedResume((current) => {
      if (current && resumeData.some((r) => String(r.id) === current)) {
        return current;
      }
      return resumeData.length ? String(resumeData[0].id) : "";
    });
  }

  useEffect(() => {
    getMe()
      .then(async (result) => {
        setUser(result.user);
        await refresh();
      })
      .catch(() => setUser(null));
  }, []);

  async function signIn(response) {
    setError("");

    try {
      const result = await fetch(`${API_BASE}/api/auth/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ credential: response.credential }),
      });

      const data = await result.json();

      if (!result.ok) {
        throw new Error(data.detail || "Sign-in failed.");
      }

      setUser(data.user);
      await refresh();
    } catch (err) {
      setError(err.message || "Google sign-in failed.");
    }
  }

  async function doUpload(e) {
    e.preventDefault();

    if (!file) return;

    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await uploadResume(file);
      await refresh();
      setSelectedResume(String(result.id));
      setFile(null);
      setNotice("Your resume has been uploaded successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Resume upload failed."
      );
    } finally {
      setBusy(false);
    }
  }

  function applyExtracted(data) {
    setTitle(data.title || "");
    setDescription(data.description || "");
    setSourceUrl(data.source_url || "");
    setActiveSection("jobs");

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function saveJob(e) {
    e.preventDefault();

    setBusy(true);
    setError("");
    setNotice("");

    try {
      await createJob({
        title,
        description,
        min_experience: Number(experience),
        education,
        source_url: sourceUrl || null,
      });

      setTitle("");
      setDescription("");
      setExperience(0);
      setEducation("");
      setSourceUrl("");

      await refresh();
      setNotice("Job saved successfully.");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Could not save job."
      );
    } finally {
      setBusy(false);
    }
  }

  async function analyze(jobId) {
    setBusy(true);
    setError("");
    setNotice("");

    try {
      const result = await getMatches(jobId);
      setMatches(result.matches || []);
      setActiveMatch(result.matches?.[0] || null);
      setActiveSection("analysis");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Analysis failed."
      );
    } finally {
      setBusy(false);
    }
  }

  async function removeResume(id) {
    if (!window.confirm("Delete this resume?")) return;

    try {
      await deleteResume(id);
      await refresh();
      setMatches([]);
      setActiveMatch(null);
      setNotice("Resume deleted.");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Could not delete resume."
      );
    }
  }

  async function removeJob(id) {
    if (!window.confirm("Delete this saved job?")) return;

    try {
      await deleteJob(id);
      await refresh();
      setNotice("Job deleted.");
    } catch (err) {
      setError(
        err.response?.data?.detail || "Could not delete job."
      );
    }
  }

  async function signOut() {
    try {
      await logout();
    } finally {
      setUser(null);
      setResumes([]);
      setJobs([]);
      setSelectedResume("");
      setMatches([]);
      setActiveMatch(null);
    }
  }

  const resume = resumes.find(
    (item) => String(item.id) === selectedResume
  );

  const navigation = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "resumes", label: "My Resumes", icon: FileText },
    { id: "jobs", label: "Job Workspace", icon: BriefcaseBusiness },
    { id: "analysis", label: "Match Analysis", icon: Target },
    { id: "insights", label: "AI Insights", icon: BrainCircuit },
  ];

  if (!user) {
    return (
      <main className="auth-page">
        <div className="auth-glow auth-glow-one" />
        <div className="auth-glow auth-glow-two" />

        <section className="auth-card">
          <div className="auth-logo">
            <BrainCircuit size={30} />
          </div>

          <span className="eyebrow">YOUR CAREER INTELLIGENCE PLATFORM</span>

          <h1>
            Make your next move
            <span> your best move.</span>
          </h1>

          <p className="auth-description">
            Understand your resume, discover opportunities and
            improve your job readiness with AI-powered insights.
          </p>

          <div className="auth-login">
            <GoogleLogin
              onSuccess={signIn}
              onError={() => setError("Google sign-in failed.")}
            />
          </div>

          {error && <p className="error">{error}</p>}

          <div className="auth-security">
            <ShieldCheck size={15} />
            Secure Google authentication
          </div>
        </section>
      </main>
    );
  }

  return (
    <div className="dashboard">
      <aside className="sidebar">
        <a className="sidebar-brand" href="#overview">
          <div className="brand-icon">
            <BrainCircuit size={23} />
          </div>
          <span>Smart<span>Match</span></span>
        </a>

        <div className="sidebar-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {navigation.map((item) => {
            const Icon = item.icon;

            return (
              <button
                key={item.id}
                className={`nav-item ${
                  activeSection === item.id ? "active" : ""
                }`}
                onClick={() => setActiveSection(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
                {activeSection === item.id && (
                  <ChevronRight size={15} className="nav-arrow" />
                )}
              </button>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <Sparkles size={19} />
            <strong>Career growth starts here.</strong>
            <p>Keep improving your resume and tracking your opportunities.</p>
          </div>

          <div className="sidebar-user">
            {user.picture ? (
              <img src={user.picture} alt="Profile" />
            ) : (
              <div className="avatar-fallback">
                <UserRound size={19} />
              </div>
            )}

            <div className="sidebar-user-info">
              <strong>{user.name || "User"}</strong>
              <span>{user.email || ""}</span>
            </div>

            <button
              className="icon-button logout-button"
              onClick={signOut}
              title="Sign out"
            >
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="topbar-overline">PERSONAL WORKSPACE</span>
            <h2>
              {navigation.find((n) => n.id === activeSection)?.label ||
                "Overview"}
            </h2>
          </div>

          <div className="topbar-right">
            <div className="online-indicator">
              <span />
              Workspace active
            </div>
            {user.picture ? (
              <img className="topbar-avatar" src={user.picture} alt="" />
            ) : (
              <div className="topbar-avatar avatar-fallback">
                <UserRound size={18} />
              </div>
            )}
          </div>
        </header>

        <div className="page-content">
          {error && (
            <div className="alert alert-error">
              {error}
              <button onClick={() => setError("")}>Dismiss</button>
            </div>
          )}

          {notice && (
            <div className="alert alert-success">
              {notice}
              <button onClick={() => setNotice("")}>Dismiss</button>
            </div>
          )}

          {(activeSection === "overview" ||
            activeSection === "resumes") && (
            <>
              <section className="welcome-section">
                <div>
                  <span className="eyebrow">YOUR CAREER, BETTER ALIGNED</span>
                  <h1>
                    Welcome back, {user.name?.split(" ")[0] || "there"}.
                  </h1>
                  <p>
                    Your resume and job search intelligence, all in one place.
                  </p>
                </div>

                <div className="welcome-decoration">
                  <BrainCircuit size={58} strokeWidth={1.1} />
                </div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-icon green">
                    <FileText size={20} />
                  </div>
                  <span>Uploaded resumes</span>
                  <strong>{resumes.length}</strong>
                  <small>Documents in your workspace</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon blue">
                    <BriefcaseBusiness size={20} />
                  </div>
                  <span>Saved opportunities</span>
                  <strong>{jobs.length}</strong>
                  <small>Jobs in your workspace</small>
                </div>

                <div className="stat-card">
                  <div className="stat-icon purple">
                    <Target size={20} />
                  </div>
                  <span>Latest analysis</span>
                  <strong>
                    {activeMatch ? `${activeMatch.score}%` : "—"}
                  </strong>
                  <small>Most recently selected match</small>
                </div>
              </section>

              <div className="content-grid">
                <section className="panel resume-panel">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">DOCUMENT MANAGEMENT</span>
                      <h2>Your resumes</h2>
                    </div>
                    <FileText size={22} />
                  </div>

                  <form onSubmit={doUpload} className="upload-area">
                    <div className="upload-icon">
                      <Upload size={25} />
                    </div>
                    <h3>Upload your resume</h3>
                    <p>PDF format · Maximum file size 10 MB</p>

                    <label className="file-picker">
                      <input
                        type="file"
                        accept="application/pdf"
                        onChange={(e) =>
                          setFile(e.target.files?.[0] || null)
                        }
                      />
                      <FileText size={16} />
                      {file ? file.name : "Choose PDF"}
                    </label>

                    <button
                      className="primary-button upload-button"
                      disabled={!file || busy}
                    >
                      {busy ? "Uploading..." : "Upload resume"}
                      <ArrowUpRight size={16} />
                    </button>
                  </form>

                  <div className="resume-list">
                    {resumes.length === 0 ? (
                      <div className="empty-state">
                        No resumes uploaded yet.
                      </div>
                    ) : (
                      resumes.map((item) => (
                        <div
                          className={`resume-row ${
                            String(item.id) === selectedResume
                              ? "selected"
                              : ""
                          }`}
                          key={item.id}
                        >
                          <button
                            className="resume-select"
                            onClick={() => setSelectedResume(String(item.id))}
                          >
                            <FileText size={18} />
                            <span>{item.filename}</span>
                          </button>

                          <button
                            className="icon-button danger-button"
                            onClick={() => removeResume(item.id)}
                            title="Delete resume"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </section>

                <section className="panel workspace-panel">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">RESUME INTELLIGENCE</span>
                      <h2>Resume insights</h2>
                    </div>
                    <BrainCircuit size={22} />
                  </div>

                  {resume ? (
                    <>
                      <div className="active-resume">
                        <FileText size={18} />
                        <div>
                          <strong>{resume.filename}</strong>
                          <span>Currently selected resume</span>
                        </div>
                      </div>

                      <ResumeInsights resume={resume} />
                    </>
                  ) : (
                    <div className="empty-state large">
                      <FileText size={32} />
                      <h3>No active resume</h3>
                      <p>Upload or select a resume to see its intelligence report.</p>
                    </div>
                  )}
                </section>
              </div>
            </>
          )}

          {activeSection === "jobs" && (
            <>
              <section className="page-intro">
                <span className="eyebrow">OPPORTUNITY MANAGEMENT</span>
                <h1>Build your job workspace.</h1>
                <p>Import job descriptions and save opportunities to analyse.</p>
              </section>

              <section className="panel">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">AUTOMATED IMPORT</span>
                    <h2>Import job from URL</h2>
                  </div>
                  <ArrowUpRight size={22} />
                </div>

                <JobUrlInput onExtract={applyExtracted} />
              </section>

              <form className="panel job-form" onSubmit={saveJob}>
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">MANUAL ENTRY</span>
                    <h2>Add job manually</h2>
                  </div>
                  <Plus size={22} />
                </div>

                <label>Job title</label>
                <input
                  required
                  minLength="2"
                  placeholder="e.g. Software Development Engineer Intern"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />

                <label>Job description</label>
                <textarea
                  required
                  minLength="30"
                  rows="7"
                  placeholder="Paste the complete job description..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />

                <div className="form-row">
                  <div>
                    <label>Minimum experience (years)</label>
                    <input
                      type="number"
                      min="0"
                      max="50"
                      value={experience}
                      onChange={(e) => setExperience(e.target.value)}
                    />
                  </div>

                  <div>
                    <label>Required education</label>
                    <input
                      placeholder="e.g. B.Tech / Bachelor's"
                      value={education}
                      onChange={(e) => setEducation(e.target.value)}
                    />
                  </div>
                </div>

                <button className="primary-button" disabled={busy}>
                  {busy ? "Saving..." : "Save job"}
                  <ArrowUpRight size={16} />
                </button>
              </form>

              <section className="panel">
                <div className="section-heading">
                  <div>
                    <span className="eyebrow">YOUR OPPORTUNITIES</span>
                    <h2>Saved jobs ({jobs.length})</h2>
                  </div>
                  <BriefcaseBusiness size={22} />
                </div>

                {jobs.length === 0 ? (
                  <div className="empty-state">No saved jobs yet.</div>
                ) : (
                  jobs.map((job) => (
                    <article className="job-card" key={job.id}>
                      <div className="job-card-info">
                        <h3>{job.title}</h3>
                        <div className="chips">
                          {(job.skills || []).slice(0, 8).map((skill) => (
                            <span className="chip" key={skill}>{skill}</span>
                          ))}
                        </div>
                      </div>

                      <div className="job-actions">
                        <button
                          className="primary-button"
                          onClick={() => analyze(job.id)}
                          disabled={busy}
                        >
                          Analyse match <ArrowUpRight size={15} />
                        </button>
                        <button
                          className="icon-button danger-button"
                          onClick={() => removeJob(job.id)}
                          title="Delete job"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </article>
                  ))
                )}
              </section>
            </>
          )}

          {activeSection === "analysis" && (
            <>
              <section className="page-intro">
                <span className="eyebrow">AI-POWERED EVALUATION</span>
                <h1>Resume match analysis.</h1>
                <p>Compare your resumes against saved job descriptions.</p>
              </section>

              <section className="panel">
                <h2>Choose a job to analyse</h2>
                {jobs.length === 0 ? (
                  <div className="empty-state">Save a job first to begin analysis.</div>
                ) : (
                  jobs.map((job) => (
                    <article className="job-card" key={job.id}>
                      <h3>{job.title}</h3>
                      <button
                        className="primary-button"
                        onClick={() => analyze(job.id)}
                        disabled={busy}
                      >
                        Analyse resumes <ArrowUpRight size={15} />
                      </button>
                    </article>
                  ))
                )}
              </section>

              {matches.length > 0 && (
                <section className="panel">
                  <div className="section-heading">
                    <div>
                      <span className="eyebrow">MATCH RESULTS</span>
                      <h2>Resume ranking</h2>
                    </div>
                    <Target size={22} />
                  </div>

                  {matches.map((match) => (
                    <button
                      className={`match-row ${
                        activeMatch?.resume_id === match.resume_id
                          ? "selected"
                          : ""
                      }`}
                      key={match.resume_id}
                      onClick={() => setActiveMatch(match)}
                    >
                      <span>{match.filename}</span>
                      <strong>{match.score}%</strong>
                    </button>
                  ))}

                  <MatchAnalysis match={activeMatch} />
                </section>
              )}
            </>
          )}

          {activeSection === "insights" && (
            <>
              <section className="page-intro">
                <span className="eyebrow">PERSONALISED CAREER INTELLIGENCE</span>
                <h1>AI-powered insights.</h1>
                <p>Understand your skill gaps and improve your resume.</p>
              </section>

              {!resume ? (
                <section className="panel empty-state">
                  Upload or select a resume to access your insights.
                </section>
              ) : (
                <>
                  <JobRecommendations resumeId={resume.id} />
                  <SkillGapAnalysis resumeId={resume.id} />
                  <ResumeAssistant resumeId={resume.id} jobs={jobs} />
                </>
              )}
            </>
          )}
        </div>

        <footer className="dashboard-footer">
          <span>SmartMatch</span>
          <span>Resume intelligence, built for better opportunities.</span>
        </footer>
      </main>
    </div>
  );
}
