import { useEffect, useMemo, useState } from 'react'
import { Activity, BriefcaseBusiness, FileText, LayoutDashboard, Plus, Upload, Trash2, Search, Sparkles, Users, X, RefreshCw, AlertCircle, CheckCircle2, ChevronRight, GraduationCap } from 'lucide-react'
import api from './api'

const initialStats = { total_resumes: 0, total_jobs: 0 }
const cx = (...items) => items.filter(Boolean).join(' ')

function StatCard({ icon: Icon, label, value, note }) {
  return <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
    <div className="flex items-center justify-between"><span className="text-sm text-slate-400">{label}</span><span className="rounded-xl bg-indigo-500/10 p-2 text-indigo-300"><Icon size={19}/></span></div>
    <div className="mt-4 text-3xl font-semibold text-white">{value}</div><div className="mt-1 text-xs text-slate-500">{note}</div>
  </div>
}

function ScoreBar({ label, value }) {
  return <div><div className="mb-1 flex justify-between text-xs"><span className="text-slate-400">{label}</span><span className="text-slate-200">{Number(value).toFixed(1)}%</span></div><div className="h-1.5 overflow-hidden rounded-full bg-slate-800"><div className="h-full rounded-full bg-indigo-400" style={{ width: `${Math.max(0, Math.min(100, value))}%` }}/></div></div>
}

