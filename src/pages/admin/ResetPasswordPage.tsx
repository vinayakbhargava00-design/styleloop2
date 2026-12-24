import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { CheckCircle2, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'

function checkStrength(pw: string): string[] {
  const issues: string[] = []
  if (pw.length < 10) issues.push('at least 10 characters')
  if (!/[a-z]/.test(pw)) issues.push('a lowercase letter')
  if (!/[A-Z]/.test(pw)) issues.push('an uppercase letter')
  if (!/[0-9]/.test(pw)) issues.push('a number')
  if (!/[^A-Za-z0-9]/.test(pw)) issues.push('a special character')
  return issues
}

export function ResetPasswordPage() {
  const navigate = useNavigate()
  const [ready, setReady] = useState(false)
  const [hasRecoverySession, setHasRecoverySession] = useState(false)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setReady(true)
      return
    }

    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) {
        setHasRecoverySession(true)
        setReady(true)
      }
    })

    supabase.auth.getSession().then(({ data }) => {
      if (data.session) setHasRecoverySession(true)
      setReady(true)
    })

    return () => {
      listener.subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!supabase) return

    const issues = checkStrength(password)
    if (issues.length > 0) {
      setError(`Password must include ${issues.join(', ')}.`)
      return
    }
    if (password !== confirm) {
      setError('Passwords do not match.')
      return
    }

    setSaving(true)
    const { error: updErr } = await supabase.auth.updateUser({ password })
    setSaving(false)

    if (updErr) {
      setError(updErr.message)
      return
    }

    setDone(true)
    window.setTimeout(() => {
      navigate('/admin/login', {
        replace: true,
        state: { notice: 'Password updated successfully. Please sign in with your new password.' },
      })
    }, 1800)
  }

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-lg flex-col justify-center px-5 py-14">
      <div className="mb-8 text-center">
        <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.26em] text-champagne-deep">
          <ShieldCheck size={13} /> Password Recovery
        </p>
        <h1 className="mt-2 font-display text-5xl text-ink">Set New Password</h1>
      </div>

      <div className="border border-line bg-ivory p-7 sm:p-10">
        {!ready ? (
          <p className="py-8 text-center text-sm text-taupe">Verifying reset link…</p>
        ) : done ? (
          <div className="space-y-3 py-6 text-center">
            <CheckCircle2 size={34} className="mx-auto text-[#235036]" />
            <h2 className="font-display text-3xl text-ink">Password Updated</h2>
            <p className="text-xs text-taupe">Redirecting you to sign in…</p>
          </div>
        ) : !hasRecoverySession ? (
          <div className="space-y-4 text-center">
            <p className="text-sm text-taupe">
              This reset link is invalid or has expired. Please request a fresh password reset link
              from the sign-in page.
            </p>
            <Link
              to="/admin/login"
              className="inline-flex h-11 items-center bg-ink px-6 text-[11px] uppercase tracking-[0.16em] text-ivory"
            >
              Return to Admin Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="new-pw"
                  className="block text-[10px] uppercase tracking-[0.16em] text-taupe"
                >
                  New Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowPw((v) => !v)}
                  className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-taupe hover:text-ink cursor-pointer"
                >
                  {showPw ? <EyeOff size={12} /> : <Eye size={12} />}
                  {showPw ? 'Hide' : 'Show'}
                </button>
              </div>
              <input
                id="new-pw"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1.5 h-11 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-taupe">
                Minimum 10 characters with upper, lower, number, and symbol.
              </p>
            </div>

            <div>
              <label
                htmlFor="confirm-pw"
                className="block text-[10px] uppercase tracking-[0.16em] text-taupe"
              >
                Confirm New Password
              </label>
              <input
                id="confirm-pw"
                type={showPw ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1.5 h-11 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
              />
            </div>

            {error && (
              <p role="alert" className="border border-[#9b2d2d] bg-[#f8ecec] p-3 text-xs text-[#7c2727]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={saving}
              className="inline-flex h-12 w-full items-center justify-center gap-2 bg-ink text-[11px] font-medium uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
            >
              {saving && <Loader2 size={15} className="animate-spin" />}
              {saving ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </main>
  )
}
