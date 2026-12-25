import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Loader2,
  PauseCircle,
  PlayCircle,
  ShieldCheck,
  Trash2,
  UserPlus,
} from 'lucide-react'
import { adminApiFetch } from '../../lib/adminApi'
import type { AdminProfile } from '../../lib/catalog'
import { formatShortDate } from '../../lib/format'
import { supabase } from '../../lib/supabase'
import type { AdminMember } from '../../types'

interface TeamManagementPanelProps {
  currentAdmin: AdminProfile
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void
}

export function TeamManagementPanel({ currentAdmin, onToast }: TeamManagementPanelProps) {
  const removeDialogRef = useRef<HTMLDialogElement>(null)

  const [members, setMembers] = useState<AdminMember[]>([])
  const [loading, setLoading] = useState(true)
  const [apiNotice, setApiNotice] = useState('')
  const [error, setError] = useState('')

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [inviting, setInviting] = useState(false)

  const [editingMember, setEditingMember] = useState<AdminMember | null>(null)
  const [editName, setEditName] = useState('')
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [pendingRemove, setPendingRemove] = useState<AdminMember | null>(null)

  const loadMembers = useCallback(async () => {
    setLoading(true)
    setError('')
    setApiNotice('')

    const res = await adminApiFetch<{ admins: AdminMember[] }>('/api/admin/team')
    if (res.ok && res.data?.admins) {
      setMembers(res.data.admins)
      setLoading(false)
      return
    }

    // Local Vite dev fallback: read public.admin_users via RLS (inviting/mutating requires /api/admin/team)
    if (res.networkUnavailable && supabase) {
      const { data, error: dbErr } = await supabase
        .from('admin_users')
        .select('*')
        .order('created_at', { ascending: true })

      if (dbErr) {
        setError(dbErr.message)
      } else {
        setMembers(
          (data || []).map((r: any) => ({
            id: r.id || r.user_id,
            userId: r.user_id,
            email: r.email || '',
            displayName: r.display_name || 'Administrator',
            role: 'admin',
            status: r.status || 'active',
            createdAt: r.created_at,
            lastLoginAt: r.last_login_at || null,
          })),
        )
        setApiNotice(
          'Showing directory directly from Supabase RLS. Inviting, suspending, and removing admins uses the server-side /api/admin/team endpoint (active on Vercel / vercel dev) so the service_role key is never exposed to the browser.',
        )
      }
      setLoading(false)
      return
    }

    setError(res.error || 'Could not load team directory.')
    setLoading(false)
  }, [])

  useEffect(() => {
    void loadMembers()
  }, [loadMembers])

  const activeCount = members.filter((m) => m.status === 'active').length

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!fullName.trim() || !email.trim()) return

    setInviting(true)
    const res = await adminApiFetch<{ message?: string; error?: string }>('/api/admin/team', {
      method: 'POST',
      body: { fullName: fullName.trim(), email: email.trim().toLowerCase() },
    })
    setInviting(false)

    if (!res.ok) {
      setError(
        res.networkUnavailable
          ? 'Admin invitations require the server-side /api/admin/team endpoint (run via `vercel dev` or after deploying to Vercel with SUPABASE_SERVICE_ROLE_KEY).'
          : res.error || 'Failed to invite administrator.',
      )
      return
    }

    setFullName('')
    setEmail('')
    onToast(res.data?.message || 'Admin invitation sent via Supabase Auth!', 'success')
    await loadMembers()
  }

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingMember || !editName.trim()) return
    setBusyUserId(editingMember.userId)
    setError('')

    const res = await adminApiFetch('/api/admin/team', {
      method: 'PATCH',
      body: { userId: editingMember.userId, displayName: editName.trim() },
    })
    setBusyUserId(null)

    if (!res.ok) {
      setError(res.error || 'Failed to update admin account.')
      return
    }

    onToast('Admin profile updated', 'success')
    setEditingMember(null)
    await loadMembers()
  }

  const handleToggleStatus = async (member: AdminMember) => {
    const nextStatus = member.status === 'active' ? 'suspended' : 'active'
    setBusyUserId(member.userId)
    setError('')

    const res = await adminApiFetch('/api/admin/team', {
      method: 'PATCH',
      body: { userId: member.userId, status: nextStatus },
    })
    setBusyUserId(null)

    if (!res.ok) {
      setError(res.error || 'Status update failed.')
      return
    }

    onToast(
      nextStatus === 'suspended'
        ? `Suspended ${member.displayName}`
        : `Reactivated ${member.displayName}`,
      'success',
    )
    await loadMembers()
  }

  const confirmRemove = async () => {
    if (!pendingRemove) return
    setBusyUserId(pendingRemove.userId)
    setError('')

    const res = await adminApiFetch(`/api/admin/team?userId=${encodeURIComponent(pendingRemove.userId)}`, {
      method: 'DELETE',
    })
    setBusyUserId(null)
    removeDialogRef.current?.close()

    if (!res.ok) {
      setError(res.error || 'Could not remove administrator.')
      setPendingRemove(null)
      return
    }

    onToast(`Removed admin access for ${pendingRemove.displayName}`, 'success')
    setPendingRemove(null)
    await loadMembers()
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-4">
        <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-champagne-deep">
          <ShieldCheck size={13} /> Equal Full Administrative Access
        </p>
        <h2 className="mt-1 font-display text-4xl text-ink">Team Management</h2>
        <p className="mt-1 text-xs text-taupe">
          Every active administrator holds full access to products, AI importer, affiliate links,
          categories, banners, settings, logs, and team management. No restricted roles exist.
        </p>
      </div>

      {apiNotice && (
        <div className="flex items-start gap-2.5 border border-champagne bg-[#f6f1e6] p-3.5 text-xs text-espresso">
          <AlertTriangle size={15} className="mt-0.5 shrink-0 text-champagne-deep" />
          <span>{apiNotice}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="border border-[#9b2d2d] bg-[#f8ecec] p-3.5 text-xs text-[#7c2727]">
          {error}
        </div>
      )}

      {/* Add Admin Form (Supabase Auth Invitation) */}
      <form onSubmit={handleInvite} className="space-y-4 border border-line bg-cream p-6">
        <h3 className="flex items-center gap-2 font-display text-2xl text-ink">
          <UserPlus size={18} /> Add New Administrator
        </h3>
        <p className="text-xs text-taupe">
          Sends a secure invitation via Supabase Auth. New admins create their own password — no
          shared or plaintext passwords are ever stored.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
            Full Name *
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="e.g., Riya Sharma"
              className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
            Email Address *
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@domain.com"
              className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={inviting}
          className="inline-flex h-11 items-center gap-2 bg-ink px-6 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
        >
          {inviting ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
          {inviting ? 'Sending Invitation…' : 'Add Admin & Send Invite'}
        </button>
      </form>

      {/* Edit Admin Inline Box */}
      {editingMember && (
        <form onSubmit={handleSaveEdit} className="flex flex-wrap items-end gap-3 border border-ink/30 bg-sand/50 p-4">
          <label className="flex-1 min-w-[200px] block text-[10px] uppercase tracking-[0.14em] text-taupe">
            Edit Display Name for {editingMember.email}
            <input
              required
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
            />
          </label>
          <button
            type="submit"
            disabled={busyUserId === editingMember.userId}
            className="h-10 bg-ink px-5 text-[10px] uppercase tracking-[0.14em] text-ivory cursor-pointer"
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => setEditingMember(null)}
            className="h-10 border border-line bg-ivory px-4 text-[10px] uppercase tracking-[0.14em] text-ink cursor-pointer"
          >
            Cancel
          </button>
        </form>
      )}

      {/* Admin Management Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-2xl text-ink">
            Active &amp; Invited Administrators ({members.length})
          </h3>
          <span className="text-[11px] text-taupe">
            {activeCount} active · Last-admin safety lock enabled
          </span>
        </div>

        <div tabIndex={0} role="region" aria-label="Team administrators table" className="sl-table-region border border-line bg-ivory">
          <table className="sl-table sl-table-stack text-xs">
            <thead>
              <tr className="border-b border-line bg-cream text-[10px] uppercase tracking-[0.14em] text-taupe">
                <th className="px-4 py-3 text-left">Admin Name</th>
                <th className="px-4 py-3 text-left">Email Address</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Date Added</th>
                <th className="px-4 py-3 text-left">Last Login</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-taupe">
                    Loading administrator directory…
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const isSelf = m.userId === currentAdmin.userId
                  const isLastActive = m.status === 'active' && activeCount <= 1
                  const statusClass =
                    m.status === 'active'
                      ? 'bg-[#e8f0eb] text-[#235036]'
                      : m.status === 'invited'
                        ? 'bg-[#f6ecd8] text-[#6d4f16]'
                        : 'bg-[#f6e4e4] text-[#7c2727]'

                  return (
                    <tr key={m.id}>
                      <th className="px-4 py-3.5 text-ink">
                        <div className="flex items-center gap-2">
                          <span>{m.displayName}</span>
                          {isSelf && (
                            <span className="border border-line bg-cream px-1.5 py-0.5 text-[9px] uppercase tracking-[0.12em] text-taupe">
                              You
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] font-normal text-taupe">Full Access Admin</p>
                      </th>
                      <td className="px-4 py-3.5 text-espresso" data-label="Email">{m.email}</td>
                      <td className="px-4 py-3.5" data-label="Status">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] ${statusClass}`}>
                          {m.status === 'active' && <CheckCircle2 size={10} />}
                          {m.status}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-taupe" data-label="Added">{formatShortDate(m.createdAt)}</td>
                      <td className="px-4 py-3.5 text-taupe" data-label="Last Login">
                        {m.lastLoginAt ? formatShortDate(m.lastLoginAt) : 'Not yet'}
                      </td>
                      <td className="px-4 py-3.5 text-right" data-label="Actions">
                        <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingMember(m)
                              setEditName(m.displayName)
                            }}
                            title="Edit Admin"
                            className="inline-flex h-8 items-center gap-1 border border-line bg-cream px-2.5 text-[10px] text-ink hover:border-ink cursor-pointer"
                          >
                            <Edit3 size={12} /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyUserId === m.userId || isLastActive}
                            onClick={() => handleToggleStatus(m)}
                            title={
                              isLastActive
                                ? 'Cannot suspend the last active administrator'
                                : m.status === 'active'
                                  ? 'Suspend Admin'
                                  : 'Reactivate Admin'
                            }
                            className="inline-flex h-8 items-center gap-1 border border-line bg-cream px-2.5 text-[10px] text-ink hover:border-ink disabled:opacity-40 cursor-pointer"
                          >
                            {m.status === 'active' ? (
                              <>
                                <PauseCircle size={12} /> Suspend
                              </>
                            ) : (
                              <>
                                <PlayCircle size={12} /> Reactivate
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={busyUserId === m.userId || isLastActive}
                            onClick={() => {
                              setPendingRemove(m)
                              removeDialogRef.current?.showModal()
                            }}
                            title={
                              isLastActive
                                ? 'Cannot remove the last active administrator'
                                : 'Remove Admin Access'
                            }
                            className="inline-flex h-8 items-center gap-1 border border-line bg-cream px-2.5 text-[10px] text-[#8c2d2d] hover:border-[#8c2d2d] disabled:opacity-40 cursor-pointer"
                          >
                            <Trash2 size={12} /> Remove
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Confirm Removal Dialog */}
      <dialog
        ref={removeDialogRef}
        aria-labelledby="remove-admin-title"
        className="sl-dialog m-auto w-[min(92dvw,440px)]"
        onClick={(e) => {
          if (e.target === removeDialogRef.current) removeDialogRef.current?.close()
        }}
      >
        <div className="border border-line bg-ivory p-7 shadow-2xl">
          <h2 id="remove-admin-title" className="font-display text-3xl text-ink">
            Remove admin access?
          </h2>
          <p className="mt-2 text-sm text-taupe">
            This immediately revokes administrator privileges for{' '}
            <strong>{pendingRemove?.displayName}</strong> ({pendingRemove?.email}). The action will
            be recorded in Activity Logs.
          </p>
          <div className="mt-6 flex justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={() => removeDialogRef.current?.close()}
              className="h-10 border border-line px-5 text-[11px] uppercase tracking-[0.14em] text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmRemove}
              className="h-10 bg-[#8c2d2d] px-5 text-[11px] uppercase tracking-[0.14em] text-white cursor-pointer"
            >
              Remove Access
            </button>
          </div>
        </div>
      </dialog>
    </div>
  )
}
