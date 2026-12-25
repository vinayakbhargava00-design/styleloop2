import { createClient } from '@supabase/supabase-js'

interface VercelReq {
  method?: string
  query?: Record<string, string | string[] | undefined>
  body?: unknown
  headers?: Record<string, string | string[] | undefined>
}

interface VercelRes {
  status: (code: number) => VercelRes
  json: (body: unknown) => void
  redirect: (status: number, url: string) => void
  setHeader: (name: string, value: string) => void
}

const ALLOWED_REDIRECT_HOSTS = [
  'amazon.in',
  'www.amazon.in',
  'amzn.to',
  'amzn.in',
  'link.amazon',
  'flipkart.com',
  'www.flipkart.com',
  'fkrt.it',
  'dl.flipkart.com',
  'myntra.com',
  'www.myntra.com',
  'myntr.it',
  'trackingv3.linkredirect.in',
  'ajio.com',
  'www.ajio.com',
  'ajiio.in',
]

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

function isAllowedRetailerUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw)
    if (parsed.protocol !== 'https:') return false
    const host = parsed.hostname.toLowerCase()
    return ALLOWED_REDIRECT_HOSTS.some((d) => host === d || host.endsWith(`.${d}`))
  } catch {
    return false
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.VITE_SUPABASE_ANON_KEY

  const method = (req.method || 'GET').toUpperCase()
  if (method !== 'POST' && method !== 'GET') {
    res.setHeader('Allow', 'GET, POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  let productId = ''
  let platform = ''
  let source = 'product_detail'
  let shouldRedirect = false
  let fallbackUrl = ''

  if (method === 'POST') {
    const payload = (typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}) as Record<string, unknown>
    productId = String(payload.productId || '')
    platform = String(payload.platform || '')
    source = String(payload.source || 'product_detail').slice(0, 64)
  } else {
    const q = req.query || {}
    productId = String(Array.isArray(q.productId) ? q.productId[0] : q.productId || '')
    platform = String(Array.isArray(q.platform) ? q.platform[0] : q.platform || '')
    source = String(Array.isArray(q.source) ? q.source[0] : q.source || 'product_detail').slice(0, 64)
    shouldRedirect = String(Array.isArray(q.redirect) ? q.redirect[0] : q.redirect || '') === '1'
    fallbackUrl = String(Array.isArray(q.fallback) ? q.fallback[0] : q.fallback || '')
  }

  if (platform !== 'Amazon' && platform !== 'Flipkart' && platform !== 'Myntra' && platform !== 'AJIO') {
    return res.status(400).json({ error: 'Invalid platform. Expected Amazon, Flipkart, Myntra, or AJIO.' })
  }

  const validProductUuid = UUID_RE.test(productId) ? productId : null
  const referrerHeader = req.headers?.referer
  const referrer = typeof referrerHeader === 'string' ? referrerHeader.slice(0, 300) : null

  let resolvedUrl = ''

  if (supabaseUrl && serviceKey) {
    try {
      const supabase = createClient(supabaseUrl, serviceKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      })

      if (validProductUuid) {
        await supabase.from('affiliate_clicks').insert({
          product_id: validProductUuid,
          platform,
          source,
          referrer,
        })

        const { data: link } = await supabase
          .from('affiliate_links')
          .select('url')
          .eq('product_id', validProductUuid)
          .eq('platform', platform)
          .maybeSingle()

        if (link?.url && isAllowedRetailerUrl(link.url)) {
          resolvedUrl = link.url
        }
      }
    } catch {
      // Do not block the shopper redirect if analytics logging temporarily fails
    }
  }

  if (shouldRedirect) {
    const target = resolvedUrl || (isAllowedRetailerUrl(fallbackUrl) ? fallbackUrl : '')
    if (!target) {
      return res.status(404).json({ error: 'Affiliate link not configured for this product.' })
    }
    return res.redirect(302, target)
  }

  return res.status(200).json({ ok: true, recorded: Boolean(supabaseUrl && serviceKey && validProductUuid), platform })
}
