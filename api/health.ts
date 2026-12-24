interface VercelReq {
  method?: string
}

interface VercelRes {
  status: (code: number) => VercelRes
  json: (body: unknown) => void
}

export default function handler(_req: VercelReq, res: VercelRes) {
  const supabaseConfigured = Boolean(process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL)
  const serverKeyConfigured = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY)

  res.status(200).json({
    ok: true,
    service: 'StyleLoop V2 API',
    supabaseConfigured,
    serverKeyConfigured,
    timestamp: new Date().toISOString(),
  })
}
