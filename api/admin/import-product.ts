import {
  detectPlatform,
  isSafePublicHttpsUrl,
  logAdminAction,
  parseJsonBody,
  requireActiveAdmin,
  type VercelReq,
  type VercelRes,
} from '../_lib/auth.js'

interface ExtractedProduct {
  title: string
  images: string[]
  price: number | null
  originalPrice: number | null
  discountVerified: boolean
  category: string
  subcategory: string
  description: string
  shortDescription: string
  specifications: Record<string, string>
  sizes: string[]
  colours: string[]
  tags: string[]
  brand: string
  audience: 'Men' | 'Women' | 'Unisex'
  platform: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO' | 'Other'
}

interface DuplicateMatch {
  id: string
  name: string
  slug: string
  reason: string
  published: boolean
}

const CATEGORY_RULES: { keywords: string[]; category: string; subcategory: string; audience?: 'Men' | 'Women' | 'Unisex' }[] = [
  { keywords: ['banarasi', 'saree', 'sari', 'organza saree', 'kanchipuram'], category: 'Sarees', subcategory: "Women's Sarees", audience: 'Women' },
  { keywords: ['lehenga', 'chaniya choli', 'ghagra'], category: 'Lehengas', subcategory: 'Lehengas', audience: 'Women' },
  { keywords: ['anarkali'], category: 'Anarkali Suits', subcategory: 'Anarkali Suits', audience: 'Women' },
  { keywords: ['salwar', 'sharara', 'palazzo suit', 'churidar'], category: 'Salwar Suits', subcategory: 'Salwar Suits', audience: 'Women' },
  { keywords: ['kurti', 'chikankari kurti'], category: 'Kurtis', subcategory: 'Kurtis', audience: 'Women' },
  { keywords: ['sherwani'], category: 'Sherwani', subcategory: 'Sherwani', audience: 'Men' },
  { keywords: ['nehru jacket', 'bundi', 'ethnic jacket', 'modi jacket'], category: 'Ethnic Jackets', subcategory: 'Ethnic Jackets', audience: 'Men' },
  { keywords: ['kurta pyjama', 'mens kurta', "men's kurta", 'pathani', 'kurta'], category: "Men's Kurta", subcategory: "Men's Kurta", audience: 'Men' },
  { keywords: ['co-ord', 'coord', 'two piece set', 'matching set'], category: 'Co-ord Sets', subcategory: 'Two-Piece Sets', audience: 'Women' },
  { keywords: ['dress', 'maxi', 'midi', 'bodycon', 'slip dress', 'gown'], category: 'Dresses', subcategory: 'Midi Dresses', audience: 'Women' },
  { keywords: ['crop top', 'camisole', 'blouse', 'knit top', 'top'], category: 'Tops', subcategory: 'Everyday Tops', audience: 'Women' },
  { keywords: ['hoodie', 'sweatshirt', 'pullover'], category: 'Hoodies', subcategory: 'Pullover', audience: 'Unisex' },
  { keywords: ['t-shirt', 'tshirt', 'oversized tee', 'graphic tee', 'polo'], category: 'T-Shirts', subcategory: 'Oversized', audience: 'Unisex' },
  { keywords: ['shirt', 'linen shirt', 'oxford shirt', 'overshirt'], category: 'Shirts', subcategory: 'Casual Shirts', audience: 'Men' },
  { keywords: ['cargo', 'trouser', 'jeans', 'chino', 'pants', 'jogger'], category: 'Bottoms', subcategory: 'Trousers', audience: 'Unisex' },
  { keywords: ['sneaker', 'trainer', 'running shoe', 'court shoe'], category: 'Sneakers', subcategory: 'Court', audience: 'Unisex' },
  { keywords: ['heel', 'sandal', 'mule', 'flat', 'loafer', 'footwear', 'boot'], category: 'Footwear', subcategory: 'Heels & Flats', audience: 'Women' },
  { keywords: ['bag', 'handbag', 'tote', 'watch', 'sunglass', 'jewellery', 'jewelry', 'earring', 'belt'], category: 'Accessories', subcategory: 'Accessories', audience: 'Unisex' },
]

