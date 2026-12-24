import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  BarChart3,
  CheckCircle2,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Package,
  PlusCircle,
  Search,
  Trash2,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import {
  type AdminProfile,
  bulkUpdateProductCategory,
  checkCurrentAdmin,
  deleteProduct,
  deleteReview,
  fetchAffiliateClicks,
  loadCatalog,
  moderateReview,
  toggleProductPublished,
} from '../../lib/catalog'
import { formatRupee, formatShortDate, getCollectionStatus } from '../../lib/format'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import type { AffiliateClick, Brand, Category, Collection, Product, Review } from '../../types'
import { AnalyticsPanel } from './AnalyticsPanel'
import { CollectionsPanel } from './CollectionsPanel'
import { ProductForm } from './ProductForm'
import { SecurityPanel } from './SecurityPanel'

type AdminTab = 'overview' | 'add' | 'manage' | 'collections' | 'analytics' | 'reviews' | 'security'

export function AdminPage() {
  const { refreshCatalog, showToast } = useStore()
  const navigate = useNavigate()
  const deleteDialogRef = useRef<HTMLDialogElement>(null)

  const [checkingAuth, setCheckingAuth] = useState(true)
  const [adminUser, setAdminUser] = useState<AdminProfile | null>(null)

  const [tab, setTab] = useState<AdminTab>('overview')
  const [adminProducts, setAdminProducts] = useState<Product[]>([])
  const [adminCategories, setAdminCategories] = useState<Category[]>([])
  const [adminBrands, setAdminBrands] = useState<Brand[]>([])
  const [adminCollections, setAdminCollections] = useState<Collection[]>([])
  const [adminReviews, setAdminReviews] = useState<Review[]>([])
  const [clicks, setClicks] = useState<AffiliateClick[]>([])
  const [analyticsDays, setAnalyticsDays] = useState(30)
  const [loadingClicks, setLoadingClicks] = useState(false)

  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Product | null>(null)
  const [manageQuery, setManageQuery] = useState('')
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [bulkCategory, setBulkCategory] = useState('')
  const [reviewFilter, setReviewFilter] = useState<'pending' | 'approved' | 'rejected'>('pending')

  const loadAdminData = useCallback(async () => {
    const snap = await loadCatalog({ includeUnpublished: true })
    setAdminProducts(snap.products)
    setAdminCategories(snap.categories)
    setAdminBrands(snap.brands)
    setAdminCollections(snap.collections)
    setAdminReviews(snap.reviews)
  }, [])

  const loadClicks = useCallback(async (days: number) => {
    setLoadingClicks(true)
    try {
      const data = await fetchAffiliateClicks(days)
      setClicks(data)
    } catch {
      setClicks([])
    } finally {
      setLoadingClicks(false)
    }
  }, [])

  useEffect(() => {
    let mounted = true
    ;(async () => {
      if (!isSupabaseConfigured || !supabase) {
        if (mounted) {
          setCheckingAuth(false)
          navigate('/admin/login', { replace: true, state: { from: '/admin' } })
        }
        return
      }
      const user = await checkCurrentAdmin()
      if (!mounted) return
      if (!user) {
        setCheckingAuth(false)
        navigate('/admin/login', {
          replace: true,
          state: { from: '/admin', notice: 'Please sign in with an authorized administrator account.' },
        })
        return
      }
      setAdminUser(user)
      setCheckingAuth(false)
    })()

    if (!supabase) return () => { mounted = false }
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || !session) {
        setAdminUser(null)
        navigate('/admin/login', {
          replace: true,
          state: { notice: 'Your session has ended. Please sign in again.' },
        })
      }
    })

    return () => {
      mounted = false
      sub.subscription.unsubscribe()
    }
  }, [navigate])

  useEffect(() => {
    if (!adminUser) return
    void loadAdminData()
    void loadClicks(analyticsDays)
  }, [adminUser, loadAdminData, loadClicks, analyticsDays])

  const syncAll = async () => {
    await Promise.all([loadAdminData(), refreshCatalog()])
  }

  const handleSignOut = async () => {
    if (supabase) await supabase.auth.signOut()
    setAdminUser(null)
    showToast('Signed out')
    navigate('/admin/login', { replace: true, state: { notice: 'You have been signed out securely.' } })
  }

  const filteredManageProducts = useMemo(() => {
    const q = manageQuery.trim().toLowerCase()
    if (!q) return adminProducts
    return adminProducts.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    )
  }, [adminProducts, manageQuery])

  const amazonClicks = clicks.filter((c) => c.platform === 'Amazon').length
  const flipkartClicks = clicks.filter((c) => c.platform === 'Flipkart').length
  const pendingReviewCount = adminReviews.filter((r) => r.status === 'pending').length
  const activeCampaignCount = adminCollections.filter((c) => getCollectionStatus(c) === 'active').length

  const confirmDeleteProduct = async () => {
    if (!pendingDelete) return
    try {
      await deleteProduct(pendingDelete.id)
      showToast(`Deleted “${pendingDelete.name}”`, 'success')
      setSelectedIds((prev) => prev.filter((id) => id !== pendingDelete.id))
      await syncAll()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error')
    } finally {
      setPendingDelete(null)
      deleteDialogRef.current?.close()
    }
  }

  const handleBulkCategory = async () => {
    if (selectedIds.length === 0 || !bulkCategory.trim()) return
    try {
      await bulkUpdateProductCategory(selectedIds, bulkCategory.trim())
      showToast(`Moved ${selectedIds.length} products to ${bulkCategory.trim()}`, 'success')
      setSelectedIds([])
      setBulkCategory('')
      await syncAll()
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Bulk update failed', 'error')
    }
  }

  const filteredReviews = adminReviews.filter((r) => r.status === reviewFilter)

  if (checkingAuth || !adminUser) {
    return (
      <main className="mx-auto max-w-md px-6 py-28 text-center text-sm text-taupe">
        Verifying administrator access…
      </main>
    )
  }

  const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'add', label: editingProduct ? 'Edit Product' : 'Add Product', icon: PlusCircle },
    { id: 'manage', label: 'Manage Products', icon: Package, badge: adminProducts.length },
    { id: 'collections', label: 'Collections & Offers', icon: FolderKanban },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'reviews', label: 'Reviews', icon: MessageSquare, badge: pendingReviewCount || undefined },
    { id: 'security', label: 'Security', icon: KeyRound },
  ]

  return (
    <main className="mx-auto max-w-[1400px] px-4 py-8 sm:px-6 lg:px-10 lg:py-12">
      <div className="grid grid-cols-1 overflow-hidden border border-line bg-ivory lg:grid-cols-[240px_1fr]">
        {/* Sidebar */}
        <aside className="flex flex-col bg-ink p-6 text-ivory">
          <div className="border-b border-ivory/15 pb-5">
            <p className="font-display text-2xl tracking-[0.08em]">StyleLoop</p>
            <p className="mt-1 text-[10px] uppercase tracking-[0.2em] text-champagne">
              {adminUser.role === 'super_admin' ? 'Super Admin' : 'Administrator'}
            </p>
            <p className="mt-3 text-sm font-medium text-ivory">{adminUser.displayName}</p>
            <p className="truncate text-[11px] text-ivory/60">{adminUser.email}</p>
          </div>

          <nav aria-label="Admin sections" className="mt-5 flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => {
              const active = tab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (id !== 'add') setEditingProduct(null)
                    setTab(id)
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition cursor-pointer ${
                    active ? 'bg-champagne text-ink font-medium' : 'text-ivory/75 hover:bg-ivory/10 hover:text-ivory'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Icon size={15} /> {label}
                  </span>
                  {badge !== undefined && (
                    <span className={`px-1.5 py-0.5 text-[10px] ${active ? 'bg-ink text-ivory' : 'bg-ivory/15 text-ivory'}`}>
                      {badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          <button
            type="button"
            onClick={handleSignOut}
            className="mt-6 inline-flex items-center gap-2 border-t border-ivory/15 pt-4 text-xs text-ivory/70 hover:text-champagne cursor-pointer lg:mt-auto"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </aside>

        {/* Main Workspace */}
        <section className="p-6 sm:p-8 lg:p-10">
          {tab === 'overview' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h1 className="font-display text-4xl text-ink">Overview</h1>
                  <p className="text-xs text-taupe">Live snapshot of your StyleLoop catalog and affiliate metrics.</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null)
                    setTab('add')
                  }}
                  className="inline-flex h-10 items-center gap-2 bg-ink px-5 text-[11px] uppercase tracking-[0.14em] text-ivory hover:bg-espresso cursor-pointer"
                >
                  <PlusCircle size={14} /> Add Product
                </button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {[
                  ['Total Products', adminProducts.length],
                  ['Affiliate Clicks', clicks.length],
                  ['Amazon Clicks', amazonClicks],
                  ['Flipkart Clicks', flipkartClicks],
                  ['Categories', adminCategories.length],
                  ['Active Campaigns', activeCampaignCount],
                ].map(([label, val]) => (
                  <div key={String(label)} className="border border-line bg-cream p-4">
                    <p className="text-[9px] uppercase tracking-[0.18em] text-taupe">{label}</p>
                    <p className="mt-1 font-display text-3xl text-ink">{val}</p>
                  </div>
                ))}
              </div>

              <div className="border border-line bg-cream p-6">
                <h2 className="mb-4 font-display text-2xl text-ink">Top-Performing Products</h2>
                <div className="divide-y divide-line/70">
                  {adminProducts
                    .slice()
                    .sort((a, b) => b.popularityScore - a.popularityScore)
                    .slice(0, 6)
                    .map((p) => {
                      const pClicks = clicks.filter((c) => c.productId === p.id).length
                      return (
                        <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs">
                          <div className="flex items-center gap-3">
                            <img src={p.images[0]} alt="" className="h-12 w-10 object-cover bg-sand" />
                            <div>
                              <p className="font-medium text-ink">{p.name}</p>
                              <p className="text-taupe">
                                {p.brand} · {p.category} · {formatRupee(p.price)}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <span className="text-taupe">{pClicks} clicks</span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(p)
                                setTab('add')
                              }}
                              className="text-ink underline underline-offset-4 cursor-pointer"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      )
                    })}
                </div>
              </div>
            </div>
          )}

          {tab === 'add' && (
            <ProductForm
              editingProduct={editingProduct}
              categories={adminCategories}
              brands={adminBrands}
              onSaved={async () => {
                await syncAll()
                setEditingProduct(null)
                setTab('manage')
              }}
              onCancel={() => {
                setEditingProduct(null)
                setTab('manage')
              }}
              onToast={showToast}
            />
          )}

          {tab === 'manage' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h2 className="font-display text-3xl text-ink">Manage Products</h2>
                  <p className="text-xs text-taupe">{adminProducts.length} total items in catalog.</p>
                </div>
                <label className="relative flex h-10 w-full items-center border border-line bg-cream px-3 sm:w-72">
                  <Search size={14} className="text-taupe" />
                  <input
                    type="search"
                    value={manageQuery}
                    onChange={(e) => setManageQuery(e.target.value)}
                    placeholder="Filter products…"
                    className="w-full bg-transparent px-2.5 text-xs focus:outline-none"
                  />
                </label>
              </div>

              {/* Bulk Category Action Bar */}
              {selectedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-3 border border-champagne bg-champagne/25 p-3 text-xs">
                  <span className="font-medium text-ink">{selectedIds.length} selected</span>
                  <input
                    list="bulk-cats"
                    value={bulkCategory}
                    onChange={(e) => setBulkCategory(e.target.value)}
                    placeholder="Assign new category…"
                    className="h-9 border border-line bg-ivory px-3 text-xs"
                  />
                  <datalist id="bulk-cats">
                    {adminCategories.map((c) => (
                      <option key={c.id} value={c.name} />
                    ))}
                  </datalist>
                  <button
                    type="button"
                    onClick={handleBulkCategory}
                    className="h-9 bg-ink px-4 text-[10px] uppercase tracking-[0.14em] text-ivory cursor-pointer"
                  >
                    Apply Category
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-taupe underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}

              <div tabIndex={0} role="region" aria-label="Products catalog table" className="sl-table-region">
                <table className="sl-table sl-table-stack text-xs">
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase tracking-[0.14em] text-taupe">
                      <th className="w-8 py-3 pr-2 text-left">
                        <input
                          type="checkbox"
                          aria-label="Select all products"
                          checked={
                            filteredManageProducts.length > 0 &&
                            selectedIds.length === filteredManageProducts.length
                          }
                          onChange={(e) =>
                            setSelectedIds(
                              e.target.checked ? filteredManageProducts.map((p) => p.id) : [],
                            )
                          }
                        />
                      </th>
                      <th className="py-3 pr-4 text-left">Product</th>
                      <th className="px-3 py-3 text-left">Category</th>
                      <th className="px-3 py-3 text-left">Audience</th>
                      <th className="px-3 py-3 text-left">Price</th>
                      <th className="px-3 py-3 text-left">Status</th>
                      <th className="py-3 pl-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line/70">
                    {filteredManageProducts.map((p) => (
                      <tr key={p.id} className="hover:bg-cream/60">
                        <td className="py-3 pr-2" data-label="Select">
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(p.id)}
                            onChange={(e) =>
                              setSelectedIds((prev) =>
                                e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id),
                              )
                            }
                          />
                        </td>
                        <th className="py-3 pr-4">
                          <div className="flex items-center gap-3">
                            <img src={p.images[0]} alt="" className="h-11 w-9 shrink-0 object-cover bg-sand" />
                            <div>
                              <p className="text-ink">{p.name}</p>
                              <p className="text-[10px] font-normal text-taupe">{p.brand}</p>
                            </div>
                          </div>
                        </th>
                        <td className="px-3 py-3 text-taupe" data-label="Category">{p.category}</td>
                        <td className="px-3 py-3 text-taupe" data-label="Audience">{p.audience}</td>
                        <td className="px-3 py-3 font-medium text-ink" data-label="Price">{formatRupee(p.price)}</td>
                        <td className="px-3 py-3" data-label="Status">
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await toggleProductPublished(p.id, !p.published)
                                showToast(p.published ? 'Product unpublished' : 'Product published', 'success')
                                await syncAll()
                              } catch (err) {
                                showToast(err instanceof Error ? err.message : 'Update failed', 'error')
                              }
                            }}
                            className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] uppercase tracking-[0.12em] cursor-pointer ${
                              p.published
                                ? 'bg-[#e8f0eb] text-[#235036]'
                                : 'bg-sand text-taupe'
                            }`}
                          >
                            {p.published ? <Eye size={11} /> : <EyeOff size={11} />}
                            {p.published ? 'Live' : 'Draft'}
                          </button>
                        </td>
                        <td className="py-3 pl-3 text-right" data-label="Actions">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              aria-label={`Edit ${p.name}`}
                              onClick={() => {
                                setEditingProduct(p)
                                setTab('add')
                              }}
                              className="border border-line bg-ivory p-2 text-ink hover:border-ink cursor-pointer"
                            >
                              <Edit3 size={13} />
                            </button>
                            <button
                              type="button"
                              aria-label={`Delete ${p.name}`}
                              onClick={() => {
                                setPendingDelete(p)
                                deleteDialogRef.current?.showModal()
                              }}
                              className="border border-line bg-ivory p-2 text-[#8c2d2d] hover:border-[#8c2d2d] cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'collections' && (
            <CollectionsPanel
              collections={adminCollections}
              products={adminProducts}
              onRefresh={syncAll}
              onToast={showToast}
            />
          )}

          {tab === 'analytics' && (
            <AnalyticsPanel
              clicks={clicks}
              products={adminProducts}
              loading={loadingClicks}
              dateRange={analyticsDays}
              onDateRangeChange={setAnalyticsDays}
            />
          )}

          {tab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                <div>
                  <h2 className="font-display text-3xl text-ink">Review Moderation</h2>
                  <p className="text-xs text-taupe">
                    Only approved real submissions appear on product pages. Never fabricate reviews.
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(['pending', 'approved', 'rejected'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setReviewFilter(status)}
                      aria-pressed={reviewFilter === status}
                      className={`border px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] cursor-pointer ${
                        reviewFilter === status
                          ? 'border-ink bg-ink text-ivory'
                          : 'border-line bg-cream text-ink'
                      }`}
                    >
                      {status} ({adminReviews.filter((r) => r.status === status).length})
                    </button>
                  ))}
                </div>
              </div>

              {filteredReviews.length === 0 ? (
                <div className="border border-line bg-cream p-10 text-center text-sm text-taupe">
                  No {reviewFilter} reviews right now.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredReviews.map((r) => {
                    const product = adminProducts.find((p) => p.id === r.productId)
                    return (
                      <article key={r.id} className="border border-line bg-cream p-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <p className="text-xs font-medium text-ink">
                              {r.authorName} · {r.rating}/5 ★ · {product?.name || 'Product'}
                            </p>
                            <p className="text-[11px] text-taupe">{formatShortDate(r.createdAt)}</p>
                            {r.title && <p className="mt-2 text-sm font-medium text-ink">{r.title}</p>}
                            <p className="mt-1 text-sm text-espresso/85">{r.body}</p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {r.status !== 'approved' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await moderateReview(r.id, 'approved', false)
                                  showToast('Review approved', 'success')
                                  await syncAll()
                                }}
                                className="inline-flex items-center gap-1 bg-[#235036] px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-white cursor-pointer"
                              >
                                <CheckCircle2 size={12} /> Approve
                              </button>
                            )}
                            {r.status !== 'rejected' && (
                              <button
                                type="button"
                                onClick={async () => {
                                  await moderateReview(r.id, 'rejected', false)
                                  showToast('Review rejected')
                                  await syncAll()
                                }}
                                className="border border-line bg-ivory px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-ink cursor-pointer"
                              >
                                Reject
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteReview(r.id)
                                showToast('Review deleted')
                                await syncAll()
                              }}
                              className="border border-line bg-ivory px-3 py-1.5 text-[10px] uppercase tracking-[0.14em] text-[#8c2d2d] cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </article>
                    )
                  })}
                </div>
              )}
            </div>
          )}
          {tab === 'security' && (
            <SecurityPanel admin={adminUser} onToast={showToast} />
          )}
        </section>
      </div>

      {/* Native <dialog> Delete Confirmation */}
      <dialog
        ref={deleteDialogRef}
        aria-labelledby="delete-confirm-title"
        className="sl-dialog m-auto w-[min(92dvw,440px)]"
        onClick={(e) => {
          if (e.target === deleteDialogRef.current) deleteDialogRef.current?.close()
        }}
      >
        <div className="border border-line bg-ivory p-7 shadow-2xl">
          <h2 id="delete-confirm-title" className="font-display text-3xl text-ink">
            Delete product?
          </h2>
          <p className="mt-2 text-sm text-taupe">
            This permanently deletes <strong>{pendingDelete?.name}</strong> along with its images
            and affiliate links.
          </p>
          <div className="mt-6 flex justify-end gap-2.5">
            <button
              type="button"
              autoFocus
              onClick={() => deleteDialogRef.current?.close()}
              className="h-10 border border-line px-5 text-[11px] uppercase tracking-[0.14em] text-ink cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={confirmDeleteProduct}
              className="h-10 bg-[#8c2d2d] px-5 text-[11px] uppercase tracking-[0.14em] text-white cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      </dialog>
    </main>
  )
}
