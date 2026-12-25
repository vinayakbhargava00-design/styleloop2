import type { Audience } from '../types'

export function detectRetailerPlatform(rawUrl: string): 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO' | 'Other' {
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

export function inferFashionCategory(text: string): {
  category: string
  subcategory: string
  audience: Audience
} {
  const lower = text.toLowerCase()
  const isWomen = /\b(women|woman|womens|ladies|girls)\b/.test(lower)
  const isMen = /\b(men|man|mens|boys|gents)\b/.test(lower) && !isWomen

  const rules: { keywords: string[]; category: string; subcategory: string; audience: Audience }[] = [
    { keywords: ['banarasi', 'saree', 'sari'], category: 'Sarees', subcategory: "Women's Sarees", audience: 'Women' },
    { keywords: ['lehenga', 'chaniya'], category: 'Lehengas', subcategory: 'Lehengas', audience: 'Women' },
    { keywords: ['anarkali'], category: 'Anarkali Suits', subcategory: 'Anarkali Suits', audience: 'Women' },
    { keywords: ['salwar', 'sharara', 'palazzo'], category: 'Salwar Suits', subcategory: 'Salwar Suits', audience: 'Women' },
    { keywords: ['kurti', 'chikankari'], category: 'Kurtis', subcategory: 'Kurtis', audience: 'Women' },
    { keywords: ['sherwani'], category: 'Sherwani', subcategory: 'Sherwani', audience: 'Men' },
    { keywords: ['nehru jacket', 'bundi', 'ethnic jacket'], category: 'Ethnic Jackets', subcategory: 'Ethnic Jackets', audience: 'Men' },
    { keywords: ['kurta'], category: "Men's Kurta", subcategory: "Men's Kurta", audience: 'Men' },
    { keywords: ['co-ord', 'coord', 'matching set'], category: 'Co-ord Sets', subcategory: 'Two-Piece Sets', audience: 'Women' },
    { keywords: ['dress', 'maxi', 'midi', 'gown'], category: 'Dresses', subcategory: 'Midi Dresses', audience: 'Women' },
    { keywords: ['crop top', 'blouse', 'top', 'camisole'], category: 'Tops', subcategory: 'Everyday Tops', audience: 'Women' },
    { keywords: ['hoodie', 'sweatshirt'], category: 'Hoodies', subcategory: 'Pullover', audience: 'Unisex' },
    { keywords: ['t-shirt', 'tshirt', 'tee', 'polo'], category: 'T-Shirts', subcategory: 'Oversized', audience: 'Unisex' },
    { keywords: ['shirt', 'linen shirt', 'overshirt'], category: 'Shirts', subcategory: 'Casual Shirts', audience: 'Men' },
    { keywords: ['cargo', 'trouser', 'jeans', 'pant'], category: 'Bottoms', subcategory: 'Trousers', audience: 'Unisex' },
    { keywords: ['sneaker', 'trainer', 'shoe'], category: 'Sneakers', subcategory: 'Court', audience: 'Unisex' },
    { keywords: ['heel', 'sandal', 'mule', 'flat', 'footwear'], category: 'Footwear', subcategory: 'Heels & Flats', audience: 'Women' },
    { keywords: ['bag', 'handbag', 'tote', 'watch', 'sunglass', 'belt'], category: 'Accessories', subcategory: 'Accessories', audience: 'Unisex' },
  ]

  for (const r of rules) {
    if (r.keywords.some((k) => lower.includes(k))) {
      return {
        category: r.category,
        subcategory: r.subcategory,
        audience: isWomen ? 'Women' : isMen ? 'Men' : r.audience,
      }
    }
  }
  return {
    category: 'T-Shirts',
    subcategory: 'Essentials',
    audience: isWomen ? 'Women' : isMen ? 'Men' : 'Unisex',
  }
}

export function buildLocalTemplateCopy(input: {
  title: string
  brand?: string
  category?: string
  subcategory?: string
  colours?: string[]
  fabric?: string
  platform?: string
  tone?: 'gen-z' | 'editorial' | 'minimal'
  rawDescription?: string
}) {
  const title = input.title.trim()
  const inferred = inferFashionCategory(`${title} ${input.rawDescription || ''}`)
  const category = input.category?.trim() || inferred.category
  const subcategory = input.subcategory?.trim() || inferred.subcategory
  const brand = input.brand?.trim() || ''
  const colours = (input.colours || []).filter(Boolean)
  const platform = input.platform || 'the retailer'
  const tone = input.tone || 'gen-z'

  const opener =
    tone === 'editorial'
      ? `A considered ${category.toLowerCase()} piece styled for effortless day-to-evening versatility.`
      : tone === 'minimal'
        ? `Clean, understated ${category.toLowerCase()} built for modern everyday wardrobes.`
        : `Low-effort, high-impact ${category.toLowerCase()} energy — easy to dress up for plans or wear on repeat with your everyday staples.`

  const middle = [
    brand ? `By ${brand}.` : '',
    colours.length > 0 ? `Available colourway: ${colours.join(', ')}.` : '',
    input.fabric ? `Material noted: ${input.fabric}.` : '',
    input.rawDescription ? input.rawDescription.slice(0, 220) : '',
  ]
    .filter(Boolean)
    .join(' ')

  const tags = Array.from(
    new Set(
      `${title} ${brand} ${category} ${subcategory} ${colours.join(' ')} ${platform}`
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !['the', 'and', 'for', 'with', 'from', 'set'].includes(w)),
    ),
  ).slice(0, 12)

  return {
    aiSource: 'template' as const,
    title: title.length > 70 ? `${title.slice(0, 67).trim()}…` : title,
    description: `${opener} ${middle} Tap Shop Now to check live pricing, size charts, and delivery on ${platform}.`.trim(),
    shortDescription: `${brand ? `${brand} · ` : ''}${category}${colours.length ? ` in ${colours.slice(0, 2).join('/')}` : ''}. Curated on StyleLoop.`,
    tags,
    category,
    subcategory,
    audience: inferred.audience,
  }
}