function inferCategory(text: string): { category: string; subcategory: string; audience: 'Men' | 'Women' | 'Unisex' } {
  const lower = text.toLowerCase()
  const isWomen = /\b(women|woman|womens|ladies|girls)\b/.test(lower)
  const isMen = /\b(men|man|mens|boys|gents)\b/.test(lower) && !isWomen

  for (const rule of CATEGORY_RULES) {
    if (rule.keywords.some((kw) => lower.includes(kw))) {
      return {
        category: rule.category,
        subcategory: rule.subcategory,
        audience: isWomen ? 'Women' : isMen ? 'Men' : rule.audience || 'Unisex',
      }
    }
  }
  return {
    category: 'T-Shirts',
    subcategory: 'Essentials',
    audience: isWomen ? 'Women' : isMen ? 'Men' : 'Unisex',
  }
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/\s+/g, ' ')
    .trim()
}

function parseMetaTag(html: string, key: string): string {
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${key}["'][^>]+content=["']([^"']+)["']`, 'i'),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${key}["']`, 'i'),
  ]
  for (const re of patterns) {
    const m = html.match(re)
    if (m?.[1]) return decodeHtml(m[1])
  }
  return ''
}

function parseJsonLdProducts(html: string): Record<string, any>[] {
  const results: Record<string, any>[] = []
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m: RegExpExecArray | null
  while ((m = re.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1].trim())
      const items = Array.isArray(parsed) ? parsed : [parsed]
      for (const item of items) {
        if (item?.['@type'] === 'Product') results.push(item)
        if (Array.isArray(item?.['@graph'])) {
          for (const g of item['@graph']) {
            if (g?.['@type'] === 'Product') results.push(g)
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD blocks
    }
  }
  return results
}

function extractCleanNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val) && val > 0) return Math.round(val)
  if (typeof val === 'string') {
    const cleaned = val.replace(/[^0-9.]/g, '')
    const num = Number(cleaned)
    if (Number.isFinite(num) && num > 0) return Math.round(num)
  }
  return null
}

function generateTemplateCopy(data: Partial<ExtractedProduct> & { platform: string }, tone = 'gen-z') {
  const baseTitle = (data.title || '').trim()
  const cat = data.category || 'Fashion'
  const sub = data.subcategory ? ` — ${data.subcategory}` : ''
  const colours = (data.colours || []).join(', ')
  const brand = data.brand || ''

  const seoTitle = baseTitle
    ? baseTitle.length > 70
      ? baseTitle.slice(0, 67).trim() + '…'
      : baseTitle
    : ''

  const vibeIntro =
    tone === 'editorial'
      ? `A considered ${cat.toLowerCase()} pick designed for effortless layering and refined everyday dressing.`
      : tone === 'minimal'
        ? `Clean, versatile ${cat.toLowerCase()} selected for modern daily wardrobes.`
        : `Main-character energy without the overthinking — this ${cat.toLowerCase()} piece hits the sweet spot between effortless comfort and clean, scroll-stopping style.`

  const detailLine = [
    brand ? `By ${brand}.` : '',
    colours ? `Available colourway: ${colours}.` : '',
    data.description ? data.description.slice(0, 260) : '',
  ]
    .filter(Boolean)
    .join(' ')

  const description = baseTitle
    ? `${vibeIntro} ${detailLine} Styled to pair seamlessly with your go-to staples — click Shop Now to check live sizing and pricing on ${data.platform}.`.trim()
    : ''

  const shortDescription = baseTitle
    ? `${brand ? `${brand} · ` : ''}${cat}${sub}${colours ? ` in ${colours}` : ''}. Curated on StyleLoop.`
    : ''

  const rawWords = `${baseTitle} ${cat} ${data.subcategory || ''} ${brand} ${colours}`
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'from', 'set', 'new'].includes(w))

  const tags = Array.from(new Set([...(data.tags || []), ...rawWords, data.platform.toLowerCase(), cat.toLowerCase()])).slice(0, 12)

  return { seoTitle, description, shortDescription, tags }
}