export default function App() {
  const [stats, setStats] = useState(initialStats)
  const [resumes, setResumes] = useState([])
  const [jobs, setJobs] = useState([])
  const [selectedJob, setSelectedJob] = useState('')
  const [matches, setMatches] = useState([])
  const [matchJob, setMatchJob] = useState(null)
  const [file, setFile] = useState(null)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [experience, setExperience] = useState('0')
  const [education, setEducation] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [tab, setTab] = useState('overview')

  const refresh = async () => {
    try {
      const [s, r, j] = await Promise.all([api.get('/api/dashboard'), api.get('/api/resumes'), api.get('/api/jobs')])
      setStats(s.data); setResumes(r.data); setJobs(j.data)
      if (!selectedJob && j.data.length) setSelectedJob(String(j.data[0].id))
    } catch { setError('Cannot connect to the backend. Make sure FastAPI is running on port 8000.') }
  }
  useEffect(() => { refresh() }, [])
  useEffect(() => { if (selectedJob) loadMatches(selectedJob) }, [selectedJob])

  const loadMatches = async (id) => {
    try { const response = await api.get(`/api/jobs/${id}/matches`); setMatches(response.data.matches); setMatchJob(response.data.job) }
    catch { setMatches([]); setMatchJob(null) }
  }
  const notify = (text) => { setMessage(text); setError(''); window.setTimeout(() => setMessage(''), 3500) }
  const fail = (err) => { setError(err.response?.data?.detail || err.message || 'Something went wrong.'); setMessage('') }

  const upload = async (event) => {
    event.preventDefault()
    if (!file) return setError('Choose a PDF resume first.')
    setBusy(true); setError(''); setMessage('')
    try {
      const body = new FormData(); body.append('file', file)
      const response = await api.post('/api/resumes', body)
      notify(`${response.data.filename} uploaded successfully.`); setFile(null)
      event.target.reset(); await refresh()
      if (selectedJob) await loadMatches(selectedJob)
    } catch (err) { fail(err) } finally { setBusy(false) }
  }
  const createJob = async (event) => {
    event.preventDefault(); setBusy(true); setError(''); setMessage('')
    try {
      const response = await api.post('/api/jobs', { title, description, min_experience: Number(experience), education })
      notify('Job description saved.'); setTitle(''); setDescription(''); setExperience('0'); setEducation('')
      await refresh(); setSelectedJob(String(response.data.id)); setTab('rankings')
    } catch (err) { fail(err) } finally { setBusy(false) }
  }
  const removeResume = async (id) => {
    if (!window.confirm('Delete this resume?')) return
    try { await api.delete(`/api/resumes/${id}`); notify('Resume deleted.'); await refresh(); if (selectedJob) await loadMatches(selectedJob) } catch (err) { fail(err) }
  }
  const removeJob = async (id) => {
    if (!window.confirm('Delete this job description?')) return
    try { await api.delete(`/api/jobs/${id}`); notify('Job deleted.'); setSelectedJob(''); setMatches([]); await refresh() } catch (err) { fail(err) }
  }
  const filteredResumes = useMemo(() => resumes.filter(r => r.filename.toLowerCase().includes(query.toLowerCase())), [resumes, query])

  const nav = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'resumes', label: 'Resumes', icon: FileText },
    { id: 'jobs', label: 'Job descriptions', icon: BriefcaseBusiness },
    { id: 'rankings', label: 'Candidate rankings', icon: Sparkles },
  ]
  return <div className="min-h-screen bg-[#080e1b] text-slate-200">
    <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 border-r border-slate-800 bg-[#0b1220] p-5 lg:flex lg:flex-col">
      <div className="flex items-center gap-3 px-2 py-3"><div className="rounded-xl bg-indigo-500 p-2 text-white"><Activity size={21}/></div><div><div className="font-semibold tracking-wide text-white">SmartMatch</div><div className="text-[10px] uppercase tracking-[.2em] text-slate-500">Resume intelligence</div></div></div>
      <div className="mt-10 text-[10px] font-semibold uppercase tracking-[.2em] text-slate-600">Workspace</div>
      <nav className="mt-3 space-y-1">{nav.map(item => <button key={item.id} onClick={() => setTab(item.id)} className={cx('flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm transition', tab === item.id ? 'bg-indigo-500/15 text-indigo-200' : 'text-slate-400 hover:bg-slate-800/70 hover:text-white')}><item.icon size={17}/>{item.label}{tab === item.id && <ChevronRight className="ml-auto" size={15}/>}</button>)}</nav>
      <div className="mt-auto rounded-2xl border border-indigo-400/15 bg-indigo-500/5 p-4"><div className="flex items-center gap-2 text-sm font-medium text-indigo-200"><Sparkles size={15}/> Matching engine</div><p className="mt-2 text-xs leading-5 text-slate-500">Transparent relevance scoring to support human review.</p></div>
    </aside>
    <main className="lg:pl-64">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800 bg-[#080e1b]/90 px-5 py-4 backdrop-blur md:px-8"><div><div className="text-xs text-slate-500">Workspace / {nav.find(n => n.id === tab)?.label}</div><h1 className="mt-1 text-lg font-semibold text-white">{tab === 'overview' ? 'Dashboard' : nav.find(n => n.id === tab)?.label}</h1></div><button onClick={refresh} className="flex items-center gap-2 rounded-xl border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800"><RefreshCw size={14}/> Refresh</button></header>
      <div className="border-b border-slate-800 bg-[#0b1220] px-4 py-2 lg:hidden"><div className="flex gap-1 overflow-x-auto">{nav.map(n => <button key={n.id} onClick={() => setTab(n.id)} className={cx('whitespace-nowrap rounded-lg px-3 py-2 text-xs', tab === n.id ? 'bg-indigo-500/20 text-indigo-200' : 'text-slate-400')}>{n.label}</button>)}</div></div>
      <div className="mx-auto max-w-7xl p-5 md:p-8">
        {(message || error) && <div className={cx('mb-5 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm', error ? 'border-rose-500/20 bg-rose-500/10 text-rose-200' : 'border-emerald-500/20 bg-emerald-500/10 text-emerald-200')}>{error ? <AlertCircle size={17}/> : <CheckCircle2 size={17}/>}<span>{error || message}</span><button className="ml-auto" onClick={() => { setError(''); setMessage('') }}><X size={15}/></button></div>}
        {tab === 'overview' && <>
          <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><div className="text-sm text-indigo-300">Welcome to SmartMatch</div><h2 className="mt-1 text-2xl font-semibold text-white">Your hiring workspace</h2><p className="mt-2 text-sm text-slate-500">Organize resumes, analyze job requirements, and compare candidate relevance.</p></div><button onClick={() => setTab('jobs')} className="flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-400"><Plus size={16}/> Create job</button></div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"><StatCard icon={Users} label="Resumes uploaded" value={stats.total_resumes} note="Candidate profiles stored"/><StatCard icon={BriefcaseBusiness} label="Job descriptions" value={stats.total_jobs} note="Roles available to match"/><StatCard icon={Sparkles} label="Matching engine" value="Ready" note="TF-IDF + skills-based scoring"/></div>
          <div className="mt-7 grid gap-5 xl:grid-cols-[1.1fr_.9fr]">
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"><div className="mb-4 flex items-center gap-2"><Upload size={18} className="text-indigo-300"/><h3 className="font-semibold text-white">Upload a resume</h3></div><form onSubmit={upload} className="rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-5"><input type="file" accept="application/pdf,.pdf" onChange={e => setFile(e.target.files?.[0] || null)} className="block w-full text-sm text-slate-400 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-500/15 file:px-3 file:py-2 file:text-xs file:font-medium file:text-indigo-200 hover:file:bg-indigo-500/25"/><p className="mt-3 text-xs text-slate-500">PDF only · Maximum 10 MB · Text-based PDFs</p><button disabled={busy} className="mt-4 w-full rounded-xl bg-indigo-500 px-4 py-2.5 text-sm font-medium text-white disabled:opacity-50">{busy ? 'Please wait…' : 'Upload and analyze'}</button></form></section>
            <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"><div className="mb-4 flex items-center justify-between"><h3 className="font-semibold text-white">Recent resumes</h3><button onClick={() => setTab('resumes')} className="text-xs text-indigo-300">View all</button></div>{resumes.slice(0, 5).length ? resumes.slice(0, 5).map(r => <div key={r.id} className="flex items-center gap-3 border-b border-slate-800 py-3 last:border-0"><div className="rounded-lg bg-slate-800 p-2 text-indigo-300"><FileText size={16}/></div><div className="min-w-0 flex-1"><div className="truncate text-sm text-slate-200">{r.filename}</div><div className="text-xs text-slate-500">{r.skills.length} skills detected</div></div></div>) : <p className="py-8 text-center text-sm text-slate-500">No resumes uploaded yet.</p>}</section>
          </div>
        </>}
        {tab === 'resumes' && <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"><div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="font-semibold text-white">Resume library</h2><p className="mt-1 text-xs text-slate-500">Uploaded PDF resumes and extracted profile signals.</p></div><div className="relative"><Search className="absolute left-3 top-2.5 text-slate-500" size={15}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search filename…" className="rounded-xl border border-slate-700 bg-slate-950 py-2 pl-9 pr-3 text-sm outline-none focus:border-indigo-400"/></div></div>{filteredResumes.length ? <div className="space-y-3">{filteredResumes.map(r => <div key={r.id} className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"><div className="flex items-start justify-between gap-3"><div className="flex min-w-0 items-center gap-3"><FileText className="shrink-0 text-indigo-300"/><div className="min-w-0"><div className="truncate text-sm font-medium text-white">{r.filename}</div><div className="mt-1 text-xs text-slate-500">{r.experience_years} years detected · {r.education || 'Education not detected'}</div></div></div><button onClick={() => removeResume(r.id)} title="Delete resume" className="rounded-lg p-2 text-slate-500 hover:bg-rose-500/10 hover:text-rose-300"><Trash2 size={16}/></button></div><div className="mt-3 flex flex-wrap gap-2">{r.skills.map(skill => <span key={skill} className="rounded-full bg-indigo-500/10 px-2.5 py-1 text-[11px] text-indigo-200">{skill}</span>)}</div></div>)}</div> : <p className="py-12 text-center text-sm text-slate-500">No matching resumes. Upload a PDF from the Overview tab.</p>}</section>}
        {tab === 'jobs' && <div className="grid gap-5 xl:grid-cols-[1fr_.9fr]"><section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"><h2 className="font-semibold text-white">Add a job description</h2><p className="mt-1 text-xs text-slate-500">Paste the role requirements to create a matching target.</p><form onSubmit={createJob} className="mt-5 space-y-4"><label className="block text-xs text-slate-400">Job title<input required minLength="2" value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Software Engineer Intern" className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"/></label><label className="block text-xs text-slate-400">Job description<textarea required minLength="30" rows="9" value={description} onChange={e => setDescription(e.target.value)} placeholder="Paste responsibilities, required skills, qualifications…" className="mt-2 w-full resize-y rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none focus:border-indigo-400"/></label><div className="grid gap-3 sm:grid-cols-2"><label className="block text-xs text-slate-400">Minimum experience (years)<input type="number" min="0" max="50" step="0.5" value={experience} onChange={e => setExperience(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none"/></label><label className="block text-xs text-slate-400">Education requirement (optional)<input value={education} onChange={e => setEducation(e.target.value)} placeholder="e.g. bachelor" className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white outline-none"/></label></div><button disabled={busy} className="w-full rounded-xl bg-indigo-500 px-4 py-3 text-sm font-medium text-white disabled:opacity-50">{busy ? 'Saving…' : 'Save job and rank candidates'}</button></form></section><section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"><h2 className="font-semibold text-white">Saved jobs</h2><div className="mt-4 space-y-3">{jobs.length ? jobs.map(j => <div key={j.id} className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"><div className="flex items-start justify-between gap-2"><button onClick={() => { setSelectedJob(String(j.id)); setTab('rankings') }} className="text-left"><div className="font-medium text-white">{j.title}</div><div className="mt-1 text-xs text-slate-500">{j.skills.length} skills detected · {j.min_experience} years minimum</div></button><button onClick={() => removeJob(j.id)} className="p-2 text-slate-500 hover:text-rose-300"><Trash2 size={15}/></button></div><div className="mt-3 flex flex-wrap gap-1.5">{j.skills.slice(0, 8).map(s => <span key={s} className="rounded-full bg-slate-800 px-2 py-1 text-[10px] text-slate-400">{s}</span>)}</div></div>) : <p className="py-10 text-center text-sm text-slate-500">No job descriptions added yet.</p>}</div></section></div>}
        {tab === 'rankings' && <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-5"><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="font-semibold text-white">Candidate rankings</h2><p className="mt-1 text-xs text-slate-500">Compare resume relevance against a saved job description.</p></div><select value={selectedJob} onChange={e => setSelectedJob(e.target.value)} className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none"><option value="">Select a job</option>{jobs.map(j => <option key={j.id} value={j.id}>{j.title}</option>)}</select></div>{matchJob && <div className="mt-4 rounded-xl border border-indigo-500/20 bg-indigo-500/5 p-3 text-xs text-indigo-200">Ranking for: <strong>{matchJob.title}</strong> · {matchJob.skills.length} detected job skills</div>}{matches.length ? <div className="mt-5 space-y-4">{matches.map((m, index) => <article key={m.resume_id} className="rounded-xl border border-slate-800 bg-slate-950/50 p-4"><div className="flex flex-col justify-between gap-4 md:flex-row"><div className="flex min-w-0 items-center gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/15 text-sm font-semibold text-indigo-200">#{index + 1}</div><div className="min-w-0"><div className="truncate font-medium text-white">{m.filename}</div><div className="mt-1 text-xs text-slate-500">{m.experience_years} years · {m.education || 'Education not detected'}</div></div></div><div className="flex items-center gap-3"><div className="text-right"><div className="text-2xl font-semibold text-white">{m.score}%</div><div className="text-[10px] uppercase tracking-wider text-slate-500">Relevance score</div></div></div></div><div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4"><ScoreBar label="Semantic similarity · 40%" value={m.semantic_score}/><ScoreBar label="Skills overlap · 35%" value={m.skills_score}/><ScoreBar label="Experience · 15%" value={m.experience_score}/><ScoreBar label="Education · 10%" value={m.education_score}/></div><div className="mt-4 grid gap-3 md:grid-cols-2"><div><div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">Matched skills</div><div className="flex flex-wrap gap-1.5">{m.matched_skills.length ? m.matched_skills.map(s => <span key={s} className="rounded-full bg-emerald-500/10 px-2 py-1 text-[10px] text-emerald-200">{s}</span>) : <span className="text-xs text-slate-500">No matched skills detected</span>}</div></div><div><div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-300">Skills not found in resume</div><div className="flex flex-wrap gap-1.5">{m.missing_skills.length ? m.missing_skills.map(s => <span key={s} className="rounded-full bg-amber-500/10 px-2 py-1 text-[10px] text-amber-200">{s}</span>) : <span className="text-xs text-slate-500">None detected</span>}</div></div></div></article>)}</div> : <div className="py-14 text-center"><GraduationCap className="mx-auto text-slate-600" size={30}/><p className="mt-3 text-sm text-slate-400">{selectedJob ? 'No resumes available to rank. Upload some resumes first.' : 'Select a job description to view candidate rankings.'}</p></div>}<p className="mt-5 border-t border-slate-800 pt-4 text-[11px] leading-5 text-slate-500">Scoring is an experimental, explainable relevance heuristic—not a hiring probability or a decision. It uses extracted text, a fixed skills list and user-entered job requirements. Human review is required; missing terms may reflect extraction limitations.</p></section>}
      </div>
    </main>
  </div>
}
