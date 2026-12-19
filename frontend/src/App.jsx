
import { useEffect, useState } from 'react'
import {
  Activity, Upload, FileText, BriefcaseBusiness,
  Sparkles, Trash2, CheckCircle2, AlertCircle,
  ArrowRight, Target, BrainCircuit, TrendingUp,
  RefreshCw, Clock3, ChevronRight, Zap
} from 'lucide-react'
import api from './api'

const cx = (...classes) => classes.filter(Boolean).join(' ')

function Card({ children, className = '' }) {
  return (
    <section className={cx(
      'rounded-2xl border border-slate-800 bg-slate-900/60 p-5',
      className
    )}>
      {children}
    </section>
  )
}

function ScoreBar({ label, value }) {
  const score = Math.max(0, Math.min(100, Number(value) || 0))

  return (
    <div>
      <div className="mb-2 flex justify-between text-xs">
        <span className="text-slate-400">{label}</span>
        <span className="font-medium text-white">{score.toFixed(1)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-emerald-400 transition-all duration-700"
          style={{ width: `${score}%` }}
        />
      </div>
    </div>
  )
}

function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="flex flex-col items-center py-12 text-center">
      <div className="rounded-2xl bg-emerald-500/10 p-4 text-emerald-300">
        <Icon size={28} />
      </div>
      <h3 className="mt-4 font-medium text-white">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-slate-500">
        {description}
      </p>
    </div>
  )
}