async function generateAiCopyWithLlm(
  product: Partial<ExtractedProduct>,
  tone: string,
): Promise<{
  aiSource: 'gemini' | 'openai' | 'template'
  title: string
  description: string
  shortDescription: string
  tags: string[]
  category: string
  subcategory: string
}> {
  const fallback = generateTemplateCopy(
    { ...product, platform: product.platform || 'Amazon' },
    tone,
  )
  const inferred = inferCategory(`${product.title || ''} ${product.description || ''}`)

  const prompt = [
    `You are a fashion copywriter for StyleLoop, an Indian Gen-Z editorial fashion discovery platform.`,
    `Tone: ${tone}.`,
    `STRICT RULE: NEVER invent prices, MRPs, discounts, fabrics, ratings, or specifications not present in the input facts.`,
    `Return ONLY valid JSON with keys: "title", "description", "shortDescription", "tags" (array of max 10 lowercase strings), "category", "subcategory".`,
    `Facts:`,
    JSON.stringify({
      title: product.title || '',
      brand: product.brand || '',
      categoryHint: product.category || inferred.category,
      description: product.description || '',
      colours: product.colours || [],
      sizes: product.sizes || [],
      specifications: product.specifications || {},
      platform: product.platform || 'Retailer',
    }),
  ].join('\n')

  // Gemini API (server-side only if configured)
  const geminiKey = process.env.GEMINI_API_KEY
  if (geminiKey && product.title) {
    try {
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.6 },
          }),
        },
      )
      if (resp.ok) {
        const json = (await resp.json()) as any
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text || ''
        const parsed = JSON.parse(text)
        if (parsed?.description) {
          return {
            aiSource: 'gemini',
            title: String(parsed.title || fallback.seoTitle || product.title || ''),
            description: String(parsed.description),
            shortDescription: String(parsed.shortDescription || fallback.shortDescription),
            tags: Array.isArray(parsed.tags) ? parsed.tags.map((t: any) => String(t).toLowerCase()).slice(0, 12) : fallback.tags,
            category: String(parsed.category || product.category || inferred.category),
            subcategory: String(parsed.subcategory || product.subcategory || inferred.subcategory),
          }
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  // OpenAI API (server-side only if configured)
  const openaiKey = process.env.OPENAI_API_KEY
  if (openaiKey && product.title) {
    try {
      const resp = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          response_format: { type: 'json_object' },
          temperature: 0.6,
          messages: [{ role: 'user', content: prompt }],
        }),
      })
      if (resp.ok) {
        const json = (await resp.json()) as any
        const text = json?.choices?.[0]?.message?.content || ''
        const parsed = JSON.parse(text)
        if (parsed?.description) {
          return {
            aiSource: 'openai',
            title: String(parsed.title || fallback.seoTitle || product.title || ''),
            description: String(parsed.description),
            shortDescription: String(parsed.shortDescription || fallback.shortDescription),
            tags: Array.isArray(parsed.tags) ? parsed.tags.map((t: any) => String(t).toLowerCase()).slice(0, 12) : fallback.tags,
            category: String(parsed.category || product.category || inferred.category),
            subcategory: String(parsed.subcategory || product.subcategory || inferred.subcategory),
          }
        }
      }
    } catch {
      // Fall through cleanly
    }
  }

  return {
    aiSource: 'template',
    title: fallback.seoTitle || product.title || '',
    description: fallback.description,
    shortDescription: fallback.shortDescription,
    tags: fallback.tags,
    category: product.category || inferred.category,
    subcategory: product.subcategory || inferred.subcategory,
  }
}

