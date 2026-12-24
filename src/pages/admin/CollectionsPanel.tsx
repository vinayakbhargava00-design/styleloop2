import { useState } from 'react'
import { Edit3, Plus, Trash2, Upload } from 'lucide-react'
import { deleteCollection, saveCollection, type CollectionInput } from '../../lib/catalog'
import { formatShortDate, getCollectionStatus, slugify } from '../../lib/format'
import { uploadMediaFile } from '../../lib/supabase'
import type { Collection, Product } from '../../types'

interface CollectionsPanelProps {
  collections: Collection[]
  products: Product[]
  onRefresh: () => Promise<void>
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void
}

const emptyCol = (): CollectionInput => ({
  title: '',
  slug: '',
  subtitle: 'FESTIVE EDIT',
  description: '',
  bannerUrl: '',
  collectionType: 'festive',
  verifiedDiscount: null,
  discountVerified: false,
  startsAt: '',
  endsAt: '',
  isActive: true,
  featuredOnHome: false,
  sortOrder: 0,
  productIds: [],
})

export function CollectionsPanel({
  collections,
  products,
  onRefresh,
  onToast,
}: CollectionsPanelProps) {
  const [form, setForm] = useState<CollectionInput>(emptyCol)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)

  const startEdit = (col: Collection) => {
    setEditingId(col.id)
    setForm({
      id: col.id,
      title: col.title,
      slug: col.slug,
      subtitle: col.subtitle,
      description: col.description,
      bannerUrl: col.bannerUrl,
      collectionType: col.collectionType,
      verifiedDiscount: col.verifiedDiscount ?? null,
      discountVerified: col.discountVerified,
      startsAt: col.startsAt ? col.startsAt.slice(0, 10) : '',
      endsAt: col.endsAt ? col.endsAt.slice(0, 10) : '',
      isActive: col.isActive,
      featuredOnHome: col.featuredOnHome,
      sortOrder: col.sortOrder,
      productIds: col.productIds,
    })
    setShowForm(true)
  }

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadMediaFile(file, 'banners')
      setForm((prev) => ({ ...prev, bannerUrl: url }))
      onToast('Banner uploaded to Storage', 'success')
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Upload failed', 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.title.trim()) return
    setSaving(true)
    try {
      await saveCollection({
        ...form,
        slug: form.slug?.trim() || slugify(form.title),
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(`${form.endsAt}T23:59:59Z`).toISOString() : null,
      })
      onToast(editingId ? 'Collection updated' : 'Collection created', 'success')
      setShowForm(false)
      setEditingId(null)
      setForm(emptyCol())
      await onRefresh()
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Save failed', 'error')
    } finally {
      setSaving(false)
    }
  }

  const toggleProduct = (pid: string) => {
    setForm((prev) => ({
      ...prev,
      productIds: prev.productIds.includes(pid)
        ? prev.productIds.filter((id) => id !== pid)
        : [...prev.productIds, pid],
    }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="font-display text-3xl text-ink">Collections &amp; Festive Offers</h2>
          <p className="text-xs text-taupe">
            Expired campaigns automatically disappear from public festive banners &amp; listings.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingId(null)
            setForm(emptyCol())
            setShowForm((v) => !v)
          }}
          className="inline-flex h-10 items-center gap-2 bg-ink px-4 text-[11px] uppercase tracking-[0.14em] text-ivory hover:bg-espresso cursor-pointer"
        >
          <Plus size={14} /> {showForm ? 'Close Form' : 'New Campaign'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4 border border-line bg-cream p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Offer / Collection Title *
              <input
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Diwali Luxe Edit"
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Subtitle / Kicker
              <input
                value={form.subtitle}
                onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                placeholder="e.g., FESTIVE OFFER"
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
              Description
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="mt-1 w-full border border-line bg-ivory p-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
              Banner Image URL
              <div className="mt-1 flex gap-2">
                <input
                  type="url"
                  value={form.bannerUrl}
                  onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                  placeholder="https://…"
                  className="h-10 flex-1 border border-line bg-ivory px-3 text-xs text-ink"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-ink bg-ivory px-3 text-[10px] uppercase tracking-[0.12em]">
                  <Upload size={13} /> {uploading ? 'Uploading…' : 'Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleBannerUpload}
                    className="visually-hidden"
                  />
                </label>
              </div>
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Type
              <select
                value={form.collectionType}
                onChange={(e) =>
                  setForm({ ...form, collectionType: e.target.value as CollectionInput['collectionType'] })
                }
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              >
                <option value="festive">Festive Offer</option>
                <option value="traditional">Traditional Edit</option>
                <option value="editorial">Editorial</option>
                <option value="offer">Promotional Offer</option>
              </select>
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Verified Discount (%)
              <input
                type="number"
                min={1}
                max={90}
                value={form.verifiedDiscount ?? ''}
                onChange={(e) =>
                  setForm({
                    ...form,
                    verifiedDiscount: e.target.value === '' ? null : Number(e.target.value),
                  })
                }
                placeholder="Optional (only if verified)"
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Start Date
              <input
                type="date"
                value={form.startsAt || ''}
                onChange={(e) => setForm({ ...form, startsAt: e.target.value })}
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              End Date
              <input
                type="date"
                value={form.endsAt || ''}
                onChange={(e) => setForm({ ...form, endsAt: e.target.value })}
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-5 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="accent-[#171715]"
              />
              Active
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.discountVerified}
                onChange={(e) => setForm({ ...form, discountVerified: e.target.checked })}
                className="accent-[#171715]"
              />
              Discount verified with retailer
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={form.featuredOnHome}
                onChange={(e) => setForm({ ...form, featuredOnHome: e.target.checked })}
                className="accent-[#171715]"
              />
              Feature banner on Homepage
            </label>
          </div>

          {/* Assign Products */}
          <div>
            <p className="mb-2 text-[10px] uppercase tracking-[0.14em] text-taupe">
              Assign Related Products ({form.productIds.length} selected)
            </p>
            <div className="grid max-h-48 grid-cols-1 gap-1.5 overflow-y-auto border border-line bg-ivory p-3 sm:grid-cols-2">
              {products.map((p) => (
                <label key={p.id} className="inline-flex cursor-pointer items-center gap-2 text-xs">
                  <input
                    type="checkbox"
                    checked={form.productIds.includes(p.id)}
                    onChange={() => toggleProduct(p.id)}
                    className="accent-[#171715]"
                  />
                  <span className="truncate">{p.name}</span>
                </label>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="h-11 bg-ink px-7 text-[11px] uppercase tracking-[0.15em] text-ivory hover:bg-espresso disabled:opacity-60 cursor-pointer"
          >
            {saving ? 'Saving…' : editingId ? 'Update Campaign' : 'Create Campaign'}
          </button>
        </form>
      )}

      {/* Existing Collections Table */}
      <div className="grid grid-cols-1 gap-4">
        {collections.map((col) => {
          const status = getCollectionStatus(col)
          const badgeStyle =
            status === 'active'
              ? 'bg-[#e8f0eb] text-[#235036]'
              : status === 'scheduled'
                ? 'bg-[#f6ecd8] text-[#6d4f16]'
                : status === 'expired'
                  ? 'bg-[#f6e4e4] text-[#7c2727]'
                  : 'bg-sand text-taupe'

          return (
            <div
              key={col.id}
              className="flex flex-col gap-4 border border-line bg-cream p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-center gap-4">
                {col.bannerUrl && (
                  <img
                    src={col.bannerUrl}
                    alt={col.title}
                    className="h-16 w-24 shrink-0 object-cover bg-sand"
                  />
                )}
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-2xl text-ink">{col.title}</h3>
                    <span className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] ${badgeStyle}`}>
                      {status}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-taupe">
                    {formatShortDate(col.startsAt)} – {formatShortDate(col.endsAt)} ·{' '}
                    {col.productIds.length} products
                    {col.discountVerified && col.verifiedDiscount
                      ? ` · ${col.verifiedDiscount}% verified off`
                      : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startEdit(col)}
                  className="inline-flex h-9 items-center gap-1.5 border border-line bg-ivory px-3 text-[11px] text-ink hover:border-ink cursor-pointer"
                >
                  <Edit3 size={13} /> Edit
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await deleteCollection(col.id)
                      onToast('Collection deleted', 'success')
                      await onRefresh()
                    } catch (err) {
                      onToast(err instanceof Error ? err.message : 'Delete failed', 'error')
                    }
                  }}
                  className="inline-flex h-9 items-center gap-1.5 border border-line bg-ivory px-3 text-[11px] text-[#8c2d2d] hover:border-[#8c2d2d] cursor-pointer"
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
