import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Eye, EyeOff, KeyRound, Loader2, ShieldAlert, ShieldCheck } from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { checkCurrentAdmin } from '../../lib/catalog'
import { getRememberSession, isSupabaseConfigured, setRememberSession, supabase } from '../../lib/supabase'

export function AdminLoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { showToast } = useStore()

  const [mode, setMode] = useState<'login' | 'forgot'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [remember, setRemember] = useState(getRememberSession)
  const [loading, setLoading] = useState(false)
  const [checkingExisting, setCheckingExisting] = useState(true)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  const stateNotice = (location.state as { notice?: string; from?: string } | null) || null

  useEffect(() => {
    let active = true
    ;(async () => {
      if (isSupabaseConfigured) {
        const existing = await checkCurrentAdmin()
        if (existing && active) {
          navigate('/admin', { replace: true })
          return
        }
      }
      if (active) setCheckingExisting(false)
    })()
    return () => {
      active = false
    }
  }, [navigate])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (!supabase || !isSupabaseConfigured) {
      setError(
        'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment before signing in.',
      )
      return
    }

    setLoading(true)
    setRememberSession(remember)

    try {
      const { error: authErr } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (authErr) {
        if (authErr.message.toLowerCase().includes('invalid login')) {
          setError('Invalid email or password. Please check your credentials and try again.')
        } else {
          setError(authErr.message)
        }
        setLoading(false)
        return
      }

      const admin = await checkCurrentAdmin()
      if (!admin) {
        await supabase.auth.signOut()
        setError(
          'Access denied: this account does not hold administrator privileges in public.admin_users.',
        )
        setLoading(false)
        return
      }

      showToast(`Welcome back, ${admin.displayName}`, 'success')
      navigate(stateNotice?.from || '/admin', { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete sign-in.')
      setLoading(false)
    }
  }

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setInfo('')

    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase is not configured yet. Add your Supabase environment variables first.')
      return
    }
    if (!email.trim()) {
      setError('Please enter your administrator email address.')
      return
    }

    setLoading(true)
    try {
      const redirectTo = `${window.location.origin}/admin/reset-password`
      const { error: resetErr } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo,
      })
      if (resetErr) {
        setError(resetErr.message)
      } else {
        setInfo(
          'If an administrator account matches that email, a secure password reset link has been sent. Check your inbox and spam folder.',
        )
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request password reset.')
    } finally {
      setLoading(false)
    }
  }

  if (checkingExisting) {
    return (
      <main className="mx-auto max-w-md px-6 py-28 text-center text-sm text-taupe">
        Checking session…
      </main>
    )
  }

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col justify-center px-5 py-14">
      <div className="mb-8 text-center">
        <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-champagne-deep">
          <ShieldCheck size={13} /> Protected Administrator Portal
        </p>
        <h1 className="mt-2 font-display text-5xl text-ink">
          {mode === 'login' ? 'Admin Sign In' : 'Reset Password'}
        </h1>
        <p className="mt-2 text-xs text-taupe">
          {mode === 'login'
            ? 'Authorized StyleLoop administrators only.'
            : 'Verify your email to receive a secure password reset link.'}
        </p>
      </div>

      <div className="border border-line bg-ivory p-7 shadow-sm sm:p-10">
        {!isSupabaseConfigured && (
          <div className="mb-5 flex items-start gap-3 border border-champagne bg-champagne/25 p-4 text-xs leading-relaxed text-ink">
            <ShieldAlert size={18} className="mt-0.5 shrink-0 text-champagne-deep" />
            <div>
              <strong>Supabase Configuration Required</strong>
              <p className="mt-1 text-taupe">
                Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> in{' '}
                <code>.env.local</code> (and Vercel settings), run migrations{' '}
                <code>001_styleloop_v2.sql</code> + <code>003_admin_auth_upgrade.sql</code>, and
                run <code>npm run setup:admin</code> locally to create your admin account securely.
              </p>
            </div>
          </div>
        )}

        {stateNotice?.notice && !error && !info && (
          <div role="status" className="mb-5 border border-champagne bg-cream p-3 text-xs text-ink">
            {stateNotice.notice}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label
                htmlFor="login-email"
                className="block text-[10px] uppercase tracking-[0.16em] text-taupe"
              >
                Admin Email
              </label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                enterKeyHint="next"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
                className="mt-1.5 h-11 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="block text-[10px] uppercase tracking-[0.16em] text-taupe"
                >
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-taupe hover:text-ink cursor-pointer"
                >
                  {showPassword ? <EyeOff size={12} /> : <Eye size={12} />}
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                enterKeyHint="done"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-11 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2 text-taupe">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="accent-[#171715]"
                />
                <span>Remember session</span>
              </label>

              <button
                type="button"
                onClick={() => {
                  setMode('forgot')
                  setError('')
                  setInfo('')
                }}
                className="inline-flex items-center gap-1 text-ink underline underline-offset-4 hover:text-champagne-deep cursor-pointer"
              >
                <KeyRound size={12} /> Forgot password?
              </button>
            </div>

            {error && (
              <p role="alert" className="border border-red-500/40 bg-red-950/60 p-3 text-xs text-red-300">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#CCFF00] text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0D] transition hover:bg-[#d8ff3b] disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? 'Verifying Credentials…' : 'Sign In to Dashboard'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleForgotPassword} className="space-y-5">
            <div>
              <label
                htmlFor="forgot-email"
                className="block text-[10px] uppercase tracking-[0.16em] text-taupe"
              >
                Registered Admin Email
              </label>
              <input
                id="forgot-email"
                name="email"
                type="email"
                autoComplete="username"
                spellCheck={false}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@yourdomain.com"
                className="mt-1.5 h-11 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="border border-red-500/40 bg-red-950/60 p-3 text-xs text-red-300">
                {error}
              </p>
            )}

            {info && (
              <p role="status" className="border border-emerald-500/40 bg-emerald-950/60 p-3 text-xs text-emerald-300">
                {info}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#CCFF00] text-[11px] font-bold uppercase tracking-[0.16em] text-[#0B0B0D] transition hover:bg-[#d8ff3b] disabled:opacity-60 cursor-pointer"
            >
              {loading && <Loader2 size={15} className="animate-spin" />}
              {loading ? 'Sending Reset Link…' : 'Send Reset Link'}
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
                setInfo('')
              }}
              className="inline-flex w-full items-center justify-center gap-1.5 text-xs text-taupe hover:text-ink cursor-pointer"
            >
              <ArrowLeft size={13} /> Back to Sign In
            </button>
          </form>
        )}
      </div>

      <p className="mt-6 text-center text-[11px] text-taupe">
        Secured with Supabase Auth, PostgreSQL Row Level Security &amp; server-side role checks.{' '}
        <Link to="/" className="underline underline-offset-4 hover:text-ink">
          Return to storefront
        </Link>
      </p>
    </main>
  )
}
