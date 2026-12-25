import { createClient, type SupabaseClient } from '@supabase/supabase-js'

export interface VercelReq {
  method?: string
  query?: Record<string, string | string[] | undefined>
  body?: unknown
  headers?: Record<string, string | string[] | undefined>
}

export interface VercelRes {
  status: (code: number) => VercelRes
  json: (body: unknown) => void
  setHeader: (name: string, value: string) => void
}

export interface AuthenticatedAdmin {
  id: string
  userId: string
  email: string
  displayName: string
  role: 'admin' | 'super_admin'
  status: 'active' | 'invited' | 'suspended'
}

export function getServiceClient(): SupabaseClient | null {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!supabaseUrl || !serviceRoleKey) return null
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

export function parseJsonBody<T = Record<string, unknown>>(req: VercelReq): T {
  if (typeof req.body === 'string') {
    return JSON.parse(req.body || '{}') as T
  }
  return (req.body || {}) as T
}

export function getHeader(req: VercelReq, name: string): string {
  const lower = name.toLowerCase()
  const raw = req.headers?.[lower] ?? req.headers?.[name]
  return Array.isArray(raw) ? raw[0] || '' : raw || ''
}

export async function requireActiveAdmin(
  req: VercelReq,
  res: VercelRes,
  options?: { allowInvitedActivation?: boolean },
): Promise<{ adminClient: SupabaseClient; admin: AuthenticatedAdmin } | null> {
  const adminClient = getServiceClient()
  if (!adminClient) {
    res.status(503).json({
      authorized: false,
      error: 'Server-side Supabase credentials (SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY) are not configured.',
    })
    return null
  }

  const rawAuth = getHeader(req, 'authorization')
  if (!rawAuth.startsWith('Bearer ')) {
    res.status(401).json({ authorized: false, error: 'Missing bearer access token.' })
    return null
  }
  const accessToken = rawAuth.slice(7).trim()
  if (!accessToken) {
    res.status(401).json({ authorized: false, error: 'Empty access token.' })
    return null
  }

  const { data: userData, error: userErr } = await adminClient.auth.getUser(accessToken)
  if (userErr || !userData?.user) {
    res.status(401).json({ authorized: false, error: 'Invalid or expired session token.' })
    return null
  }

  const { data: adminRow, error: roleErr } = await adminClient
    .from('admin_users')
    .select('id, user_id, email, display_name, role, status')
    .eq('user_id', userData.user.id)
    .in('role', ['admin', 'super_admin'])
    .maybeSingle()

  if (roleErr || !adminRow) {
    res.status(403).json({
      authorized: false,
      error: 'This account does not have administrator privileges.',
    })
    return null
  }

  let status = (adminRow.status || 'active') as AuthenticatedAdmin['status']
  if (status === 'suspended') {
    res.status(403).json({
      authorized: false,
      error: 'This administrator account is currently suspended.',
    })
    return null
  }

  if (status === 'invited') {
    if (options?.allowInvitedActivation) {
      await adminClient
        .from('admin_users')
        .update({ status: 'active', last_login_at: new Date().toISOString() })
        .eq('user_id', userData.user.id)
      status = 'active'
    } else {
      res.status(403).json({
        authorized: false,
        error: 'Please finish accepting your admin invitation first.',
      })
      return null
    }
  }

  return {
    adminClient,
    admin: {
      id: adminRow.id,
      userId: adminRow.user_id,
      email: adminRow.email || userData.user.email || '',
      displayName: adminRow.display_name || userData.user.user_metadata?.display_name || 'Admin',
      role: adminRow.role === 'super_admin' ? 'super_admin' : 'admin',
      status,
    },
  }
}

export async function logAdminAction(
  adminClient: SupabaseClient,
  admin: AuthenticatedAdmin,
  payload: {
    action: string
    entityType: string
    entityId?: string | null
    entityLabel?: string
    details?: Record<string, unknown>
  },
): Promise<void> {
  try {
    await adminClient.from('admin_activity_logs').insert({
      admin_user_id: admin.userId,
      admin_name: admin.displayName,
      admin_email: admin.email,
      action: payload.action,
      entity_type: payload.entityType,
      entity_id: payload.entityId || null,
      entity_label: payload.entityLabel || '',
      details: payload.details || {},
    })
  } catch {
    // Logging should never crash an otherwise completed operation
  }
}

export function detectPlatform(rawUrl: string): 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO' | 'Other' {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase()
    if (host.includes('amazon.') || host === 'amzn.to' || host === 'amzn.in' || host === 'link.amazon') return 'Amazon'
    if (host.includes('flipkart.') || host === 'fkrt.it') return 'Flipkart'
    if (host.includes('myntra.') || host === 'myntr.it' || host.includes('earnkaro.')) return 'Myntra'
    if (host.includes('ajio.') || host === 'ajiio.in') return 'AJIO'
    return 'Other'
  } catch {
    return 'Other'
  }
}

export function isSafePublicHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim())
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false
    const host = parsed.hostname.toLowerCase()
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host) ||
      /^169\.254\./.test(host) ||
      host.startsWith('[')
    ) {
      return false
    }
    return true
  } catch {
    return false
  }
}

export function getOriginFromRequest(req: VercelReq): string {
  const configured = process.env.VITE_SITE_URL || ''
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '')
  }
  const proto = getHeader(req, 'x-forwarded-proto') || 'https'
  const host = getHeader(req, 'x-forwarded-host') || getHeader(req, 'host')
  if (host) return `${proto}://${host}`
  return 'http://localhost:5173'
}
