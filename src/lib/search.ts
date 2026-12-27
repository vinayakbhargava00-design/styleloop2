import type { Product } from '../types'

// Normalized fashion synonym & common typo map
const FASHION_ALIASES: Record<string, string[]> = {
  tshirt: ['t-shirt', 'tee', 'tees', 'tshrt', 't shirt', 't shrt'],
  oversized: ['oversizd', 'ovrszd', 'over size', 'oversize', 'baggy', 'relaxed'],
  relaxed: ['weekend', 'weekend outfit', 'weekend outfits', 'lounge', 'travel'],
  kurta: ['kurt', 'kurtha', 'kutra', 'kurthi'],
  kurti: ['kurti', 'kurt', 'kurthi', 'tunic'],
  saree: ['sare', 'sari', 'saari', 'saree', 'sarees', 'saris'],
  sneakers: ['sneaker', 'sneker', 'snekers', 'sneakrs', 'snkr', 'trainers', 'kicks', 'shoes'],
  hoodie: ['hoodi', 'hudi', 'hoody', 'hoodies', 'sweatshirt', 'pullover'],
  dress: ['dres', 'dresses', 'gown', 'maxi', 'midi', 'slip dress'],
  lehenga: ['lehnga', 'lahenga', 'lehengas', 'lehngas', 'chaniya'],
  anarkali: ['anarkli', 'anarkalis', 'anarkalee'],
  sherwani: ['sherwni', 'sherwanis', 'sharwani', 'groom'],
  salwar: ['salwr', 'shalwar', 'palazzo', 'sharara', 'churidar', 'suit'],
  coord: ['co-ord', 'co ord', 'coords', 'co-ords', 'matching set', 'set'],
  shirt: ['shrt', 'shirts', 'linen shirt', 'button down'],
  cargo: ['crgo', 'cargos', 'trousers', 'pants', 'bottoms'],
  bag: ['handbag', 'shoulder bag', 'tote', 'purse', 'clutch', 'bags'],
  jacket: ['jakt', 'jaket', 'jackets', 'nehru jacket', 'bundi', 'waistcoat', 'blazer'],
  footwear: ['footware', 'heels', 'sandals', 'mules', 'flats', 'loafers', 'shoes'],
  accessories: ['accessory', 'accesories', 'acessories', 'jewellery', 'jewelry', 'watch', 'sunglasses'],
  festive: ['diwali', 'festival', 'wedding', 'party', 'occasion', 'ethnic', 'traditional'],
  traditional: ['ethnic', 'indian', 'festive', 'heritage', 'wedding', 'desi'],
  women: ['woman', 'womens', 'female', 'ladies', 'girls'],
  men: ['man', 'mens', 'male', 'gents', 'boys'],
  top: ['tops', 'blouse', 'cami', 'camisole', 'crop top'],
}

// Build reverse alias lookup
const TOKEN_CANONICAL_MAP = new Map<string, string>()
for (const [canonical, variants] of Object.entries(FASHION_ALIASES)) {
  TOKEN_CANONICAL_MAP.set(canonical, canonical)
  for (const variant of variants) {
    TOKEN_CANONICAL_MAP.set(normalizeText(variant), canonical)
    TOKEN_CANONICAL_MAP.set(compactText(variant), canonical)
  }
}

export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['’`]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function compactText(input: string): string {
  return normalizeText(input).replace(/\s+/g, '')
}

// Damerau-Levenshtein distance (handles substitutions, insertions, deletions, adjacent transpositions)
export function editDistance(a: string, b: string): number {
  if (a === b) return 0
  if (!a.length) return b.length
  if (!b.length) return a.length

  const lenA = a.length
  const lenB = b.length
  const dp: number[][] = Array.from({ length: lenA + 1 }, () => new Array(lenB + 1).fill(0))

  for (let i = 0; i <= lenA; i++) dp[i][0] = i
  for (let j = 0; j <= lenB; j++) dp[0][j] = j

  for (let i = 1; i <= lenA; i++) {
    for (let j = 1; j <= lenB; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost,
      )
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1)
      }
    }
  }
  return dp[lenA][lenB]
}

