import type { Collection, Product } from '../types'

export const formatRupee = (amount: number): string =>
  `₹${Math.round(amount).toLocaleString('en-IN')}`

export function getVerifiedDiscountPercent(
  price: number,
  originalPrice?: number | null,
  discountVerified?: boolean,
): number | null {
  if (!discountVerified) return null
  if (!originalPrice || originalPrice <= price || price <= 0) return null
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100)
  return pct > 0 && pct <= 95 ? pct : null
}

export function getReferenceSavingsPercent(
  price: number,
  originalPrice?: number | null,
): number | null {
  if (!originalPrice || originalPrice <= price || price <= 0) return null
  const pct = Math.round(((originalPrice - price) / originalPrice) * 100)
  return pct > 0 && pct <= 95 ? pct : null
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function isValidHttpsUrl(raw?: string | null): boolean {
  if (!raw) return false
  try {
    const parsed = new URL(raw.trim())
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function isCollectionActiveNow(collection: Collection, now = new Date()): boolean {
  if (!collection.isActive) return false
  const nowMs = now.getTime()
  if (collection.startsAt) {
    const startMs = new Date(collection.startsAt).getTime()
    if (!Number.isNaN(startMs) && startMs > nowMs) return false
  }
  if (collection.endsAt) {
    const endMs = new Date(collection.endsAt).getTime()
    if (!Number.isNaN(endMs) && endMs < nowMs) return false
  }
  return true
}

export function getCollectionStatus(
  collection: Collection,
  now = new Date(),
): 'active' | 'scheduled' | 'expired' | 'inactive' {
  if (!collection.isActive) return 'inactive'
  const nowMs = now.getTime()
  if (collection.endsAt) {
    const endMs = new Date(collection.endsAt).getTime()
    if (!Number.isNaN(endMs) && endMs < nowMs) return 'expired'
  }
  if (collection.startsAt) {
    const startMs = new Date(collection.startsAt).getTime()
    if (!Number.isNaN(startMs) && startMs > nowMs) return 'scheduled'
  }
  return 'active'
}

export function formatShortDate(iso?: string | null): string {
  if (!iso) return 'Open'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function getRetailerSearchUrl(
  product: Product,
  platform: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO',
): string {
  const brandClean = product.brand.trim()
  const nameClean = product.name.trim()
  const combined =
    brandClean && !nameClean.toLowerCase().includes(brandClean.toLowerCase())
      ? `${brandClean} ${nameClean}`
      : nameClean || brandClean
  const query = encodeURIComponent(combined)
  if (platform === 'Myntra') {
    return `https://www.myntra.com/${encodeURIComponent(combined.toLowerCase().replace(/\s+/g, '-'))}`
  }
  if (platform === 'AJIO') {
    return `https://www.ajio.com/search/?text=${query}`
  }
  return platform === 'Amazon'
    ? `https://www.amazon.in/s?k=${query}`
    : `https://www.flipkart.com/search?q=${query}`
}

export function csvEscape(value: unknown): string {
  const str = String(value ?? '')
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]): void {
  const csv = rows.map((row) => row.map(csvEscape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function getDaysRemaining(iso?: string | null): number | null {
  if (!iso) return null
  const end = new Date(iso).getTime()
  if (Number.isNaN(end)) return null
  const diff = Math.ceil((end - Date.now()) / (1000 * 60 * 60 * 24))
  return diff >= 0 ? diff : null
}

const COLOUR_SWATCH_MAP: Record<string, string> = {
  ivory: '#f4efe6',
  cream: '#efe5d1',
  champagne: '#d7c6a7',
  sand: '#cbb799',
  beige: '#d8ccb8',
  stone: '#b6afa3',
  black: '#1c1b19',
  charcoal: '#3c3b38',
  white: '#ffffff',
  olive: '#5c6244',
  sage: '#95a18a',
  khaki: '#a9956f',
  grey: '#8d8b86',
  gray: '#8d8b86',
  navy: '#25324c',
  gold: '#bfa05f',
  'antique gold': '#a88749',
  maroon: '#6d232b',
  burgundy: '#5d1f29',
  emerald: '#235a45',
  rose: '#c98e8d',
  'dusty rose': '#c49692',
  blush: '#dfc0ba',
  rust: '#9c4c34',
  mustard: '#c69936',
  teal: '#2a666a',
  indigo: '#2e3e63',
  brown: '#5c412d',
  tan: '#b6895b',
  camel: '#b99365',
  espresso: '#35261c',
  pink: '#dfb2b8',
  blue: '#46648b',
  lavender: '#b4a7c4',
  silver: '#c2c4c7',
  wine: '#5f202c',
  red: '#9a2929',
  yellow: '#d8b651',
}

export function getSwatchColor(colourName: string): string {
  const key = colourName.trim().toLowerCase()
  return COLOUR_SWATCH_MAP[key] || '#d5cec0'
}