export default async function handler(req: VercelReq, res: VercelRes) {
  if ((req.method || 'POST').toUpperCase() !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Method not allowed' })
  }

  const ctx = await requireActiveAdmin(req, res)
  if (!ctx) return

  const body = parseJsonBody<{
    productUrl?: string
    affiliateUrl?: string
    imageUrl?: string
    tone?: string
  }>(req)

  const productUrl = String(body.productUrl || '').trim()
  const affiliateUrl = String(body.affiliateUrl || '').trim()
  const manualImageUrl = String(body.imageUrl || '').trim()
  const tone = ['gen-z', 'editorial', 'minimal'].includes(String(body.tone))
    ? String(body.tone)
    : 'gen-z'

  if (!productUrl || !isSafePublicHttpsUrl(productUrl)) {
    return res.status(400).json({ error: 'Please provide a valid public https:// product URL.' })
  }
  if (!affiliateUrl || !isSafePublicHttpsUrl(affiliateUrl)) {
    return res.status(400).json({ error: 'Please provide a valid https:// affiliate tracking URL.' })
  }
  if (manualImageUrl && !isSafePublicHttpsUrl(manualImageUrl)) {
    return res.status(400).json({ error: 'Optional product image URL must be a valid https:// URL.' })
  }

  const platform = detectPlatform(productUrl)
  const warnings: string[] = []
  let sourceMethod: 'public_metadata' | 'manual_fallback' = 'manual_fallback'

  const extracted: ExtractedProduct = {
    title: '',
    images: manualImageUrl ? [manualImageUrl] : [],
    price: null,
    originalPrice: null,
    discountVerified: false,
    category: 'T-Shirts',
    subcategory: '',
    description: '',
    shortDescription: '',
    specifications: {},
    sizes: [],
    colours: [],
    tags: [],
    brand: '',
    audience: 'Unisex',
    platform,
  }

  // Note: Strictly uses polite public metadata fetch only — NEVER bypasses CAPTCHAs or anti-bot walls.
  // Authorized Amazon PA-API 5 / Flipkart Affiliate API credentials can be wired in here when provisioned.
  try {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 7000)
    const fetchRes = await fetch(productUrl, {
      method: 'GET',
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'StyleLoopCatalogMetadataBot/1.0 (+https://styleloop2.vercel.app)',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-IN,en;q=0.9',
      },
    })
    clearTimeout(timer)

    if (fetchRes.status === 403 || fetchRes.status === 429 || fetchRes.status === 503) {
      warnings.push(
        `${platform} restricted automated metadata reading (HTTP ${fetchRes.status}). We respected the protection — please complete missing fields manually below.`,
      )
    } else if (!fetchRes.ok) {
      warnings.push(
        `Could not retrieve public metadata (HTTP ${fetchRes.status}). Complete any missing fields manually below.`,
      )
    } else {
      const html = (await fetchRes.text()).slice(0, 350_000)
      const isBotPage = /robot check|captcha|validatecaptcha|sorry\/index/i.test(html.slice(0, 12_000))

      if (isBotPage) {
        warnings.push(
          `${platform} returned a bot/CAPTCHA verification page. We do not bypass platform protections — please enter details manually below (your affiliate URL is already attached).`,
        )
      } else {
        sourceMethod = 'public_metadata'

        // 1. JSON-LD Product data (most structured & reliable when exposed)
        const jsonLdProducts = parseJsonLdProducts(html)
        const ld = jsonLdProducts[0]
        if (ld) {
          if (ld.name) extracted.title = decodeHtml(String(ld.name))
          if (ld.description) extracted.description = decodeHtml(String(ld.description))
          if (ld.brand?.name) extracted.brand = decodeHtml(String(ld.brand.name))
          if (typeof ld.brand === 'string') extracted.brand = decodeHtml(ld.brand)
          if (ld.color) {
            extracted.colours = Array.isArray(ld.color)
              ? ld.color.map((c: any) => decodeHtml(String(c))).slice(0, 6)
              : [decodeHtml(String(ld.color))]
          }
          const ldImgs = Array.isArray(ld.image) ? ld.image : ld.image ? [ld.image] : []
          for (const im of ldImgs) {
            const url = typeof im === 'string' ? im : im?.url
            if (url && isSafePublicHttpsUrl(url) && !extracted.images.includes(url)) {
              extracted.images.push(url)
            }
          }
          const offer = Array.isArray(ld.offers) ? ld.offers[0] : ld.offers
          if (offer?.price) {
            extracted.price = extractCleanNumber(offer.price)
          }
          if (offer?.highPrice) {
            extracted.originalPrice = extractCleanNumber(offer.highPrice)
          }
          if (ld.material) {
            extracted.specifications.Material = decodeHtml(String(ld.material))
          }
        }

        // 2. Open Graph & Meta fallbacks
        if (!extracted.title) {
          extracted.title =
            parseMetaTag(html, 'og:title') ||
            parseMetaTag(html, 'twitter:title') ||
            decodeHtml((html.match(/<title[^>]*>([^<]+)<\/title>/i) || [])[1] || '')
              .replace(/\s*[:|-]\s*(Amazon\.in|Flipkart\.com).*$/i, '')
              .trim()
        }
        if (!extracted.description) {
          extracted.description =
            parseMetaTag(html, 'og:description') ||
            parseMetaTag(html, 'description')
        }
        const ogImg = parseMetaTag(html, 'og:image') || parseMetaTag(html, 'twitter:image')
        if (ogImg && isSafePublicHttpsUrl(ogImg) && !extracted.images.includes(ogImg)) {
          extracted.images.push(ogImg)
        }
        if (extracted.price === null) {
          const ogPrice =
            parseMetaTag(html, 'product:price:amount') ||
            parseMetaTag(html, 'og:price:amount')
          extracted.price = extractCleanNumber(ogPrice)
        }

        if (extracted.title) {
          extracted.specifications.Platform = platform
        }
      }
    }
  } catch (err) {
    warnings.push(
      `Direct metadata lookup could not reach ${platform} (${err instanceof Error ? err.message : 'timeout'}). Please fill in missing product fields manually below.`,
    )
  }

  // Infer category & subcategory from real extracted text
  if (extracted.title || extracted.description) {
    const inferred = inferCategory(`${extracted.title} ${extracted.description}`)
    extracted.category = inferred.category
    extracted.subcategory = inferred.subcategory
    extracted.audience = inferred.audience
  }

  // Never mark discount verified automatically from scraped metadata
  extracted.discountVerified = false

  // AI description & metadata generation (uses Gemini/OpenAI if env key exists, otherwise honest template)
  const copy = await generateAiCopyWithLlm(extracted, tone)
  if (extracted.title) {
    extracted.description = copy.description
    extracted.shortDescription = copy.shortDescription
    extracted.tags = copy.tags
    extracted.category = copy.category
    extracted.subcategory = copy.subcategory
  }

  if (copy.aiSource === 'template') {
    warnings.push(
      'AI Copy used StyleLoop’s built-in Gen-Z template generator (no GEMINI_API_KEY / OPENAI_API_KEY configured on server).',
    )
  }
  if (!process.env.AMAZON_PAAPI_ACCESS_KEY && platform === 'Amazon') {
    warnings.push(
      'Amazon PA-API credentials are not configured — price/MRP are never invented and must be verified before publishing.',
    )
  }
  if (!process.env.FLIPKART_AFFILIATE_TOKEN && platform === 'Flipkart') {
    warnings.push(
      'Flipkart Affiliate API token is not configured — price/MRP are never invented and must be verified before publishing.',
    )
  }

  // Duplicate detection against existing Supabase catalog
  const duplicates: DuplicateMatch[] = []
  try {
    const { data: urlMatches } = await ctx.adminClient
      .from('products')
      .select('id, name, slug, published')
      .ilike('source_url', productUrl)
      .limit(5)
    for (const m of urlMatches || []) {
      duplicates.push({ id: m.id, name: m.name, slug: m.slug || m.id, reason: 'Matching original URL', published: Boolean(m.published) })
    }

    const { data: affMatches } = await ctx.adminClient
      .from('affiliate_links')
      .select('product_id')
      .eq('url', affiliateUrl)
      .limit(5)
    if (affMatches && affMatches.length > 0) {
      const ids = affMatches.map((a: any) => a.product_id)
      const { data: linkedProducts } = await ctx.adminClient
        .from('products')
        .select('id, name, slug, published')
        .in('id', ids)
      for (const lp of linkedProducts || []) {
        if (!duplicates.some((d) => d.id === lp.id)) {
          duplicates.push({ id: lp.id, name: lp.name, slug: lp.slug || lp.id, reason: 'Matching affiliate URL', published: Boolean(lp.published) })
        }
      }
    }

    if (extracted.title && extracted.title.length >= 5) {
      const { data: nameMatches } = await ctx.adminClient
        .from('products')
        .select('id, name, slug, published')
        .ilike('name', `%${extracted.title.slice(0, 32).replace(/[%_]/g, '')}%`)
        .limit(3)
      for (const nm of nameMatches || []) {
        if (!duplicates.some((d) => d.id === nm.id)) {
          duplicates.push({ id: nm.id, name: nm.name, slug: nm.slug || nm.id, reason: 'Similar product title', published: Boolean(nm.published) })
        }
      }
    }
  } catch {
    // Non-fatal if migration 005 columns aren't applied yet
  }

  const missingFields: string[] = []
  if (!extracted.title) missingFields.push('title')
  if (extracted.images.length === 0) missingFields.push('images')
  if (extracted.price === null) missingFields.push('price')
  if (!extracted.brand) missingFields.push('brand')

  await logAdminAction(ctx.adminClient, ctx.admin, {
    action: 'product_imported',
    entityType: 'product',
    entityLabel: extracted.title || productUrl.slice(0, 80),
    details: {
      platform,
      sourceMethod,
      aiSource: copy.aiSource,
      missingFields,
      duplicateCount: duplicates.length,
    },
  })

  return res.status(200).json({
    extracted,
    seoTitle: copy.title || extracted.title,
    affiliateUrl,
    productUrl,
    sourceMethod,
    aiSource: copy.aiSource,
    missingFields,
    warnings,
    duplicates,
  })
}
