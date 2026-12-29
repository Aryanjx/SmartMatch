
import { useEffect, useState } from 'react'
import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google'
import { Activity, ShieldCheck, Sparkles, LogOut, Loader2 } from 'lucide-react'
import App from './App'
import api from './api'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

function LoginScreen({ onLogin }) {
  const [error, setError] = useState('')

  const handleSuccess = async (response) => {
    try {
      setError('')

      await api.post('/api/auth/google', {
        credential: response.credential,
      })

      await onLogin()
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        'Google sign-in failed. Please try again.'
      )
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#080e1b] px-5 text-slate-200">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-[#0b1220] p-8 shadow-2xl sm:p-10">

        <div className="mb-9 flex items-center justify-center gap-3">
          <div className="rounded-xl bg-indigo-500 p-3 text-white">
            <Activity size={25} />
          </div>

          <div>
            <h1 className="text-2xl font-bold text-white">SmartMatch</h1>
            <p className="text-xs tracking-widest text-slate-500">
              RESUME INTELLIGENCE
            </p>
          </div>
        </div>

        <div className="text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-300">
            <Sparkles size={30} />
          </div>

          <h2 className="text-2xl font-semibold text-white">
            Welcome to SmartMatch
          </h2>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            Sign in to manage your resumes, analyze job descriptions
            and access your personalized workspace.
          </p>
        </div>

        <div className="mt-9 flex justify-center">
          {GOOGLE_CLIENT_ID ? (
            <GoogleLogin
              onSuccess={handleSuccess}
              onError={() => setError('Google sign-in was unsuccessful.')}
              theme="filled_black"
              shape="rectangular"
              size="large"
              text="continue_with"
              width="300"
            />
          ) : (
            <p className="text-sm text-rose-300">
              Google Client ID is not configured.
            </p>
          )}
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-center text-sm text-rose-300">
            {error}
          </div>
        )}

        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-slate-500">
          <ShieldCheck size={15} />
          Secure authentication powered by Google
        </div>

        <p className="mt-6 text-center text-xs text-slate-600">
          By continuing, you agree to use SmartMatch responsibly.
        </p>
      </div>
    </div>
  )
}

function AuthenticatedApp({ user, onLogout }) {
  return (
    <>
      <div className="fixed right-4 top-3 z-50 flex items-center gap-3 rounded-xl border border-slate-700 bg-[#0b1220] px-3 py-2 shadow-xl">
        {user.picture && (
          <img
            src={user.picture}
            alt="Profile"
            referrerPolicy="no-referrer"
            className="h-8 w-8 rounded-full"
          />
        )}

        <div className="hidden sm:block">
          <p className="max-w-36 truncate text-xs font-medium text-white">
            {user.name}
          </p>
          <p className="max-w-36 truncate text-[10px] text-slate-400">
            {user.email}
          </p>
        </div>

        <button
          onClick={onLogout}
          title="Logout"
          className="rounded-lg p-2 text-slate-400 hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut size={17} />
        </button>
      </div>

      <App />
    </>
  )
}

function AuthContent() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const loadUser = async () => {
    try {
      const response = await api.get('/api/auth/me')
      setUser(response.data.user)
    } catch {
      setUser(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUser()
  }, [])

  const logout = async () => {
    try {
      await api.post('/api/auth/logout')
    } finally {
      setUser(null)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080e1b] text-indigo-300">
        <Loader2 className="animate-spin" size={32} />
      </div>
    )
  }

  if (!user) {
    return <LoginScreen onLogin={loadUser} />
  }

  return <AuthenticatedApp user={user} onLogout={logout} />
}

export default function AuthGate() {
  if (!GOOGLE_CLIENT_ID) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080e1b] p-5 text-center text-rose-300">
        Configure VITE_GOOGLE_CLIENT_ID in frontend/.env.
      </div>
    )
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <AuthContent />
    </GoogleOAuthProvider>
  )
}
