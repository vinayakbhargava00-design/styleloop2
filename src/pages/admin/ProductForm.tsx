import { useEffect, useState } from 'react'
import { ImagePlus, Plus, Trash2, Upload } from 'lucide-react'
import { saveProduct, type ProductInput } from '../../lib/catalog'
import { uploadMediaFile } from '../../lib/supabase'
import { slugify } from '../../lib/format'
import type { Brand, Category, Product } from '../../types'

interface ProductFormProps {
  editingProduct: Product | null
  categories: Category[]
  brands: Brand[]
  onSaved: () => Promise<void>
  onCancel: () => void
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void
}

const emptyForm = (): ProductInput => ({
  name: '',
  slug: '',
  description: '',
  categoryName: 'Kurtis',
  subcategory: '',
  brandName: '',
  audience: 'Women',
  price: 0,
  originalPrice: null,
  discountVerified: false,
  rating: 0,
  reviewCount: 0,
  sizes: ['S', 'M', 'L', 'XL'],
  colours: ['Ivory'],
  tags: [],
  fabric: '',
  fit: '',
  occasion: '',
  images: [],
  amazonUrl: '',
  flipkartUrl: '',
  myntraUrl: '',
  ajioUrl: '',
  stockStatus: 'in_stock',
  featured: false,
  isTrending: false,
  isNewArrival: true,
  popularityScore: 50,
  published: true,
})