function getAllowedDistance(tokenLength: number): number {
  if (tokenLength <= 2) return 0
  if (tokenLength <= 4) return 1
  if (tokenLength <= 7) return 2
  return 3
}

function expandCanonical(query: string): string[] {
  const norm = normalizeText(query)
  const comp = compactText(query)
  const hits = new Set<string>()
  const direct = TOKEN_CANONICAL_MAP.get(norm) || TOKEN_CANONICAL_MAP.get(comp)
  if (direct) hits.add(direct)

  // Fuzzy alias match for short typos like "t shrt", "snekers", "oversizd", "hoodi"
  if (comp.length >= 3) {
    let bestKey = ''
    let bestDist = Infinity
    for (const [alias, canonical] of TOKEN_CANONICAL_MAP.entries()) {
      const aliasComp = alias.replace(/\s+/g, '')
      if (Math.abs(aliasComp.length - comp.length) > 2) continue
      const dist = editDistance(comp, aliasComp)
      const allowed = aliasComp.length <= 4 ? 1 : 2
      if (dist <= allowed && dist < bestDist) {
        bestDist = dist
        bestKey = canonical
      }
    }
    if (bestKey) hits.add(bestKey)
  }

  return Array.from(hits)
}

interface FieldWeight {
  text: string
  tokens: string[]
  compact: string
  weight: number
}

function buildProductFields(product: Product): FieldWeight[] {
  const make = (raw: string, weight: number): FieldWeight => {
    const text = normalizeText(raw)
    return {
      text,
      tokens: text ? text.split(' ').filter(Boolean) : [],
      compact: text.replace(/\s+/g, ''),
      weight,
    }
  }

  return [
    make(product.name, 10),
    make(product.category, 8.5),
    make(product.subcategory, 8),
    make(product.brand, 7),
    make(product.tags.join(' '), 7.5),
    make(product.audience, 6),
    make(product.colours.join(' '), 6),
    make(product.occasion || '', 5),
    make(product.fabric || '', 4),
    make(product.description, 2.5),
  ]
}

