import { useState } from 'react'
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react'
import { ProductCard } from '../../components/ProductCard'
import { adminApiFetch } from '../../lib/adminApi'
import { buildLocalTemplateCopy, detectRetailerPlatform, inferFashionCategory } from '../../lib/aiCopy'
import {
  type AdminProfile,
  checkDuplicateProducts,
  logAdminActivity,
  saveProduct,
} from '../../lib/catalog'
import { getVerifiedDiscountPercent, isValidHttpsUrl, slugify } from '../../lib/format'
import { uploadMediaFile } from '../../lib/supabase'
import type {
  Audience,
  Brand,
  Category,
  DuplicateMatch,
  ImportedProductResult,
  Product,
} from '../../types'

interface AiImporterPanelProps {
  admin: AdminProfile
  categories: Category[]
  brands: Brand[]
  defaultTone: 'gen-z' | 'editorial' | 'minimal'
  onPublished: () => Promise<void>
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void
}

interface DraftState {
  title: string
  shortDescription: string
  description: string
  brand: string
  category: string
  subcategory: string
  audience: Audience
  price: string
  originalPrice: string
  discountVerified: boolean
  sizesText: string
  coloursText: string
  tagsText: string
  images: string[]
  specs: { key: string; value: string }[]
  productUrl: string
  affiliateUrl: string
  platform: 'Amazon' | 'Flipkart' | 'Myntra' | 'AJIO' | 'Other'
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock'
  featured: boolean
  isTrending: boolean
  isNewArrival: boolean
}

const emptyDraft = (productUrl = '', affiliateUrl = ''): DraftState => ({
  title: '',
  shortDescription: '',
  description: '',
  brand: '',
  category: 'T-Shirts',
  subcategory: '',
  audience: 'Unisex',
  price: '',
  originalPrice: '',
  discountVerified: false,
  sizesText: 'S, M, L, XL',
  coloursText: '',
  tagsText: '',
  images: [],
  specs: [],
  productUrl,
  affiliateUrl,
  platform: detectRetailerPlatform(productUrl || affiliateUrl),
  stockStatus: 'in_stock',
  featured: false,
  isTrending: false,
  isNewArrival: true,
})

