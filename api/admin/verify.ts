import { requireActiveAdmin, type VercelReq, type VercelRes } from '../_lib/auth.js'

export default async function handler(req: VercelReq, res: VercelRes) {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const ctx = await requireActiveAdmin(req, res, { allowInvitedActivation: true })
  if (!ctx) return

  // Update last_login_at metadata cleanly (best-effort)
  await ctx.adminClient
    .from('admin_users')
    .update({ last_login_at: new Date().toISOString() })
    .eq('user_id', ctx.admin.userId)

  return res.status(200).json({
    authorized: true,
    admin: ctx.admin,
  })
}