function scoreSingleTermAgainstField(
  term: string,
  termCompact: string,
  field: FieldWeight,
  exactOnly = false,
): number {
  if (!field.text || !term) return 0

  // Exact word or phrase match
  if (field.text === term) return 12 * field.weight
  if (field.text.includes(term) && term.length >= 3) {
    // Word-boundary boost
    const boundaryRe = new RegExp(`\\b${term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)
    if (boundaryRe.test(field.text)) {
      return 9.5 * field.weight
    }
  }
  if (termCompact.length >= 4 && field.tokens.length > 1) {
    const joinedBoundary = field.tokens.some(
      (tok, i) =>
        tok === termCompact ||
        (i + 1 < field.tokens.length && (tok + field.tokens[i + 1]).startsWith(termCompact)),
    )
    if (joinedBoundary) {
      return 8.5 * field.weight
    }
  }

  let best = 0
  const maxDist = getAllowedDistance(termCompact.length)

  for (const token of field.tokens) {
    if (!token) continue
    if (token === termCompact) {
      best = Math.max(best, 10 * field.weight)
      continue
    }
    // Prefix match ("kurt" -> "kurta" / "kurti", "sare" -> "saree")
    if (termCompact.length >= 3 && token.startsWith(termCompact)) {
      if (exactOnly && token !== `${termCompact}s` && token !== `${termCompact}es` && termCompact.length < 5) {
        continue
      }
      const ratio = termCompact.length / token.length
      best = Math.max(best, (6.5 + ratio * 2.5) * field.weight)
      continue
    }
    // Fuzzy edit distance match only on original query tokens (never re-fuzzy expanded synonyms)
    if (!exactOnly && maxDist > 0 && Math.abs(token.length - termCompact.length) <= maxDist) {
      const dist = editDistance(termCompact, token)
      if (dist <= maxDist) {
        const similarity = 1 - dist / Math.max(token.length, termCompact.length)
        if (similarity >= 0.6) {
          best = Math.max(best, similarity * 7.2 * field.weight)
        }
      }
    }
  }

  return best
}

export interface SearchHit {
  product: Product
  score: number
}

export interface SearchSuggestions {
  products: Product[]
  categories: string[]
  didYouMean: string | null
  totalMatches: number
}

export function scoreProductMatch(product: Product, rawQuery: string): number {
  const normQuery = normalizeText(rawQuery)
  if (!normQuery) return 1

  const rawTokens = normQuery.split(' ').filter((t) => t.length >= 1)

  // Respect explicit gender intent in search queries (so "men tshirt" never returns Women's items)
  const genderTokenRe = /^(men|mens|man|male|gents|boys|women|womens|woman|female|ladies|girls)$/
  const hasMenIntent = rawTokens.some((t) => /^(men|mens|man|male|gents|boys)$/.test(t))
  const hasWomenIntent = rawTokens.some((t) => /^(women|womens|woman|female|ladies|girls)$/.test(t))
  if (hasMenIntent && !hasWomenIntent && product.audience === 'Women') {
    return 0
  }
  if (hasWomenIntent && !hasMenIntent && product.audience === 'Men') {
    return 0
  }

  const topicTokens =
    hasMenIntent !== hasWomenIntent ? rawTokens.filter((t) => !genderTokenRe.test(t)) : rawTokens
  const activeTokens = topicTokens.length > 0 ? topicTokens : rawTokens
  const effectiveQuery = activeTokens.join(' ')
  const compactQuery = effectiveQuery.replace(/\s+/g, '')

  const fields = buildProductFields(product)

  // Check whole-query canonical alias (handles "t shrt" -> "tshirt" -> "t-shirt")
  const queryCanonicals = expandCanonical(effectiveQuery)

  let totalScore = 0
  let matchedTerms = 0

  // Direct phrase match bonus across query (including compact "tshirt" matching "t shirt" / "t-shirt")
  for (const field of fields) {
    if (effectiveQuery.length >= 3 && field.text.includes(effectiveQuery)) {
      totalScore += 18 * field.weight
      break
    }
    if (compactQuery.length >= 4 && field.compact.includes(compactQuery)) {
      // Only award compact bonus when compact query aligns with a token start (avoid "tshirt" inside "sweatshirt")
      const tokenStartsMatch = field.tokens.some(
        (tok, i) =>
          tok.startsWith(compactQuery) ||
          (i + 1 < field.tokens.length && (tok + field.tokens[i + 1]).startsWith(compactQuery)),
      )
      if (tokenStartsMatch) {
        totalScore += 15 * field.weight
        break
      }
    }
  }

  // Whole-query canonical bonus (e.g. "t shrt" -> matches "T-Shirts" / "tee")
  if (queryCanonicals.length > 0) {
    for (const canonical of queryCanonicals) {
      const variants = [canonical, ...(FASHION_ALIASES[canonical] || [])]
      let aliasHitScore = 0
      for (const variant of variants) {
        const vNorm = normalizeText(variant)
        const vComp = vNorm.replace(/\s+/g, '')
        for (const field of fields) {
          // Only boost canonical expansion against structured fields (never re-fuzzy synonyms)
          if (field.weight >= 6) {
            const s = scoreSingleTermAgainstField(vNorm, vComp, field, true)
            if (s > aliasHitScore) aliasHitScore = s
          }
        }
      }
      if (aliasHitScore > 0) {
        totalScore += aliasHitScore * 0.9
        matchedTerms = Math.max(matchedTerms, activeTokens.length)
      }
    }
  }

  // Per-token scoring so multi-word queries like "ivory silk saree" or "mens kurta" rank accurately
  const meaningfulTokens = activeTokens.filter((t) => t.length >= 2 || activeTokens.length === 1)
  for (const token of meaningfulTokens) {
    let bestTokenScore = 0
    for (const field of fields) {
      const s = scoreSingleTermAgainstField(token, token, field)
      if (s > bestTokenScore) bestTokenScore = s
    }

    // Also try canonical expansion for each token
    const tokenCanonicals = expandCanonical(token)
    for (const canonical of tokenCanonicals) {
      const variants = [canonical, ...(FASHION_ALIASES[canonical] || []).slice(0, 3)]
      for (const v of variants) {
        const vn = normalizeText(v)
        const vc = vn.replace(/\s+/g, '')
        for (const field of fields) {
          if (field.weight < 6) continue
          const s = scoreSingleTermAgainstField(vn, vc, field, true) * 0.85
          if (s > bestTokenScore) bestTokenScore = s
        }
      }
    }

    if (bestTokenScore >= 14) {
      matchedTerms += 1
      totalScore += bestTokenScore
    }
  }

  // Strict relevance check: do not return unrelated items just to fill results
  const requiredMatches = meaningfulTokens.length >= 3 ? Math.ceil(meaningfulTokens.length * 0.6) : 1
  if (matchedTerms < requiredMatches && totalScore < 42) {
    return 0
  }

  // Reject weak accidental substring noise (e.g. random gibberish)
  if (totalScore < 28) {
    return 0
  }

  // If multi-word query had tokens that matched nothing, penalize slightly
  if (meaningfulTokens.length > 1 && matchedTerms < meaningfulTokens.length) {
    totalScore *= 0.65
  }

  return totalScore
}

export function fuzzySearchProducts(products: Product[], query: string): SearchHit[] {
  const cleaned = normalizeText(query)
  if (!cleaned) {
    return products.map((product) => ({ product, score: 1 }))
  }

  return products
    .map((product) => ({ product, score: scoreProductMatch(product, cleaned) }))
    .filter((hit) => hit.score > 0)
    .sort((a, b) => b.score - a.score)
}

export function getSearchSuggestions(
  products: Product[],
  query: string,
  allCategories: string[],
  limit = 6,
): SearchSuggestions {
  const cleaned = normalizeText(query)
  if (!cleaned) {
    return { products: [], categories: [], didYouMean: null, totalMatches: 0 }
  }

  const hits = fuzzySearchProducts(products, cleaned)
  const matchedCats = new Set<string>()

  // Direct/fuzzy category matches
  for (const cat of allCategories) {
    if (cat === 'All') continue
    const cn = normalizeText(cat)
    const cc = cn.replace(/\s+/g, '')
    const qc = cleaned.replace(/\s+/g, '')
    if (
      cn.includes(cleaned) ||
      cc.includes(qc) ||
      (qc.length >= 3 && editDistance(qc, cc) <= getAllowedDistance(cc.length))
    ) {
      matchedCats.add(cat)
    }
  }

  // Add top hit categories
  for (const h of hits.slice(0, 6)) {
    matchedCats.add(h.product.category)
  }

  let didYouMean: string | null = null
  const canonicals = expandCanonical(cleaned)
  if (canonicals.length > 0) {
    const labelMap: Record<string, string> = {
      tshirt: 'T-Shirts',
      oversized: 'Oversized',
      kurta: 'Kurtas',
      kurti: 'Kurtis',
      saree: 'Sarees',
      sneakers: 'Sneakers',
      hoodie: 'Hoodies',
      lehenga: 'Lehengas',
      anarkali: 'Anarkali Suits',
      sherwani: 'Sherwani',
      salwar: 'Salwar Suits',
      coord: 'Co-ord Sets',
      footwear: 'Footwear',
      accessories: 'Accessories',
      jacket: 'Ethnic Jackets',
      dress: 'Dresses',
      top: 'Tops',
    }
    const candidate = labelMap[canonicals[0]] || canonicals[0]
    if (normalizeText(candidate) !== cleaned && !normalizeText(candidate).includes(cleaned)) {
      didYouMean = candidate
    }
  }

  return {
    products: hits.slice(0, limit).map((h) => h.product),
    categories: Array.from(matchedCats).slice(0, 5),
    didYouMean,
    totalMatches: hits.length,
  }
}

export function getSuggestedKeywords(products: Product[]): string[] {
  const counts = new Map<string, number>()
  for (const p of products) {
    counts.set(p.category, (counts.get(p.category) || 0) + 1)
  }
  return Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([cat]) => cat)
}