export function AiImporterPanel({
  admin,
  categories,
  brands,
  defaultTone,
  onPublished,
  onToast,
}: AiImporterPanelProps) {
  const [productUrl, setProductUrl] = useState('')
  const [affiliateUrl, setAffiliateUrl] = useState('')
  const [optionalImageUrl, setOptionalImageUrl] = useState('')
  const [tone, setTone] = useState<'gen-z' | 'editorial' | 'minimal'>(defaultTone)

  const [importing, setImporting] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [saving, setSaving] = useState<'draft' | 'publish' | null>(null)
  const [uploading, setUploading] = useState(false)

  const [draft, setDraft] = useState<DraftState | null>(null)
  const [metaInfo, setMetaInfo] = useState<{
    sourceMethod: string
    aiSource: string
    missingFields: string[]
    warnings: string[]
  } | null>(null)
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([])
  const [newImageUrl, setNewImageUrl] = useState('')
  const [newSpecKey, setNewSpecKey] = useState('')
  const [newSpecVal, setNewSpecVal] = useState('')
  const [error, setError] = useState('')
  const [confirmDuplicatePublish, setConfirmDuplicatePublish] = useState(false)

  const parseCsv = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setConfirmDuplicatePublish(false)

    if (!isValidHttpsUrl(productUrl)) {
      setError('Please enter a valid original product URL (Amazon / Flipkart).')
      return
    }
    if (!isValidHttpsUrl(affiliateUrl)) {
      setError('Please enter a valid affiliate tracking URL.')
      return
    }
    if (optionalImageUrl.trim() && !isValidHttpsUrl(optionalImageUrl.trim())) {
      setError('Optional product image URL must start with https://')
      return
    }

    setImporting(true)

    const apiRes = await adminApiFetch<ImportedProductResult>('/api/admin/import-product', {
      method: 'POST',
      body: {
        productUrl: productUrl.trim(),
        affiliateUrl: affiliateUrl.trim(),
        imageUrl: optionalImageUrl.trim() || undefined,
        tone,
      },
    })

    if (apiRes.ok && apiRes.data) {
      const r = apiRes.data
      const ex = r.extracted
      setDraft({
        title: r.seoTitle || ex.title || '',
        shortDescription: ex.shortDescription || '',
        description: ex.description || '',
        brand: ex.brand || '',
        category: ex.category || 'T-Shirts',
        subcategory: ex.subcategory || '',
        audience: ex.audience || 'Unisex',
        price: ex.price !== null ? String(ex.price) : '',
        originalPrice: ex.originalPrice !== null ? String(ex.originalPrice) : '',
        discountVerified: false,
        sizesText: ex.sizes.length ? ex.sizes.join(', ') : 'S, M, L, XL',
        coloursText: ex.colours.join(', '),
        tagsText: ex.tags.join(', '),
        images: ex.images,
        specs: Object.entries(ex.specifications || {}).map(([key, value]) => ({ key, value })),
        productUrl: r.productUrl,
        affiliateUrl: r.affiliateUrl,
        platform: ex.platform,
        stockStatus: 'in_stock',
        featured: false,
        isTrending: false,
        isNewArrival: true,
      })
      setMetaInfo({
        sourceMethod: r.sourceMethod,
        aiSource: r.aiSource,
        missingFields: r.missingFields,
        warnings: r.warnings,
      })
      setDuplicates(r.duplicates || [])
      setImporting(false)
      onToast(
        ex.title
          ? 'Product details extracted — review and edit before publishing.'
          : 'Platform blocked automated fetch — enter details manually below.',
        ex.title ? 'success' : 'info',
      )
      return
    }

    // Plain Vite dev server fallback (no serverless runtime) — still runs duplicate check & manual editor
    if (apiRes.networkUnavailable) {
      const platform = detectRetailerPlatform(productUrl)
      const inferred = inferFashionCategory(productUrl)
      const dups = await checkDuplicateProducts({
        sourceUrl: productUrl.trim(),
        affiliateUrl: affiliateUrl.trim(),
      })

      setDraft({
        ...emptyDraft(productUrl.trim(), affiliateUrl.trim()),
        category: inferred.category,
        subcategory: inferred.subcategory,
        audience: inferred.audience,
        platform,
        images: optionalImageUrl.trim() ? [optionalImageUrl.trim()] : [],
      })
      setMetaInfo({
        sourceMethod: 'manual_fallback',
        aiSource: 'template',
        missingFields: ['title', 'price', 'brand', ...(optionalImageUrl.trim() ? [] : ['images'])],
        warnings: [
          'Running in local Vite dev mode without Vercel /api serverless functions, so automated URL extraction is disabled here. Fill in the title & price below and click “Generate AI Copy” — saving & publishing directly to Supabase works immediately!',
        ],
      })
      setDuplicates(dups)
      await logAdminActivity(admin, {
        action: 'product_imported',
        entityType: 'product',
        entityLabel: productUrl.trim().slice(0, 90),
        details: { platform, sourceMethod: 'manual_fallback' },
      })
      setImporting(false)
      onToast('Ready for manual completion & AI copy generation', 'info')
      return
    }

    setImporting(false)
    setError(apiRes.error || 'Import failed. Please check the URLs and try again.')
  }

  const handleRegenerateCopy = async () => {
    if (!draft) return
    if (!draft.title.trim()) {
      setError('Enter a product title first so AI copy can be generated accurately.')
      return
    }
    setError('')
    setRegenerating(true)

    const apiRes = await adminApiFetch<{
      aiSource: string
      title: string
      description: string
      shortDescription: string
      tags: string[]
      category: string
      subcategory: string
    }>('/api/admin/generate-copy', {
      method: 'POST',
      body: {
        title: draft.title,
        brand: draft.brand,
        category: draft.category,
        subcategory: draft.subcategory,
        colours: parseCsv(draft.coloursText),
        fabric: draft.specs.find((s) => /fabric|material/i.test(s.key))?.value || '',
        platform: draft.platform,
        tone,
        rawDescription: draft.description,
      },
    })

    if (apiRes.ok && apiRes.data) {
      const c = apiRes.data
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              title: c.title || prev.title,
              description: c.description || prev.description,
              shortDescription: c.shortDescription || prev.shortDescription,
              tagsText: Array.isArray(c.tags) ? c.tags.join(', ') : prev.tagsText,
              category: c.category || prev.category,
              subcategory: c.subcategory || prev.subcategory,
            }
          : prev,
      )
      setMetaInfo((prev) => (prev ? { ...prev, aiSource: c.aiSource } : prev))
      setRegenerating(false)
      onToast(`Generated ${tone} product copy (${c.aiSource})`, 'success')
      return
    }

    // Local transparent template fallback
    const local = buildLocalTemplateCopy({
      title: draft.title,
      brand: draft.brand,
      category: draft.category,
      subcategory: draft.subcategory,
      colours: parseCsv(draft.coloursText),
      fabric: draft.specs.find((s) => /fabric|material/i.test(s.key))?.value || '',
      platform: draft.platform,
      tone,
    })
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            title: local.title || prev.title,
            description: local.description,
            shortDescription: local.shortDescription,
            tagsText: local.tags.join(', '),
            category: local.category,
            subcategory: local.subcategory,
          }
        : prev,
    )
    setMetaInfo((prev) => (prev ? { ...prev, aiSource: local.aiSource } : prev))
    setRegenerating(false)
    onToast('Generated Gen-Z template copy (no external LLM key required)', 'success')
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length || !draft) return
    setUploading(true)
    try {
      const urls: string[] = []
      for (const file of files) {
        urls.push(await uploadMediaFile(file, 'products'))
      }
      setDraft((prev) => (prev ? { ...prev, images: [...prev.images, ...urls] } : prev))
      onToast(`Uploaded ${urls.length} image${urls.length === 1 ? '' : 's'}`, 'success')
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Upload failed', 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleSave = async (publish: boolean) => {
    if (!draft) return
    setError('')

    const priceNum = Number(draft.price)
    const mrpNum = draft.originalPrice.trim() ? Number(draft.originalPrice) : null

    if (!draft.title.trim()) {
      setError('Product title is required.')
      return
    }
    if (!Number.isFinite(priceNum) || priceNum <= 0) {
      setError('Enter a valid selling price greater than 0 (prices are never invented).')
      return
    }
    if (draft.images.length === 0) {
      setError('Add at least one product image URL or upload an image file.')
      return
    }
    if (!isValidHttpsUrl(draft.affiliateUrl)) {
      setError('Valid affiliate tracking URL is required.')
      return
    }

    // Re-check duplicates right before publishing
    setSaving(publish ? 'publish' : 'draft')
    const liveDups = await checkDuplicateProducts({
      name: draft.title,
      sourceUrl: draft.productUrl,
      affiliateUrl: draft.affiliateUrl,
    })
    setDuplicates(liveDups)

    if (publish && liveDups.length > 0 && !confirmDuplicatePublish) {
      setSaving(null)
      setError(
        `Possible duplicate product detected (${liveDups.map((d) => d.name).join(', ')}). Review the warning banner below, then click "Publish Product Anyway" only if it is a distinct item.`,
      )
      setConfirmDuplicatePublish(true)
      return
    }

    const specsRecord: Record<string, string> = {}
    for (const s of draft.specs) {
      if (s.key.trim() && s.value.trim()) specsRecord[s.key.trim()] = s.value.trim()
    }

    const amazonUrl = draft.platform === 'Amazon' ? draft.affiliateUrl.trim() : ''
    const flipkartUrl = draft.platform === 'Flipkart' ? draft.affiliateUrl.trim() : ''
    const myntraUrl = draft.platform === 'Myntra' ? draft.affiliateUrl.trim() : ''
    const ajioUrl = draft.platform === 'AJIO' ? draft.affiliateUrl.trim() : ''

    try {
      const productId = await saveProduct({
        name: draft.title.trim(),
        slug: slugify(draft.title),
        shortDescription: draft.shortDescription.trim(),
        description: draft.description.trim(),
        categoryName: draft.category.trim() || 'T-Shirts',
        subcategory: draft.subcategory.trim(),
        brandName: draft.brand.trim() || 'StyleLoop Curated',
        audience: draft.audience,
        price: Math.round(priceNum),
        originalPrice: mrpNum && mrpNum > priceNum ? Math.round(mrpNum) : null,
        discountVerified: Boolean(draft.discountVerified && mrpNum && mrpNum > priceNum),
        rating: 0,
        reviewCount: 0,
        sizes: parseCsv(draft.sizesText),
        colours: parseCsv(draft.coloursText),
        tags: parseCsv(draft.tagsText),
        fabric: specsRecord.Material || specsRecord.Fabric || '',
        fit: specsRecord.Fit || '',
        occasion: specsRecord.Occasion || '',
        images: draft.images,
        amazonUrl: amazonUrl || (draft.platform === 'Other' ? draft.affiliateUrl.trim() : ''),
        flipkartUrl,
        myntraUrl,
        ajioUrl,
        stockStatus: draft.stockStatus,
        featured: draft.featured,
        isTrending: draft.isTrending,
        isNewArrival: draft.isNewArrival,
        popularityScore: draft.featured ? 80 : 60,
        published: publish,
        sourceUrl: draft.productUrl.trim(),
        sourcePlatform: draft.platform,
        specifications: specsRecord,
      })

      await logAdminActivity(admin, {
        action: publish ? 'product_published' : 'product_draft_saved',
        entityType: 'product',
        entityId: productId,
        entityLabel: draft.title.trim(),
        details: {
          platform: draft.platform,
          price: Math.round(priceNum),
          published: publish,
          affiliateUrl: draft.affiliateUrl.trim(),
          category: draft.category,
        },
      })

      onToast(
        publish
          ? `“${draft.title.trim()}” is now LIVE on StyleLoop (no redeploy needed)!`
          : `Saved “${draft.title.trim()}” as Draft.`,
        'success',
      )

      setDraft(null)
      setMetaInfo(null)
      setDuplicates([])
      setProductUrl('')
      setAffiliateUrl('')
      setOptionalImageUrl('')
      setConfirmDuplicatePublish(false)
      await onPublished()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save product.')
      onToast(err instanceof Error ? err.message : 'Save failed', 'error')
    } finally {
      setSaving(null)
    }
  }

  const previewProduct: Product | null = draft
    ? {
        id: 'preview',
        slug: slugify(draft.title || 'preview-item'),
        name: draft.title || 'Your Product Title',
        description: draft.description,
        shortDescription: draft.shortDescription,
        category: draft.category || 'Category',
        subcategory: draft.subcategory,
        brand: draft.brand || 'Brand Name',
        audience: draft.audience,
        price: Number(draft.price) || 0,
        originalPrice: draft.originalPrice ? Number(draft.originalPrice) : null,
        discountVerified: draft.discountVerified,
        rating: 0,
        reviewCount: 0,
        images: draft.images.length
          ? draft.images
          : ['https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=800&q=80'],
        sizes: parseCsv(draft.sizesText),
        colours: parseCsv(draft.coloursText),
        tags: parseCsv(draft.tagsText),
        inStock: draft.stockStatus !== 'out_of_stock',
        stockStatus: draft.stockStatus,
        featured: draft.featured,
        isTrending: draft.isTrending,
        isNewArrival: draft.isNewArrival,
        popularityScore: 60,
        published: false,
        amazonUrl: draft.platform === 'Amazon' ? draft.affiliateUrl : null,
        flipkartUrl: draft.platform === 'Flipkart' ? draft.affiliateUrl : null,
        myntraUrl: draft.platform === 'Myntra' ? draft.affiliateUrl : null,
        ajioUrl: draft.platform === 'AJIO' ? draft.affiliateUrl : null,
        createdAt: new Date().toISOString(),
      }
    : null

  const verifiedPreviewPct = previewProduct
    ? getVerifiedDiscountPercent(
        previewProduct.price,
        previewProduct.originalPrice,
        previewProduct.discountVerified,
      )
    : null

  return (
    <div className="space-y-8">
      <div className="border-b border-line pb-4">
        <p className="inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.22em] text-champagne-deep">
          <Sparkles size={13} /> Automated Affiliate Pipeline
        </p>
        <h2 className="mt-1 font-display text-4xl text-ink">AI Product Importer</h2>
        <p className="mt-1 text-xs text-taupe">
          Paste an Amazon or Flipkart link plus your affiliate tracking URL. We extract permitted
          public metadata (never bypassing bot protections or inventing prices), generate Gen-Z
          copy, check duplicates, and publish straight to your live store — zero redeployment needed.
        </p>
      </div>

      {/* Step 1: URL Input Form */}
      <form onSubmit={handleImport} className="space-y-4 border border-line bg-cream p-6">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <label className="block text-[10px] uppercase tracking-[0.16em] text-taupe">
            Original Product URL (Amazon / Flipkart) *
            <input
              type="url"
              required
              value={productUrl}
              onChange={(e) => setProductUrl(e.target.value)}
              placeholder="https://www.amazon.in/dp/..."
              className="mt-1.5 h-11 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.16em] text-taupe">
            Affiliate URL (Your Tracking Link) *
            <input
              type="url"
              required
              value={affiliateUrl}
              onChange={(e) => setAffiliateUrl(e.target.value)}
              placeholder="https://amzn.to/... or https://fkrt.it/..."
              className="mt-1.5 h-11 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.16em] text-taupe">
            Optional Product Image URL
            <input
              type="url"
              value={optionalImageUrl}
              onChange={(e) => setOptionalImageUrl(e.target.value)}
              placeholder="https://... (optional backup image)"
              className="mt-1.5 h-11 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
            />
          </label>
          <label className="block text-[10px] uppercase tracking-[0.16em] text-taupe">
            AI Description Tone
            <select
              value={tone}
              onChange={(e) => setTone(e.target.value as 'gen-z' | 'editorial' | 'minimal')}
              className="mt-1.5 h-11 w-full border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
            >
              <option value="gen-z">Gen-Z Fashion (Conversational &amp; Punchy)</option>
              <option value="editorial">Editorial Luxury (Clean &amp; Refined)</option>
              <option value="minimal">Minimalist (Crisp &amp; Concise)</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={importing}
            className="inline-flex h-12 items-center gap-2 bg-ink px-7 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
          >
            {importing ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
            {importing ? 'Extracting & Generating…' : 'Import Product with AI'}
          </button>

          <button
            type="button"
            onClick={() => {
              setDraft(emptyDraft(productUrl.trim(), affiliateUrl.trim()))
              setMetaInfo({
                sourceMethod: 'manual_fallback',
                aiSource: 'template',
                missingFields: ['title', 'price', 'images'],
                warnings: ['Manual entry mode — type the real details and use Generate AI Copy anytime.'],
              })
              setDuplicates([])
              setError('')
            }}
            className="inline-flex h-12 items-center border border-line bg-ivory px-5 text-[11px] uppercase tracking-[0.14em] text-ink hover:border-ink cursor-pointer"
          >
            Skip to Manual Entry
          </button>
        </div>
      </form>

      {error && (
        <div role="alert" className="border border-[#9b2d2d] bg-[#f8ecec] p-4 text-xs text-[#7c2727]">
          {error}
        </div>
      )}

      {/* Step 2: Extraction Notices & Duplicate Alerts */}
      {metaInfo && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.14em]">
            <span className="border border-line bg-ivory px-2.5 py-1 text-ink">
              Source: {metaInfo.sourceMethod.replace('_', ' ')}
            </span>
            <span className="border border-champagne bg-champagne/25 px-2.5 py-1 text-ink">
              Copy Engine: {metaInfo.aiSource}
            </span>
            {metaInfo.missingFields.length > 0 && (
              <span className="border border-[#b9893d] bg-[#f7efe0] px-2.5 py-1 text-[#6d4f16]">
                Needs manual input: {metaInfo.missingFields.join(', ')}
              </span>
            )}
          </div>

          {metaInfo.warnings.map((w, i) => (
            <div key={i} className="flex items-start gap-2.5 border border-champagne bg-[#f6f1e6] p-3 text-xs text-espresso">
              <AlertTriangle size={15} className="mt-0.5 shrink-0 text-champagne-deep" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}

      {duplicates.length > 0 && (
        <div role="alert" className="border border-[#9b2d2d]/40 bg-[#f8ecec] p-4 text-xs text-[#7c2727]">
          <p className="font-medium flex items-center gap-2">
            <AlertTriangle size={15} /> Duplicate Product Warning ({duplicates.length})
          </p>
          <ul className="mt-2 space-y-1">
            {duplicates.map((d) => (
              <li key={d.id}>
                • <strong>{d.name}</strong> — {d.reason} ({d.published ? 'Published' : 'Draft'})
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Step 3: Complete Editable Product Preview & Publishing */}
      {draft && previewProduct && (
        <section className="grid grid-cols-1 gap-8 border border-ink/20 bg-ivory p-6 xl:grid-cols-[1fr_300px]">
          {/* Editable Fields */}
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
              <h3 className="font-display text-3xl text-ink">Preview &amp; Edit Before Publishing</h3>
              <button
                type="button"
                onClick={handleRegenerateCopy}
                disabled={regenerating}
                className="inline-flex h-9 items-center gap-1.5 border border-ink bg-cream px-3.5 text-[10px] uppercase tracking-[0.14em] text-ink hover:bg-sand disabled:opacity-60 cursor-pointer"
              >
                <RefreshCw size={13} className={regenerating ? 'animate-spin' : ''} />
                {regenerating ? 'Generating…' : 'Generate AI Copy'}
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
                Product Title (SEO-Friendly) *
                <input
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="Enter product title"
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
                Short Description
                <input
                  value={draft.shortDescription}
                  onChange={(e) => setDraft({ ...draft, shortDescription: e.target.value })}
                  placeholder="One-line highlight for cards & previews"
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
                Full Description
                <textarea
                  rows={4}
                  value={draft.description}
                  onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                  className="mt-1 w-full border border-line bg-cream p-3 text-xs text-ink focus:border-ink focus:outline-none"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Selling Price (₹) *
                <input
                  type="number"
                  min={1}
                  value={draft.price}
                  onChange={(e) => setDraft({ ...draft, price: e.target.value })}
                  placeholder="Enter verified selling price"
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Original MRP (₹)
                <input
                  type="number"
                  min={0}
                  value={draft.originalPrice}
                  onChange={(e) => setDraft({ ...draft, originalPrice: e.target.value })}
                  placeholder="Optional"
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
                />
              </label>

              <label className="flex items-start gap-2 border border-line bg-cream p-3 text-xs sm:col-span-2">
                <input
                  type="checkbox"
                  checked={draft.discountVerified}
                  onChange={(e) => setDraft({ ...draft, discountVerified: e.target.checked })}
                  className="mt-0.5 accent-[#171715]"
                />
                <span>
                  <strong>Discount verified against live retailer listing</strong>
                  {verifiedPreviewPct !== null && (
                    <span className="ml-2 text-[#235036]">({verifiedPreviewPct}% off will display)</span>
                  )}
                </span>
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Brand
                <input
                  list="imp-brands"
                  value={draft.brand}
                  onChange={(e) => setDraft({ ...draft, brand: e.target.value })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                />
                <datalist id="imp-brands">
                  {brands.map((b) => <option key={b.id} value={b.name} />)}
                </datalist>
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Platform
                <select
                  value={draft.platform}
                  onChange={(e) => setDraft({ ...draft, platform: e.target.value as DraftState['platform'] })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                >
                  <option value="Amazon">Amazon</option>
                  <option value="Flipkart">Flipkart</option>
                  <option value="Myntra">Myntra</option>
                  <option value="AJIO">AJIO</option>
                  <option value="Other">Other</option>
                </select>
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Category
                <input
                  list="imp-cats"
                  value={draft.category}
                  onChange={(e) => setDraft({ ...draft, category: e.target.value })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                />
                <datalist id="imp-cats">
                  {categories.map((c) => <option key={c.id} value={c.name} />)}
                </datalist>
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Subcategory
                <input
                  value={draft.subcategory}
                  onChange={(e) => setDraft({ ...draft, subcategory: e.target.value })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Audience / Gender
                <select
                  value={draft.audience}
                  onChange={(e) => setDraft({ ...draft, audience: e.target.value as Audience })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                >
                  <option value="Women">Women</option>
                  <option value="Men">Men</option>
                  <option value="Unisex">Unisex</option>
                </select>
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Availability
                <select
                  value={draft.stockStatus}
                  onChange={(e) => setDraft({ ...draft, stockStatus: e.target.value as DraftState['stockStatus'] })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                >
                  <option value="in_stock">In Stock</option>
                  <option value="low_stock">Low Stock</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Sizes (comma-separated)
                <input
                  value={draft.sizesText}
                  onChange={(e) => setDraft({ ...draft, sizesText: e.target.value })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
                Colours (comma-separated)
                <input
                  value={draft.coloursText}
                  onChange={(e) => setDraft({ ...draft, coloursText: e.target.value })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
                Tags (comma-separated)
                <input
                  value={draft.tagsText}
                  onChange={(e) => setDraft({ ...draft, tagsText: e.target.value })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                />
              </label>

              <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
                Affiliate URL *
                <input
                  type="url"
                  value={draft.affiliateUrl}
                  onChange={(e) => setDraft({ ...draft, affiliateUrl: e.target.value })}
                  className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink"
                />
              </label>
            </div>

            {/* Images Manager */}
            <div className="space-y-3 border border-line bg-cream p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-1.5 text-[10px] font-medium uppercase tracking-[0.16em] text-ink">
                  <ImagePlus size={14} /> Product Images ({draft.images.length})
                </p>
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-ink bg-ivory px-3 py-1.5 text-[10px] uppercase tracking-[0.12em]">
                  <Upload size={12} /> {uploading ? 'Uploading…' : 'Upload File'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    multiple
                    onChange={handleImageUpload}
                    className="visually-hidden"
                  />
                </label>
              </div>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="Add image URL (https://…)"
                  className="h-9 flex-1 border border-line bg-ivory px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!isValidHttpsUrl(newImageUrl.trim())) return
                    setDraft({ ...draft, images: [...draft.images, newImageUrl.trim()] })
                    setNewImageUrl('')
                  }}
                  className="inline-flex h-9 items-center gap-1 border border-ink bg-ivory px-3 text-[10px] uppercase tracking-[0.12em] cursor-pointer"
                >
                  <Plus size={12} /> Add
                </button>
              </div>
              {draft.images.length > 0 && (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {draft.images.map((url, idx) => (
                    <div key={`${url}-${idx}`} className="relative aspect-[3/4] overflow-hidden border border-line bg-sand">
                      <img src={url} alt="" className="h-full w-full object-cover" />
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, images: draft.images.filter((_, i) => i !== idx) })
                        }
                        aria-label={`Remove image ${idx + 1}`}
                        className="absolute right-1 top-1 grid h-6 w-6 place-items-center bg-ivory text-[#8c2d2d] shadow cursor-pointer"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Specifications Editor */}
            <div className="space-y-2 border border-line bg-cream p-4">
              <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-ink">
                Specifications
              </p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={newSpecKey}
                  onChange={(e) => setNewSpecKey(e.target.value)}
                  placeholder="Key (e.g., Fabric)"
                  className="h-9 flex-1 min-w-[120px] border border-line bg-ivory px-3 text-xs"
                />
                <input
                  value={newSpecVal}
                  onChange={(e) => setNewSpecVal(e.target.value)}
                  placeholder="Value (e.g., Cotton)"
                  className="h-9 flex-1 min-w-[120px] border border-line bg-ivory px-3 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (!newSpecKey.trim() || !newSpecVal.trim()) return
                    setDraft({
                      ...draft,
                      specs: [...draft.specs, { key: newSpecKey.trim(), value: newSpecVal.trim() }],
                    })
                    setNewSpecKey('')
                    setNewSpecVal('')
                  }}
                  className="h-9 border border-ink bg-ivory px-3 text-[10px] uppercase tracking-[0.12em] cursor-pointer"
                >
                  Add Spec
                </button>
              </div>
              {draft.specs.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {draft.specs.map((s, idx) => (
                    <span
                      key={`${s.key}-${idx}`}
                      className="inline-flex items-center gap-1.5 border border-line bg-ivory px-2.5 py-1 text-[11px]"
                    >
                      <strong>{s.key}:</strong> {s.value}
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({ ...draft, specs: draft.specs.filter((_, i) => i !== idx) })
                        }
                        className="text-taupe hover:text-[#8c2d2d] cursor-pointer"
                        aria-label={`Remove spec ${s.key}`}
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap gap-5 text-xs">
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft({ ...draft, featured: e.target.checked })}
                  className="accent-[#171715]"
                />
                Featured
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.isTrending}
                  onChange={(e) => setDraft({ ...draft, isTrending: e.target.checked })}
                  className="accent-[#171715]"
                />
                Trending
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={draft.isNewArrival}
                  onChange={(e) => setDraft({ ...draft, isNewArrival: e.target.checked })}
                  className="accent-[#171715]"
                />
                New Arrival
              </label>
            </div>

            {/* Required 3 Action Buttons */}
            <div className="flex flex-wrap gap-3 border-t border-line pt-5">
              <button
                type="button"
                disabled={saving !== null}
                onClick={() => handleSave(false)}
                className="inline-flex h-12 items-center gap-2 border border-ink bg-ivory px-6 text-[11px] font-medium uppercase tracking-[0.15em] text-ink hover:bg-sand disabled:opacity-60 cursor-pointer"
              >
                {saving === 'draft' ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                Save as Draft
              </button>

              <button
                type="button"
                disabled={saving !== null}
                onClick={() => handleSave(true)}
                className="inline-flex h-12 items-center gap-2 bg-ink px-7 text-[11px] font-medium uppercase tracking-[0.15em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
              >
                {saving === 'publish' ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={14} />
                )}
                {confirmDuplicatePublish ? 'Publish Product Anyway' : 'Publish Product'}
              </button>

              <button
                type="button"
                disabled={saving !== null}
                onClick={() => {
                  setDraft(null)
                  setMetaInfo(null)
                  setDuplicates([])
                  setError('')
                  setConfirmDuplicatePublish(false)
                }}
                className="inline-flex h-12 items-center gap-2 border border-line px-6 text-[11px] uppercase tracking-[0.15em] text-taupe hover:border-ink hover:text-ink cursor-pointer"
              >
                <X size={14} /> Cancel
              </button>
            </div>
          </div>

          {/* Live Storefront ProductCard Preview */}
          <aside className="space-y-4">
            <div className="sticky top-6">
              <p className="mb-3 text-[10px] uppercase tracking-[0.2em] text-taupe">
                Live Storefront Card Preview
              </p>
              <div className="border border-line bg-cream p-4">
                <ProductCard product={previewProduct} previewOnly />
              </div>
              <div className="mt-3 border border-line bg-cream p-3 text-[11px] text-taupe space-y-1">
                <p><strong className="text-ink">Category:</strong> {draft.category} {draft.subcategory ? `/ ${draft.subcategory}` : ''}</p>
                <p className="break-all">
                  <strong className="text-ink">Affiliate:</strong>{' '}
                  <a href={draft.affiliateUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                    {draft.platform} link <ExternalLink size={10} />
                  </a>
                </p>
              </div>
            </div>
          </aside>
        </section>
      )}
    </div>
  )
}
