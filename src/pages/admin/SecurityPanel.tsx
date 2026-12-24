import { useState } from 'react'
import { Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react'
import type { AdminProfile } from '../../lib/catalog'
import { supabase } from '../../lib/supabase'

interface SecurityPanelProps {
  admin: AdminProfile
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void
}

function validateStrength(pw: string): string[] {
  const issues: string[] = []
  if (pw.length < 10) issues.push('at least 10 characters')
  if (!/[a-z]/.test(pw)) issues.push('a lowercase letter')
  if (!/[A-Z]/.test(pw)) issues.push('an uppercase letter')
  if (!/[0-9]/.test(pw)) issues.push('a number')
  if (!/[^A-Za-z0-9]/.test(pw)) issues.push('a special character')
  return issues
}

export function SecurityPanel({ admin, onToast }: SecurityPanelProps) {
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPasswords, setShowPasswords] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sendingReset, setSendingReset] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    if (!supabase) return

    const issues = validateStrength(newPassword)
    if (issues.length > 0) {
      setError(`New password must include ${issues.join(', ')}.`)
      return
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.')
      return
    }
    if (newPassword === currentPassword) {
      setError('New password must be different from your current password.')
      return
    }

    setSaving(true)
    try {
      // Re-authenticate with current password before changing credentials
      const { error: reauthErr } = await supabase.auth.signInWithPassword({
        email: admin.email,
        password: currentPassword,
      })
      if (reauthErr) {
        setError('Current password is incorrect.')
        setSaving(false)
        return
      }

      const { error: updErr } = await supabase.auth.updateUser({ password: newPassword })
      if (updErr) {
        setError(updErr.message)
      } else {
        setSuccess('Your password has been updated securely.')
        setCurrentPassword('')
        setNewPassword('')
        setConfirmPassword('')
        onToast('Password updated', 'success')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update password.')
    } finally {
      setSaving(false)
    }
  }

  const handleSendResetEmail = async () => {
    if (!supabase) return
    setSendingReset(true)
    setError('')
    setSuccess('')
    const { error: resetErr } = await supabase.auth.resetPasswordForEmail(admin.email, {
      redirectTo: `${window.location.origin}/admin/reset-password`,
    })
    setSendingReset(false)
    if (resetErr) {
      setError(resetErr.message)
    } else {
      setSuccess(`A password reset link was sent to ${admin.email}.`)
      onToast('Reset email sent', 'success')
    }
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div className="border-b border-line pb-4">
        <h2 className="font-display text-3xl text-ink">Account &amp; Security</h2>
        <p className="text-xs text-taupe">
          Manage your password and verify your administrator profile. Passwords are never stored in
          plaintext.
        </p>
      </div>

      {/* Admin Profile Card */}
      <dl className="grid grid-cols-1 gap-4 border border-line bg-cream p-5 text-xs sm:grid-cols-3">
        <div>
          <dt className="text-[9px] uppercase tracking-[0.18em] text-taupe">Display Name</dt>
          <dd className="mt-1 font-medium text-ink">{admin.displayName}</dd>
        </div>
        <div>
          <dt className="text-[9px] uppercase tracking-[0.18em] text-taupe">Email</dt>
          <dd className="mt-1 font-medium text-ink break-all">{admin.email}</dd>
        </div>
        <div>
          <dt className="text-[9px] uppercase tracking-[0.18em] text-taupe">Role</dt>
          <dd className="mt-1 inline-block bg-ink px-2 py-0.5 text-[10px] uppercase tracking-[0.14em] text-ivory">
            {admin.role}
          </dd>
        </div>
      </dl>

      {/* Change Password Form */}
      <form onSubmit={handleChangePassword} className="space-y-4 border border-line bg-cream p-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-display text-2xl text-ink">
            <KeyRound size={18} /> Change Password
          </h3>
          <button
            type="button"
            onClick={() => setShowPasswords((v) => !v)}
            className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-taupe hover:text-ink cursor-pointer"
          >
            {showPasswords ? <EyeOff size={12} /> : <Eye size={12} />}
            {showPasswords ? 'Hide' : 'Show'}
          </button>
        </div>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Current Password
          <input
            type={showPasswords ? 'text' : 'password'}
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          New Password
          <input
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Confirm New Password
          <input
            type={showPasswords ? 'text' : 'password'}
            autoComplete="new-password"
            required
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </label>

        {error && (
          <p role="alert" className="border border-[#9b2d2d] bg-[#f8ecec] p-3 text-xs text-[#7c2727]">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="border border-[#235036]/30 bg-[#e8f0eb] p-3 text-xs text-[#235036]">
            {success}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 items-center gap-2 bg-ink px-6 text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
          >
            {saving && <Loader2 size={14} className="animate-spin" />}
            {saving ? 'Updating…' : 'Update Password'}
          </button>

          <button
            type="button"
            onClick={handleSendResetEmail}
            disabled={sendingReset}
            className="inline-flex h-11 items-center gap-2 border border-line bg-ivory px-5 text-[11px] uppercase tracking-[0.14em] text-ink hover:border-ink disabled:opacity-60 cursor-pointer"
          >
            {sendingReset ? 'Sending…' : 'Email Reset Link Instead'}
          </button>
        </div>
      </form>
    </div>
  )
}
