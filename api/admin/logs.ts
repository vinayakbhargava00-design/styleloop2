import {
  logAdminAction,
  parseJsonBody,
  requireActiveAdmin,
  type VercelReq,
  type VercelRes,
} from '../_lib/auth.js'

export default async function handler(req: VercelReq, res: VercelRes) {
  const ctx = await requireActiveAdmin(req, res)
  if (!ctx) return

  const method = (req.method || 'GET').toUpperCase()

  if (method === 'GET') {
    const qAction = Array.isArray(req.query?.action) ? req.query?.action[0] : req.query?.action
    const limit = Math.min(500, Math.max(10, Number(req.query?.limit || 150)))

    let query = ctx.adminClient
      .from('admin_activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)

    if (qAction && qAction !== 'all') {
      query = query.eq('action', String(qAction))
    }

    const { data, error } = await query
    if (error) {
      return res.status(500).json({ error: error.message })
    }
    return res.status(200).json({ logs: data || [] })
  }

  if (method === 'POST') {
    const body = parseJsonBody<{
      action?: string
      entityType?: string
      entityId?: string
      entityLabel?: string
      details?: Record<string, unknown>
    }>(req)

    if (!body.action || !body.entityType) {
      return res.status(400).json({ error: 'action and entityType are required.' })
    }

    await logAdminAction(ctx.adminClient, ctx.admin, {
      action: String(body.action).slice(0, 80),
      entityType: String(body.entityType).slice(0, 60),
      entityId: body.entityId ? String(body.entityId) : null,
      entityLabel: body.entityLabel ? String(body.entityLabel).slice(0, 200) : '',
      details: body.details || {},
    })

    return res.status(201).json({ ok: true })
  }

  res.setHeader('Allow', 'GET, POST')
  return res.status(405).json({ error: 'Method not allowed' })
}
