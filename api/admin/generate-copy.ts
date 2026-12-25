import { parseJsonBody, requireActiveAdmin, type VercelReq, type VercelRes } from '../_lib/auth.js'

export default async function handler(req: VercelReq, res: VercelRes) {
  if ((req.method || 'POST').toUpperCase() !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const ctx = await requireActiveAdmin(req, res)
  if (!ctx) return

  const body = parseJsonBody<{
    title?: string
    brand?: string
    category?: string
    subcategory?: string
    colours?: string[]
    fabric?: string
    platform?: string
    tone?: string
    rawDescription?: string
  }>(req)

  const title = String(body.title || '').trim()
  if (!title) {
    return res.status(400).json({ error: 'Product title is required to generate copy.' })
  }

  const tone = ['gen-z', 'editorial', 'minimal'].includes(String(body.tone))
    ? String(body.tone)
    : 'gen-z'
  const category = String(body.category || 'Fashion').trim()
  const subcategory = String(body.subcategory || '').trim()
  const brand = String(body.brand || '').trim()
  const colours = Array.isArray(body.colours) ? body.colours.filter(Boolean) : []
  const fabric = String(body.fabric || '').trim()
  const platform = String(body.platform || 'Retailer').trim()

  const prompt = [
    `Write SEO-friendly fashion product copy for StyleLoop (Indian Gen-Z fashion discovery platform).`,
    `Tone: ${tone}.`,
    `NEVER invent prices, discounts, MRPs, or specs not listed below.`,
    `Return ONLY valid JSON: {"title": string, "description": string, "shortDescription": string, "tags": string[], "category": string, "subcategory": string}.`,
    JSON.stringify({ title, brand, category, subcategory, colours, fabric, platform, rawDescription: body.rawDescription || '' }),
  ].join('\n')

  // Gemini
  const geminiKey = process.env.GEMINI_API_KEY
  if (geminiKey) {
    try {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.7 },
          }),
        },
      )
      if (r.ok) {
        const j = (await r.json()) as any
        const parsed = JSON.parse(j?.candidates?.[0]?.content?.parts?.[0]?.text || '{}')
        if (parsed.description) {
          return res.status(200).json({ aiSource: 'gemini', ...parsed })
        }
      }
    } catch {
      // Fallback below
    }
  }

  // OpenAI
  const openaiKey = process.env.OPENAI_API_KEY
  if (openaiKey) {
    try {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          temperature: 0.7,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (r.ok) {
        const j = (await r.json()) as any
        const parsed = JSON.parse(j?.choices?.[0]?.message?.content || '{}')
        if (parsed.description) {
          return res.status(200).json({ aiSource: 'openai', ...parsed })
        }
      }
    } catch {
      // Fallback below
    }
  }

  // Transparent template-assisted copy (strictly zero invented facts)
  const opener =
    tone === 'editorial'
      ? `Refined ${category.toLowerCase()} crafted for effortless styling from day to evening.`
      : tone === 'minimal'
        ? `Minimal, versatile ${category.toLowerCase()} essential for clean everyday looks.`
        : `Low-effort, high-impact ${category.toLowerCase()} energy — easy to dress up for plans or keep chill for everyday fits.`

  const bits = [
    brand ? `From ${brand}.` : '',
    colours.length ? `Shades: ${colours.join(', ')}.` : '',
    fabric ? `Fabric noted: ${fabric}.` : '',
    body.rawDescription ? String(body.rawDescription).slice(0, 220) : '',
  ]
    .filter(Boolean)
    .join(' ')

  const tags = Array.from(
    new Set(
      `${title} ${brand} ${category} ${subcategory} ${colours.join(' ')} ${platform}`
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with'].includes(w)),
    ),
  ).slice(0, 12)

  return res.status(200).json({
    aiSource: 'template',
    title,
    description: `${opener} ${bits} Tap Shop Now to check live availability and pricing on ${platform}.`.trim(),
    shortDescription: `${brand ? `${brand} · ` : ''}${category}${colours.length ? ` in ${colours.slice(0, 2).join('/')}` : ''}.`,
    tags,
    category,
    subcategory,
  })
}
