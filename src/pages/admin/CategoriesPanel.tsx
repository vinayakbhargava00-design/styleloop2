import { useState } from 'react'
import { Edit3, Plus, Trash2, Upload } from 'lucide-react'
import {
  type AdminProfile,
  deleteCategory,
  logAdminActivity,
  saveCategory,
} from '../../lib/catalog'
import { slugify } from '../../lib/format'
import { uploadMediaFile } from '../../lib/supabase'
import type { Category, Product } from '../../types'

interface CategoriesPanelProps {
  admin: AdminProfile
  categories: Category[]
  products: Product[]
  onRefresh: () => Promise<void>
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void
}

const PARENT_GROUPS = ['Women', 'Western', 'Traditional', 'Footwear', 'Accessories', 'General']

export function CategoriesPanel({
  admin,
  categories,
  products,
  onRefresh,
  onToast,
}: CategoriesPanelProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [parentGroup, setParentGroup] = useState('Women')
  const [description, setDescription] = useState('')
  const [bannerUrl, setBannerUrl] = useState('')
  const [sortOrder, setSortOrder] = useState(0)
  const [isActive, setIsActive] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [showForm, setShowForm] = useState(false)

  const reset = () => {
    setEditingId(null)
    setName('')
    setSlug('')
    setParentGroup('Women')
    setDescription('')
    setBannerUrl('')
    setSortOrder(categories.length + 1)
    setIsActive(true)
  }

  const startEdit = (cat: Category) => {
    setEditingId(cat.id)
    setName(cat.name)
    setSlug(cat.slug)
    setParentGroup(cat.parentGroup || 'General')
    setDescription(cat.description || '')
    setBannerUrl(cat.bannerUrl || '')
    setSortOrder(cat.sortOrder || 0)
    setIsActive(cat.isActive)
    setShowForm(true)
  }

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploading(true)
    try {
      const url = await uploadMediaFile(file, 'categories')
      setBannerUrl(url)
      onToast('Category banner uploaded', 'success')
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Upload failed', 'error')
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    setSaving(true)
    try {
      const savedId = await saveCategory({
        id: editingId || undefined,
        name: name.trim(),
        slug: slug.trim() || slugify(name),
        parentGroup,
        description,
        bannerUrl: bannerUrl.trim() || null,
        sortOrder,
        isActive,
      })
      await logAdminActivity(admin, {
        action: 'category_updated',
        entityType: 'category',
        entityId: savedId,
        entityLabel: name.trim(),
        details: { parentGroup, isActive, mode: editingId ? 'edit' : 'create' },
      })
      onToast(editingId ? 'Category updated' : 'Category created', 'success')
      reset()
      setShowForm(false)
      await onRefresh()
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Failed to save category', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (cat: Category) => {
    try {
      await deleteCategory(cat.id)
      await logAdminActivity(admin, {
        action: 'category_updated',
        entityType: 'category',
        entityId: cat.id,
        entityLabel: cat.name,
        details: { mode: 'delete' },
      })
      onToast(`Deleted category “${cat.name}”`, 'success')
      await onRefresh()
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Delete failed', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <div>
          <h2 className="font-display text-3xl text-ink">Categories</h2>
          <p className="text-xs text-taupe">
            Manage storefront categories, display order, parent groups, and banners.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (showForm) {
              setShowForm(false)
              reset()
            } else {
              reset()
              setShowForm(true)
            }
          }}
          className="inline-flex h-10 items-center gap-2 bg-ink px-4 text-[11px] uppercase tracking-[0.14em] text-ivory cursor-pointer"
        >
          <Plus size={14} /> {showForm ? 'Close Form' : 'New Category'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="space-y-4 border border-line bg-cream p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Category Name *
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Indo-Western"
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Slug (auto if blank)
              <input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder={slugify(name || 'indo-western')}
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Parent Group
              <select
                value={parentGroup}
                onChange={(e) => setParentGroup(e.target.value)}
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              >
                {PARENT_GROUPS.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe">
              Sort Order
              <input
                type="number"
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value) || 0)}
                className="mt-1 h-10 w-full border border-line bg-ivory px-3 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
              Description
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="mt-1 w-full border border-line bg-ivory p-2.5 text-xs text-ink"
              />
            </label>
            <label className="block text-[10px] uppercase tracking-[0.14em] text-taupe sm:col-span-2">
              Banner Image URL
              <div className="mt-1 flex gap-2">
                <input
                  type="url"
                  value={bannerUrl}
                  onChange={(e) => setBannerUrl(e.target.value)}
                  placeholder="https://…"
                  className="h-10 flex-1 border border-line bg-ivory px-3 text-xs"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 border border-ink bg-ivory px-3 text-[10px] uppercase tracking-[0.12em]">
                  <Upload size={12} /> {uploading ? 'Uploading…' : 'Upload'}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleBannerUpload}
                    className="visually-hidden"
                  />
                </label>
              </div>
            </label>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 text-xs">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="accent-[#171715]"
            />
            Active (visible on storefront)
          </label>
          <div>
            <button
              type="submit"
              disabled={saving}
              className="h-10 bg-ink px-6 text-[11px] uppercase tracking-[0.14em] text-ivory cursor-pointer disabled:opacity-60"
            >
              {saving ? 'Saving…' : editingId ? 'Save Changes' : 'Create Category'}
            </button>
          </div>
        </form>
      )}

      <div tabIndex={0} role="region" aria-label="Categories list" className="sl-table-region border border-line bg-ivory">
        <table className="sl-table sl-table-stack text-xs">
          <thead>
            <tr className="border-b border-line bg-cream text-[10px] uppercase tracking-[0.14em] text-taupe">
              <th className="px-4 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Group</th>
              <th className="px-4 py-3 text-left">Products</th>
              <th className="px-4 py-3 text-left">Order</th>
              <th className="px-4 py-3 text-left">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line/70">
            {categories.map((cat) => {
              const prodCount = products.filter((p) => p.category === cat.name).length
              return (
                <tr key={cat.id}>
                  <th className="px-4 py-3 text-ink">
                    {cat.name}
                    <p className="text-[10px] font-normal text-taupe">/{cat.slug}</p>
                  </th>
                  <td className="px-4 py-3 text-taupe" data-label="Group">{cat.parentGroup}</td>
                  <td className="px-4 py-3 text-ink" data-label="Products">{prodCount}</td>
                  <td className="px-4 py-3 text-taupe" data-label="Order">{cat.sortOrder}</td>
                  <td className="px-4 py-3" data-label="Status">
                    <span className={`px-2 py-0.5 text-[9px] uppercase tracking-[0.14em] ${cat.isActive ? 'bg-[#e8f0eb] text-[#235036]' : 'bg-sand text-taupe'}`}>
                      {cat.isActive ? 'Active' : 'Hidden'}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right" data-label="Actions">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEdit(cat)}
                        className="border border-line bg-cream p-2 text-ink hover:border-ink cursor-pointer"
                        aria-label={`Edit ${cat.name}`}
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(cat)}
                        className="border border-line bg-cream p-2 text-[#8c2d2d] hover:border-[#8c2d2d] cursor-pointer"
                        aria-label={`Delete ${cat.name}`}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