export function ProductForm({
  editingProduct,
  categories,
  brands,
  onSaved,
  onCancel,
  onToast,
}: ProductFormProps) {
  const [form, setForm] = useState<ProductInput>(emptyForm)
  const [sizesText, setSizesText] = useState('S, M, L, XL')
  const [coloursText, setColoursText] = useState('Ivory')
  const [tagsText, setTagsText] = useState('')
  const [newImageUrl, setNewImageUrl] = useState('')
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (editingProduct) {
      setForm({
        id: editingProduct.id,
        name: editingProduct.name,
        slug: editingProduct.slug,
        description: editingProduct.description,
        categoryName: editingProduct.category,
        subcategory: editingProduct.subcategory,
        brandName: editingProduct.brand,
        audience: editingProduct.audience,
        price: editingProduct.price,
        originalPrice: editingProduct.originalPrice ?? null,
        discountVerified: editingProduct.discountVerified,
        rating: editingProduct.rating,
        reviewCount: editingProduct.reviewCount,
        sizes: editingProduct.sizes,
        colours: editingProduct.colours,
        tags: editingProduct.tags,
        fabric: editingProduct.fabric || '',
        fit: editingProduct.fit || '',
        occasion: editingProduct.occasion || '',
        images: editingProduct.images,
        amazonUrl: editingProduct.amazonUrl || '',
        flipkartUrl: editingProduct.flipkartUrl || '',
        myntraUrl: editingProduct.myntraUrl || '',
        ajioUrl: editingProduct.ajioUrl || '',
        stockStatus: editingProduct.stockStatus,
        featured: editingProduct.featured,
        isTrending: editingProduct.isTrending,
        isNewArrival: editingProduct.isNewArrival,
        popularityScore: editingProduct.popularityScore,
        published: editingProduct.published,
      })
      setSizesText(editingProduct.sizes.join(', '))
      setColoursText(editingProduct.colours.join(', '))
      setTagsText(editingProduct.tags.join(', '))
    } else {
      setForm(emptyForm())
      setSizesText('S, M, L, XL')
      setColoursText('Ivory')
      setTagsText('')
    }
    setError('')
  }, [editingProduct])

  const parseCsvList = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    if (!files.length) return
    setUploading(true)
    setError('')
    try {
      const uploadedUrls: string[] = []
      for (const file of files) {
        const url = await uploadMediaFile(file, 'products')
        uploadedUrls.push(url)
      }
      setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }))
      onToast(`Uploaded ${uploadedUrls.length} image${uploadedUrls.length === 1 ? '' : 's'} to Supabase Storage`, 'success')
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Upload failed.'
      setError(msg)
      onToast(msg, 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const addImageUrl = () => {
    const trimmed = newImageUrl.trim()
    if (!trimmed) return
    if (!/^https?:\/\//i.test(trimmed)) {
      setError('Image URL must start with http:// or https://')
      return
    }
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }))
    setNewImageUrl('')
    setError('')
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    if (!form.name.trim()) {
      setError('Product name is required.')
      return
    }
    if (form.price < 0) {
      setError('Price must be 0 or greater.')
      return
    }
    if (form.amazonUrl && !/^https?:\/\//i.test(form.amazonUrl)) {
      setError('Amazon affiliate URL must start with https://')
      return
    }
    if (form.flipkartUrl && !/^https?:\/\//i.test(form.flipkartUrl)) {
      setError('Flipkart affiliate URL must start with https://')
      return
    }

    setSaving(true)
    try {
      await saveProduct({
        ...form,
        slug: form.slug?.trim() || slugify(form.name),
        sizes: parseCsvList(sizesText),
        colours: parseCsvList(coloursText),
        tags: parseCsvList(tagsText),
      })
      onToast(editingProduct ? 'Product updated in database' : 'Product published to database', 'success')
      await onSaved()
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Could not save product.'
      setError(msg)
      onToast(msg, 'error')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="font-display text-3xl text-ink">
            {editingProduct ? 'Edit Product' : 'Add New Product'}
          </h2>
          <p className="text-xs text-taupe">
            Changes save directly to Supabase PostgreSQL and immediately reflect on the storefront.
          </p>
        </div>
        {editingProduct && (
          <button
            type="button"
            onClick={onCancel}
            className="border border-line px-4 py-2 text-[11px] uppercase tracking-[0.14em] text-ink hover:border-ink cursor-pointer"
          >
            Cancel Edit
          </button>
        )}
      </div>

      {error && (
        <div role="alert" className="border border-[#9b2d2d] bg-[#f8ecec] p-3 text-xs text-[#7c2727]">
          {error}
        </div>
      )}

      {/* Core Details */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
          Product Name *
          <input
            required
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            placeholder="e.g., Ivory Banarasi Silk Saree"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          URL Slug (auto if blank)
          <input
            value={form.slug}
            onChange={(e) => setForm({ ...form, slug: e.target.value })}
            placeholder={slugify(form.name || 'ivory-banarasi-silk-saree')}
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Brand *
          <input
            required
            list="brand-suggestions"
            value={form.brandName}
            onChange={(e) => setForm({ ...form, brandName: e.target.value })}
            placeholder="Type or pick brand"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
          <datalist id="brand-suggestions">
            {brands.map((b) => (
              <option key={b.id} value={b.name} />
            ))}
          </datalist>
        </label>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
          Description
          <textarea
            rows={4}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Highlight silhouette, craft, fabric drape, and occasion details…"
            className="mt-1 w-full border border-line bg-cream p-3 text-sm text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      {/* Classification */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Category *
          <input
            required
            list="category-suggestions"
            value={form.categoryName}
            onChange={(e) => setForm({ ...form, categoryName: e.target.value })}
            placeholder="e.g., Kurtis, Sarees, Dresses"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
          <datalist id="category-suggestions">
            {categories.map((c) => (
              <option key={c.id} value={c.name} />
            ))}
          </datalist>
        </label>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Subcategory
          <input
            value={form.subcategory}
            onChange={(e) => setForm({ ...form, subcategory: e.target.value })}
            placeholder="e.g., Festive Straight"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>

        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Gender / Audience *
          <select
            value={form.audience}
            onChange={(e) => setForm({ ...form, audience: e.target.value as ProductInput['audience'] })}
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          >
            <option value="Women">Women</option>
            <option value="Men">Men</option>
            <option value="Unisex">Unisex</option>
          </select>
        </label>
      </div>

      {/* Pricing & Ratings */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Price (₹) *
          <input
            type="number"
            min={0}
            required
            value={form.price}
            onChange={(e) => setForm({ ...form, price: Number(e.target.value) || 0 })}
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Original MRP (₹)
          <input
            type="number"
            min={0}
            value={form.originalPrice ?? ''}
            onChange={(e) =>
              setForm({
                ...form,
                originalPrice: e.target.value === '' ? null : Number(e.target.value) || 0,
              })
            }
            placeholder="Optional"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Rating (0–5)
          <input
            type="number"
            min={0}
            max={5}
            step="0.1"
            value={form.rating}
            onChange={(e) => setForm({ ...form, rating: Number(e.target.value) || 0 })}
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Review Count
          <input
            type="number"
            min={0}
            value={form.reviewCount}
            onChange={(e) => setForm({ ...form, reviewCount: Number(e.target.value) || 0 })}
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      <label className="flex items-start gap-2.5 border border-line bg-cream p-3 text-xs">
        <input
          type="checkbox"
          checked={form.discountVerified}
          onChange={(e) => setForm({ ...form, discountVerified: e.target.checked })}
          className="mt-0.5 accent-[#171715]"
        />
        <span>
          <strong>Mark discount as verified</strong>
          <span className="block text-[11px] text-taupe">
            Only check after confirming the original MRP matches the live retailer listing.
          </span>
        </span>
      </label>

      {/* Variants & Tags */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Colours (comma-separated)
          <input
            value={coloursText}
            onChange={(e) => setColoursText(e.target.value)}
            placeholder="Ivory, Champagne, Black"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Sizes (comma-separated)
          <input
            value={sizesText}
            onChange={(e) => setSizesText(e.target.value)}
            placeholder="XS, S, M, L, XL"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Search Tags (comma-separated)
          <input
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="festive, diwali, silk, ethnic"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      {/* Extra Details */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Fabric
          <input
            value={form.fabric}
            onChange={(e) => setForm({ ...form, fabric: e.target.value })}
            placeholder="e.g., Banarasi Silk Blend"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Fit / Drape
          <input
            value={form.fit}
            onChange={(e) => setForm({ ...form, fit: e.target.value })}
            placeholder="e.g., Relaxed / Straight"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Occasion
          <input
            value={form.occasion}
            onChange={(e) => setForm({ ...form, occasion: e.target.value })}
            placeholder="e.g., Wedding & Diwali"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      {/* Images (URL + Supabase Storage Upload) */}
      <section className="space-y-3 border border-line bg-cream p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 text-xs font-medium uppercase tracking-[0.16em] text-ink">
            <ImagePlus size={15} /> Product Images ({form.images.length})
          </h3>
          <label className="inline-flex cursor-pointer items-center gap-1.5 border border-ink bg-ivory px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-ink hover:bg-sand">
            <Upload size={13} />
            {uploading ? 'Uploading…' : 'Upload Files'}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              multiple
              disabled={uploading}
              onChange={handleFileUpload}
              className="visually-hidden"
            />
          </label>
        </div>

        <div className="flex gap-2">
          <input
            type="url"
            value={newImageUrl}
            onChange={(e) => setNewImageUrl(e.target.value)}
            placeholder="Paste image URL (https://…)"
            className="h-10 flex-1 border border-line bg-ivory px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
          <button
            type="button"
            onClick={addImageUrl}
            className="inline-flex h-10 items-center gap-1.5 border border-ink bg-ivory px-4 text-[11px] uppercase tracking-[0.14em] text-ink hover:bg-sand cursor-pointer"
          >
            <Plus size={14} /> Add
          </button>
        </div>

        {form.images.length > 0 && (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
            {form.images.map((url, idx) => (
              <div key={`${url}-${idx}`} className="group relative aspect-[3/4] overflow-hidden border border-line bg-sand">
                <img src={url} alt="" className="h-full w-full object-cover" />
                <button
                  type="button"
                  aria-label={`Remove image ${idx + 1}`}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      images: prev.images.filter((_, i) => i !== idx),
                    }))
                  }
                  className="absolute right-1 top-1 grid h-7 w-7 place-items-center bg-ivory/95 text-[#8c2d2d] shadow cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Affiliate Links */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Amazon Affiliate URL
          <input
            type="url"
            value={form.amazonUrl}
            onChange={(e) => setForm({ ...form, amazonUrl: e.target.value })}
            placeholder="https://link.amazon/..."
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Flipkart Affiliate URL
          <input
            type="url"
            value={form.flipkartUrl}
            onChange={(e) => setForm({ ...form, flipkartUrl: e.target.value })}
            placeholder="https://www.flipkart.com/…"
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Myntra Affiliate URL
          <input
            type="url"
            value={form.myntraUrl || ''}
            onChange={(e) => setForm({ ...form, myntraUrl: e.target.value })}
            placeholder="https://myntr.it/..."
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          AJIO Affiliate URL
          <input
            type="url"
            value={form.ajioUrl || ''}
            onChange={(e) => setForm({ ...form, ajioUrl: e.target.value })}
            placeholder="https://ajiio.in/..."
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      {/* Status & Flags */}
      <div className="grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-2">
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Stock Status
          <select
            value={form.stockStatus}
            onChange={(e) =>
              setForm({ ...form, stockStatus: e.target.value as ProductInput['stockStatus'] })
            }
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          >
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </label>
        <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
          Popularity Score (0–100)
          <input
            type="number"
            min={0}
            max={1000}
            value={form.popularityScore}
            onChange={(e) => setForm({ ...form, popularityScore: Number(e.target.value) || 0 })}
            className="mt-1 h-10 w-full border border-line bg-cream px-3 text-xs text-ink focus:border-ink focus:outline-none"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-5 text-xs text-ink">
        {(
          [
            ['published', 'Published (Visible publicly)'],
            ['featured', 'Featured'],
            ['isTrending', 'Trending'],
            ['isNewArrival', 'New Arrival'],
          ] as const
        ).map(([key, label]) => (
          <label key={key} className="inline-flex cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={form[key]}
              onChange={(e) => setForm({ ...form, [key]: e.target.checked })}
              className="accent-[#171715]"
            />
            <span>{label}</span>
          </label>
        ))}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="submit"
          disabled={saving || uploading}
          className="h-12 bg-ink px-8 text-[11px] font-medium uppercase tracking-[0.16em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
        >
          {saving ? 'Saving…' : editingProduct ? 'Save Changes' : 'Create Product'}
        </button>
      </div>
    </form>
  )
}
