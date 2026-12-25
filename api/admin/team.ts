import {
  getOriginFromRequest,
  logAdminAction,
  parseJsonBody,
  requireActiveAdmin,
  type VercelReq,
  type VercelRes,
} from '../_lib/auth.js'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export default async function handler(req: VercelReq, res: VercelRes) {
  const ctx = await requireActiveAdmin(req, res)
  if (!ctx) return

  const method = (req.method || 'GET').toUpperCase()
  const { adminClient, admin } = ctx

  // ---------------------------------------------------------------------------
  // GET: List all admins enriched with Auth last_sign_in_at
  // ---------------------------------------------------------------------------
  if (method === 'GET') {
    const { data: rows, error } = await adminClient
      .from('admin_users')
      .select('id, user_id, email, display_name, role, status, invited_by, last_login_at, created_at')
      .order('created_at', { ascending: true })

    if (error) {
      return res.status(500).json({ error: error.message })
    }

    const lastSignInByUid = new Map<string, string | null>()
    const emailConfirmedByUid = new Map<string, boolean>()
    try {
      const { data: authUsers } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 })
      for (const u of authUsers?.users || []) {
        lastSignInByUid.set(u.id, u.last_sign_in_at || null)
        emailConfirmedByUid.set(u.id, Boolean(u.email_confirmed_at))
      }
    } catch {
      // Non-fatal
    }

    const admins = (rows || []).map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      email: r.email || '',
      displayName: r.display_name || 'Administrator',
      role: 'admin', // Every active admin has equal full access
      status: r.status || 'active',
      invitedBy: r.invited_by || null,
      createdAt: r.created_at,
      lastLoginAt: r.last_login_at || lastSignInByUid.get(r.user_id) || null,
      emailConfirmed: emailConfirmedByUid.get(r.user_id) ?? true,
    }))

    return res.status(200).json({ admins })
  }

  // ---------------------------------------------------------------------------
  // POST: Invite a new full-access admin via Supabase Auth (user sets own password)
  // ---------------------------------------------------------------------------
  if (method === 'POST') {
    const body = parseJsonBody<{ fullName?: string; email?: string }>(req)
    const fullName = String(body.fullName || '').trim()
    const email = String(body.email || '').trim().toLowerCase()

    if (!fullName) {
      return res.status(400).json({ error: 'Full name is required.' })
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' })
    }

    // Check if already an admin
    const { data: existingAdmin } = await adminClient
      .from('admin_users')
      .select('id, status')
      .ilike('email', email)
      .maybeSingle()

    if (existingAdmin) {
      return res.status(409).json({
        error: `An admin record for ${email} already exists (status: ${existingAdmin.status}). Use Reactivate or Edit instead.`,
      })
    }

    const redirectTo = `${getOriginFromRequest(req)}/admin/reset-password`
    let userId = ''
    let inviteSent = false

    // Check if Auth user already exists
    const { data: listed } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 })
    const existingAuth = listed?.users?.find((u) => (u.email || '').toLowerCase() === email)

    if (existingAuth) {
      userId = existingAuth.id
      // Send a secure password-setup/reset link so they set their own password
      await adminClient.auth.resetPasswordForEmail(email, { redirectTo })
      inviteSent = true
    } else {
      const { data: invited, error: inviteErr } = await adminClient.auth.admin.inviteUserByEmail(
        email,
        {
          redirectTo,
          data: { display_name: fullName },
        },
      )
      if (inviteErr || !invited?.user?.id) {
        return res.status(400).json({
          error: inviteErr?.message || 'Could not send Supabase Auth invitation.',
        })
      }
      userId = invited.user.id
      inviteSent = true
    }

    const { data: inserted, error: insertErr } = await adminClient
      .from('admin_users')
      .insert({
        user_id: userId,
        email,
        display_name: fullName,
        role: 'admin',
        status: existingAuth ? 'active' : 'invited',
        invited_by: admin.userId,
      })
      .select('id, user_id, email, display_name, role, status, created_at')
      .single()

    if (insertErr) {
      return res.status(500).json({ error: insertErr.message })
    }

    await logAdminAction(adminClient, admin, {
      action: 'admin_invited',
      entityType: 'admin',
      entityId: inserted.id,
      entityLabel: `${fullName} (${email})`,
      details: { inviteSent, status: inserted.status },
    })

    return res.status(201).json({
      admin: {
        id: inserted.id,
        userId: inserted.user_id,
        email: inserted.email,
        displayName: inserted.display_name,
        role: 'admin',
        status: inserted.status,
        createdAt: inserted.created_at,
        lastLoginAt: null,
      },
      inviteSent,
      message: `Invitation sent to ${email}. They will set their own password via the email link and get full admin access.`,
    })
  }

  // ---------------------------------------------------------------------------
  // PATCH: Edit admin name or Suspend / Reactivate (blocks last active admin suspension)
  // ---------------------------------------------------------------------------
  if (method === 'PATCH') {
    const body = parseJsonBody<{ userId?: string; displayName?: string; status?: 'active' | 'suspended' }>(req)
    const targetUserId = String(body.userId || '').trim()
    if (!targetUserId) {
      return res.status(400).json({ error: 'Target userId is required.' })
    }

    const { data: target, error: tErr } = await adminClient
      .from('admin_users')
      .select('id, user_id, email, display_name, status')
      .eq('user_id', targetUserId)
      .maybeSingle()

    if (tErr || !target) {
      return res.status(404).json({ error: 'Admin account not found.' })
    }

    const patch: Record<string, unknown> = { updated_at: new Date().toISOString() }
    let action = 'admin_edited'

    if (typeof body.displayName === 'string' && body.displayName.trim()) {
      patch.display_name = body.displayName.trim()
    }

    if (body.status === 'suspended' || body.status === 'active') {
      if (body.status === 'suspended' && target.status === 'active') {
        const { count } = await adminClient
          .from('admin_users')
          .select('*', { count: 'exact', head: true })
          .eq('status', 'active')
          .neq('user_id', targetUserId)

        if (!count || count < 1) {
          return res.status(409).json({
            error: 'Safety lock: You cannot suspend the last active administrator. Add another active admin first.',
          })
        }
        action = 'admin_suspended'
      } else if (body.status === 'active' && target.status !== 'active') {
        action = 'admin_reactivated'
      }
      patch.status = body.status
    }

    const { data: updated, error: updErr } = await adminClient
      .from('admin_users')
      .update(patch)
      .eq('user_id', targetUserId)
      .select('id, user_id, email, display_name, role, status, created_at, last_login_at')
      .single()

    if (updErr) {
      return res.status(409).json({ error: updErr.message })
    }

    await logAdminAction(adminClient, admin, {
      action,
      entityType: 'admin',
      entityId: updated.id,
      entityLabel: `${updated.display_name} (${updated.email})`,
      details: { previousStatus: target.status, newStatus: updated.status },
    })

    return res.status(200).json({ admin: updated })
  }

  // ---------------------------------------------------------------------------
  // DELETE: Remove admin access (blocks removing the last active administrator)
  // ---------------------------------------------------------------------------
  if (method === 'DELETE') {
    const qUserId = req.query?.userId
    const body = parseJsonBody<{ userId?: string }>(req)
    const targetUserId = String(
      (Array.isArray(qUserId) ? qUserId[0] : qUserId) || body.userId || '',
    ).trim()

    if (!targetUserId) {
      return res.status(400).json({ error: 'Target userId is required.' })
    }

    const { data: target, error: tErr } = await adminClient
      .from('admin_users')
      .select('id, user_id, email, display_name, status')
      .eq('user_id', targetUserId)
      .maybeSingle()

    if (tErr || !target) {
      return res.status(404).json({ error: 'Admin account not found.' })
    }

    if (target.status === 'active') {
      const { count } = await adminClient
        .from('admin_users')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'active')
        .neq('user_id', targetUserId)

      if (!count || count < 1) {
        return res.status(409).json({
          error: 'Safety lock: You cannot remove the last active administrator. Add another active admin first.',
        })
      }
    }

    const { error: delErr } = await adminClient
      .from('admin_users')
      .delete()
      .eq('user_id', targetUserId)

    if (delErr) {
      return res.status(409).json({ error: delErr.message })
    }

    await logAdminAction(adminClient, admin, {
      action: 'admin_removed',
      entityType: 'admin',
      entityId: target.id,
      entityLabel: `${target.display_name} (${target.email})`,
    })

    return res.status(200).json({ ok: true, removedUserId: targetUserId })
  }

  res.setHeader('Allow', 'GET, POST, PATCH, DELETE')
  return res.status(405).json({ error: 'Method not allowed' })
}
