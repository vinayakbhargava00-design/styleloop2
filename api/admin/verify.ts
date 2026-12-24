import { createClient } from '@supabase/supabase-js'

interface VercelReq {
  method?: string
  headers?: Record<string, string | string[] | undefined>
}

interface VercelRes {
  status: (code: number) => VercelRes
  json: (body: unknown) => void
  setHeader: (name: string, value: string) => void
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if ((req.method || 'GET').toUpperCase() !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return res.status(503).json({
      authorized: false,
      error: 'Server-side Supabase credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are not configured.',
    })
  }

  const authHeader = req.headers?.authorization
  const rawAuth = Array.isArray(authHeader) ? authHeader[0] : authHeader || ''
  if (!rawAuth.startsWith('Bearer ')) {
    return res.status(401).json({ authorized: false, error: 'Missing bearer access token.' })
  }
  const accessToken = rawAuth.slice(7).trim()
  if (!accessToken) {
    return res.status(401).json({ authorized: false, error: 'Empty access token.' })
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { data: userData, error: userErr } = await adminClient.auth.getUser(accessToken)
  if (userErr || !userData?.user) {
    return res.status(401).json({ authorized: false, error: 'Invalid or expired session token.' })
  }

  const { data: adminRow, error: roleErr } = await adminClient
    .from('admin_users')
    .select('id, user_id, email, display_name, role, created_at')
    .eq('user_id', userData.user.id)
    .in('role', ['admin', 'super_admin'])
    .maybeSingle()

  if (roleErr || !adminRow) {
    return res.status(403).json({
      authorized: false,
      error: 'This account does not have administrator privileges.',
    })
  }

  return res.status(200).json({
    authorized: true,
    admin: {
      id: adminRow.id,
      userId: adminRow.user_id,
      email: adminRow.email || userData.user.email,
      displayName: adminRow.display_name || userData.user.user_metadata?.display_name || 'Admin',
      role: adminRow.role,
      createdAt: adminRow.created_at,
    },
  })
}