export default function App() {
  const [resumes, setResumes] = useState([])
  const [selectedResume, setSelectedResume] = useState('')
  const [file, setFile] = useState(null)

  const [jobTitle, setJobTitle] = useState('')
  const [description, setDescription] = useState('')

  const [result, setResult] = useState(null)
  const [activeTab, setActiveTab] = useState('analyze')

  const [loading, setLoading] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const refreshResumes = async () => {
    try {
      const response = await api.get('/api/resumes')
      setResumes(response.data)

      setSelectedResume(current => {
        if (response.data.some(r => String(r.id) === current)) {
          return current
        }
        return response.data.length
          ? String(response.data[0].id)
          : ''
      })
    } catch (err) {
      setError(err.response?.data?.detail || 'Unable to load your resumes.')
    }
  }

  useEffect(() => {
    refreshResumes()
  }, [])

  const selectedResumeData = resumes.find(
    r => String(r.id) === selectedResume
  )

  const uploadResume = async (event) => {
    event.preventDefault()

    if (!file) {
      setError('Please select a PDF resume.')
      return
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('Resume must be smaller than 10 MB.')
      return
    }

    setUploading(true)
    setError('')
    setMessage('')

    try {
      const formData = new FormData()
      formData.append('file', file)

      const response = await api.post('/api/resumes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      setMessage('Resume uploaded successfully.')
      setFile(null)

      await refreshResumes()
      setSelectedResume(String(response.data.id))
    } catch (err) {
      setError(
        err.response?.data?.detail || 'Resume upload failed.'
      )
    } finally {
      setUploading(false)
    }
  }

  const analyzeJob = async (event) => {
    event.preventDefault()

    setError('')
    setMessage('')
    setResult(null)

    if (!selectedResume) {
      setError('Upload and select a resume first.')
      return
    }

    if (description.trim().length < 30) {
      setError('Please provide a job description of at least 30 characters.')
      return
    }

    setLoading(true)

    try {
      const title = jobTitle.trim() || 'Job opportunity'

      // Save the job under the authenticated user.
      const jobResponse = await api.post('/api/jobs', {
        title,
        description,
        min_experience: 0,
        education: ''
      })

      // Run the existing matching engine.
      const matchResponse = await api.get(
        `/api/jobs/${jobResponse.data.id}/matches`
      )

      const match = matchResponse.data.matches.find(
        item => String(item.resume_id) === selectedResume
      )

      if (!match) {
        throw new Error('No matching result found for this resume.')
      }

      setResult({
        ...match,
        job: matchResponse.data.job,
        jobId: jobResponse.data.id
      })

      setMessage('Your compatibility report is ready.')
      setActiveTab('analyze')

    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.message ||
        'Unable to analyze this job.'
      )
    } finally {
      setLoading(false)
    }
  }

  const deleteResume = async (id) => {
    if (!window.confirm('Delete this resume?')) return

    try {
      await api.delete(`/api/resumes/${id}`)

      if (selectedResume === String(id)) {
        setSelectedResume('')
      }

      setResult(null)
      setMessage('Resume deleted.')
      await refreshResumes()
    } catch (err) {
      setError(err.response?.data?.detail || 'Could not delete resume.')
    }
  }

  const recommendations = result
    ? [
        ...result.missing_skills.map(skill =>
          `Consider learning or demonstrating ${skill} through a practical project.`
        ),
        ...(result.experience_score < 100
          ? ['Highlight relevant internships, projects and practical experience in your resume.']
          : []),
        ...(result.semantic_score < 60
          ? ['Use more job-relevant terminology when describing your existing experience and projects.']
          : []),
        ...(result.matched_skills.length
          ? ['Bring your strongest matching technical skills closer to the top of your resume.']
          : [])
      ]
    : []

  const navigation = [
    { id: 'analyze', label: 'Analyze a job', icon: Target },
    { id: 'resumes', label: 'My resumes', icon: FileText }
  ]

  return (
    <div className="min-h-screen bg-[#07130f] text-slate-200">

      {/* Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 flex-col border-r border-slate-800 bg-[#0a1913] p-5 lg:flex">
        <div className="flex items-center gap-3 px-2 py-3">
          <div className="rounded-xl bg-emerald-500 p-2 text-white">
            <Activity size={22} />
          </div>
          <div>
            <div className="font-semibold text-white">SmartMatch</div>
            <div className="text-[10px] uppercase tracking-[.2em] text-slate-500">
              Career intelligence
            </div>
          </div>
        </div>

        <div className="mt-10 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-600">
          Workspace
        </div>

        <nav className="mt-3 space-y-1">
          {navigation.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cx(
                'flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition',
                activeTab === item.id
                  ? 'bg-emerald-500/15 text-emerald-200'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-white'
              )}
            >
              <item.icon size={18} />
              {item.label}
              {activeTab === item.id && (
                <ChevronRight size={15} className="ml-auto" />
              )}
            </button>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl border border-emerald-400/15 bg-emerald-500/5 p-4">
          <Sparkles size={18} className="text-emerald-300" />
          <p className="mt-3 text-sm font-medium text-white">
            Your career copilot
          </p>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Understand your job compatibility and discover ways to improve.
          </p>
        </div>
      </aside>

      {/* Main */}
      <main className="lg:pl-64">

        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-[#07130f]/90 px-5 py-4 backdrop-blur md:px-8">
          <div>
            <p className="text-xs text-slate-500">
              Workspace / {navigation.find(n => n.id === activeTab)?.label}
            </p>
            <h1 className="mt-1 font-semibold text-white">
              {activeTab === 'analyze' ? 'Job compatibility' : 'Resume library'}
            </h1>
          </div>

          <button
            onClick={refreshResumes}
            className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"
          >
            <RefreshCw size={14} />
            Refresh
          </button>
        </header>

        {/* Mobile navigation */}
        <div className="flex gap-2 overflow-x-auto border-b border-slate-800 px-4 py-3 lg:hidden">
          {navigation.map(item => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={cx(
                'whitespace-nowrap rounded-lg px-4 py-2 text-xs',
                activeTab === item.id
                  ? 'bg-emerald-500/20 text-emerald-200'
                  : 'text-slate-400'
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="mx-auto max-w-7xl space-y-6 p-5 md:p-8">

          {(error || message) && (
            <div className={cx(
              'flex items-center gap-3 rounded-xl border p-4 text-sm',
              error
                ? 'border-rose-500/20 bg-rose-500/10 text-rose-200'
                : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200'
            )}>
              {error
                ? <AlertCircle size={18} />
                : <CheckCircle2 size={18} />}
              <span>{error || message}</span>
              <button
                onClick={() => { setError(''); setMessage('') }}
                className="ml-auto"
              >
                ×
              </button>
            </div>
          )}

          {/* Analyze page */}
          {activeTab === 'analyze' && (
            <>
              <div>
                <p className="text-sm font-medium text-emerald-300">
                  Your personal career assistant
                </p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-white">
                  Find your next opportunity.
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-400">
                  Upload your resume, paste a job description and discover
                  how well your profile matches the opportunity.
                </p>
              </div>

              <div className="grid gap-5 xl:grid-cols-2">

                {/* Resume selection */}
                <Card>
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-300">
                      <FileText size={21} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">
                        01. Your resume
                      </h3>
                      <p className="text-xs text-slate-500">
                        Select an existing resume or upload a new one.
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    <label className="mb-2 block text-xs text-slate-400">
                      Select resume
                    </label>

                    <select
                      value={selectedResume}
                      onChange={e => setSelectedResume(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400"
                    >
                      <option value="">Choose your resume</option>
                      {resumes.map(r => (
                        <option key={r.id} value={r.id}>
                          {r.filename}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedResumeData && (
                    <div className="mt-4 rounded-xl bg-emerald-500/5 p-4">
                      <div className="flex items-center gap-2 text-sm text-emerald-200">
                        <CheckCircle2 size={16} />
                        Resume selected
                      </div>
                      <p className="mt-2 text-xs text-slate-400">
                        {selectedResumeData.skills.length} skills detected
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {selectedResumeData.skills.slice(0, 8).map(skill => (
                          <span key={skill} className="rounded-full bg-slate-800 px-2 py-1 text-[10px] text-slate-300">
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  <form onSubmit={uploadResume} className="mt-5 border-t border-slate-800 pt-5">
                    <label className="mb-2 block text-xs text-slate-400">
                      Upload another PDF
                    </label>
                    <input
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={e => setFile(e.target.files?.[0] || null)}
                      className="block w-full text-xs text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-emerald-500/15 file:px-3 file:py-2 file:text-emerald-200"
                    />
                    <button
                      disabled={uploading || !file}
                      className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 py-2.5 text-sm text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Upload size={16} />
                      {uploading ? 'Uploading...' : 'Upload resume'}
                    </button>
                  </form>
                </Card>

                {/* Job input */}
                <Card>
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-300">
                      <BriefcaseBusiness size={21} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">
                        02. Job opportunity
                      </h3>
                      <p className="text-xs text-slate-500">
                        Add the job you want to apply for.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={analyzeJob} className="mt-6 space-y-4">
                    <label className="block text-xs text-slate-400">
                      Job title (optional)
                      <input
                        value={jobTitle}
                        onChange={e => setJobTitle(e.target.value)}
                        placeholder="e.g. Software Engineer Intern"
                        className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400"
                      />
                    </label>

                    <label className="block text-xs text-slate-400">
                      Job description
                      <textarea
                        required
                        minLength={30}
                        rows={9}
                        value={description}
                        onChange={e => setDescription(e.target.value)}
                        placeholder="Paste the complete job description here, including responsibilities, required skills and qualifications..."
                        className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-emerald-400"
                      />
                    </label>

                    <p className="text-[11px] leading-5 text-slate-500">
                      Job URL extraction is not connected yet. For now,
                      paste the job description from the opening.
                    </p>

                    <button
                      disabled={loading || uploading || !selectedResume}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-3 text-sm font-semibold text-white transition hover:bg-emerald-400 disabled:opacity-50"
                    >
                      {loading ? (
                        <>
                          <Activity className="animate-spin" size={17} />
                          Analyzing compatibility...
                        </>
                      ) : (
                        <>
                          <Sparkles size={17} />
                          Analyze my compatibility
                          <ArrowRight size={16} />
                        </>
                      )}
                    </button>
                  </form>
                </Card>
              </div>

              {/* Results */}
              {result && (
                <div className="space-y-5">

                  <div className="flex items-center gap-2">
                    <BrainCircuit className="text-emerald-300" size={21} />
                    <h2 className="text-xl font-semibold text-white">
                      Your compatibility report
                    </h2>
                  </div>

                  <Card>
                    <div className="grid gap-6 md:grid-cols-[220px_1fr] md:items-center">
                      <div className="flex flex-col items-center justify-center rounded-2xl bg-emerald-500/5 p-6">
                        <div className="text-5xl font-bold tracking-tight text-white">
                          {result.score.toFixed(1)}%
                        </div>
                        <p className="mt-2 text-xs text-slate-400">
                          Overall compatibility
                        </p>
                        <span className="mt-3 rounded-full bg-emerald-500/15 px-3 py-1 text-xs text-emerald-200">
                          {result.score >= 80
                            ? 'Strong match'
                            : result.score >= 60
                              ? 'Moderate match'
                              : 'Needs improvement'}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-semibold text-white">
                          {result.job?.title || jobTitle || 'Job opportunity'}
                        </h3>
                        <p className="mt-2 text-xs text-slate-500">
                          Based on your selected resume and job requirements.
                        </p>

                        <div className="mt-6 space-y-5">
                          <ScoreBar
                            label="Semantic similarity"
                            value={result.semantic_score}
                          />
                          <ScoreBar
                            label="Skills compatibility"
                            value={result.skills_score}
                          />
                          <ScoreBar
                            label="Experience compatibility"
                            value={result.experience_score}
                          />
                          <ScoreBar
                            label="Education compatibility"
                            value={result.education_score}
                          />
                        </div>
                      </div>
                    </div>
                  </Card>

                  <div className="grid gap-5 md:grid-cols-2">
                    <Card>
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="text-emerald-400" size={19} />
                        <h3 className="font-semibold text-white">
                          Skills you already have
                        </h3>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {result.matched_skills.length ? (
                          result.matched_skills.map(skill => (
                            <span key={skill} className="rounded-full bg-emerald-500/10 px-3 py-2 text-xs text-emerald-300">
                              {skill}
                            </span>
                          ))
                        ) : (
                          <p className="text-sm text-slate-500">
                            No matching skills detected.
                          </p>
                        )}
                      </div>
                    </Card>

                    <Card>
                      <div className="flex items-center gap-2">
                        <Target className="text-amber-400" size={19} />
                        <h3 className="font-semibold text-white">
                          Skills to improve
                        </h3>
                      </div>

                      <div className="mt-5 flex flex-wrap gap-2">
                        {result.missing_skills.length ? (
                          result.missing_skills.map(skill => (
                            <span key={skill} className="rounded-full bg-amber-500/10 px-3 py-2 text-xs text-amber-300">
                              {skill}
                            </span>
                          ))
                        ) : (
                          <p className="text-sm text-slate-500">
                            No missing skills detected.
                          </p>
                        )}
                      </div>
                    </Card>
                  </div>

                  <Card>
                    <div className="flex items-center gap-2">
                      <TrendingUp className="text-emerald-300" size={20} />
                      <h3 className="font-semibold text-white">
                        Personalized recommendations
                      </h3>
                    </div>

                    <div className="mt-5 space-y-3">
                      {recommendations.length ? (
                        recommendations.map((item, index) => (
                          <div key={index} className="flex items-start gap-3 rounded-xl bg-slate-950/50 p-3">
                            <Zap className="mt-0.5 shrink-0 text-amber-300" size={16} />
                            <p className="text-sm leading-6 text-slate-300">
                              {item}
                            </p>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-slate-500">
                          Your resume covers the detected job requirements.
                          Continue improving your project and experience descriptions.
                        </p>
                      )}
                    </div>
                  </Card>

                  <p className="text-xs leading-5 text-slate-500">
                    This percentage is an experimental compatibility estimate,
                    not a probability of selection or an employment guarantee.
                    Recommendations are based on detected resume and job-description
                    information.
                  </p>
                </div>
              )}

              {!result && (
                <Card>
                  <EmptyState
                    icon={BrainCircuit}
                    title="Your analysis will appear here"
                    description="Select a resume, paste a job description and run your first compatibility analysis."
                  />
                </Card>
              )}
            </>
          )}

          {/* Resume library */}
          {activeTab === 'resumes' && (
            <>
              <div>
                <h2 className="text-2xl font-semibold text-white">
                  My resumes
                </h2>
                <p className="mt-2 text-sm text-slate-500">
                  Manage your personal resume collection.
                </p>
              </div>

              <Card>
                {resumes.length ? (
                  <div className="space-y-3">
                    {resumes.map(resume => (
                      <div
                        key={resume.id}
                        className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-4"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div className="rounded-xl bg-emerald-500/10 p-3 text-emerald-300">
                            <FileText size={20} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-white">
                              {resume.filename}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {resume.skills.length} skills detected · {resume.experience_years} years experience
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedResume(String(resume.id))
                              setActiveTab('analyze')
                            }}
                            className="rounded-lg bg-emerald-500/10 px-3 py-2 text-xs text-emerald-200 hover:bg-emerald-500/20"
                          >
                            Select
                          </button>
                          <button
                            onClick={() => deleteResume(resume.id)}
                            className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"
                            title="Delete resume"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState
                    icon={FileText}
                    title="No resumes uploaded"
                    description="Upload your first resume from the Analyze a job section."
                  />
                )}
              </Card>
            </>
          )}

          <footer className="border-t border-slate-800 pt-5 text-center text-xs text-slate-600">
            SmartMatch · AI-powered career intelligence
          </footer>
        </div>
      </main>
    </div>
  )
}
