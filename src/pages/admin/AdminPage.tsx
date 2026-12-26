import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  CheckCircle2,
  ClipboardList,
  Edit3,
  Eye,
  EyeOff,
  FolderKanban,
  Image,
  LayoutDashboard,
  LogOut,
  Package,
  PlusCircle,
  Search,
  Settings,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react'
import { useStore } from '../../context/StoreContext'
import { BrandLogoMark } from '../../components/BrandLogo'
import {
  type AdminProfile,
  bulkUpdateProductCategory,
  checkCurrentAdmin,
  deleteProduct,
  deleteReview,
  fetchAffiliateClicks,
  loadCatalog,
  logAdminActivity,
  moderateReview,
  toggleProductPublished,
} from '../../lib/catalog'
import { formatRupee, formatShortDate, getCollectionStatus } from '../../lib/format'
import { isSupabaseConfigured, supabase } from '../../lib/supabase'
import type { AffiliateClick, Brand, Category, Collection, Product, Review } from '../../types'
import { ActivityLogsPanel } from './ActivityLogsPanel'
import { AiImporterPanel } from './AiImporterPanel'
import { AnalyticsPanel } from './AnalyticsPanel'
import { CategoriesPanel } from './CategoriesPanel'
import { CollectionsPanel } from './CollectionsPanel'
import { ProductForm } from './ProductForm'
import { SettingsPanel } from './SettingsPanel'
import { TeamManagementPanel } from './TeamManagementPanel'

type AdminTab =
  | 'dashboard'
  | 'products'
  | 'importer'
  | 'categories'
  | 'banners'
  | 'team'
  | 'logs'
  | 'settings'

export function AdminPage() {
  const { refreshCatalog, showToast, siteSettings } = useStore()
  const navigate = useNavigate()
  const deleteDialogRef = useRef<HTMLDialogElement>(null)

  const [checkingAuth, setCheckingAuth] = useState(true)
  const [adminUser, setAdminUser] = useState<AdminProfile | null>(null)

  const [tab, setTab] = useState<AdminTab>('dashboard')
  const [productSubView, setProductSubView] = useState<'list' | 'form'>('list')
  const [dashboardSubView, setDashboardSubView] = useState<'overview' | 'analytics'>('overview')
  const [bannerSubView, setBannerSubView] = useState<'campaigns' | 'reviews'>('campaigns')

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
  const publishedCount = adminProducts.filter((p) => p.published).length
  const draftCount = adminProducts.length - publishedCount

  const confirmDeleteProduct = async () => {
    if (!pendingDelete || !adminUser) return
    try {
      await deleteProduct(pendingDelete.id)
      await logAdminActivity(adminUser, {
        action: 'product_deleted',
        entityType: 'product',
        entityId: pendingDelete.id,
        entityLabel: pendingDelete.name,
      })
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
    if (selectedIds.length === 0 || !bulkCategory.trim() || !adminUser) return
    try {
      await bulkUpdateProductCategory(selectedIds, bulkCategory.trim())
      await logAdminActivity(adminUser, {
        action: 'category_updated',
        entityType: 'product',
        entityLabel: `Bulk moved ${selectedIds.length} products to ${bulkCategory.trim()}`,
      })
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
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'All Products', icon: Package, badge: adminProducts.length },
    { id: 'importer', label: 'AI Product Importer', icon: Sparkles },
    { id: 'categories', label: 'Categories', icon: FolderKanban, badge: adminCategories.length },
    { id: 'banners', label: 'Banners & Content', icon: Image, badge: pendingReviewCount || undefined },
    { id: 'team', label: 'Team Management', icon: Users },
    { id: 'logs', label: 'Activity Logs', icon: ClipboardList },
    { id: 'settings', label: 'Settings', icon: Settings },
  ]

  return (
    <main className="mx-auto max-w-[1440px] px-3 py-6 sm:px-6 lg:px-10 lg:py-10">
      <div className="grid grid-cols-1 overflow-hidden border border-line bg-ivory lg:grid-cols-[255px_1fr]">
        {/* Sidebar */}
        <aside className="flex flex-col border-b border-white/10 bg-[#0E0E11] p-5 text-white lg:border-b-0 lg:border-r sm:p-6">
          <div className="border-b border-white/15 pb-5">
            <p className="flex items-center gap-2 font-display text-3xl tracking-[0.06em] text-white">
              <BrandLogoMark className="h-6 w-6 text-white" />
              <span>STYLELOOP</span>
            </p>
            <p className="mt-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#CCFF00]">
              Full-Access Admin
            </p>
            <p className="mt-3 text-sm font-medium text-white">{adminUser.displayName}</p>
            <p className="truncate text-[11px] text-zinc-400">{adminUser.email}</p>
          </div>

          <nav aria-label="Admin sections" className="no-scrollbar mt-5 flex flex-row gap-1 overflow-x-auto lg:flex-col">
            {NAV_ITEMS.map(({ id, label, icon: Icon, badge }) => {
              const active = tab === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    if (id === 'products') {
                      setEditingProduct(null)
                      setProductSubView('list')
                    }
                    setTab(id)
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-xs transition cursor-pointer ${
                    active
                      ? 'bg-[#CCFF00] font-semibold text-[#0B0B0D]'
                      : 'text-zinc-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 whitespace-nowrap">
                    <Icon size={15} /> {label}
                  </span>
                  {badge !== undefined && (
                    <span className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${active ? 'bg-[#0B0B0D] text-[#CCFF00]' : 'bg-white/15 text-white'}`}>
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
            className="mt-6 inline-flex items-center gap-2 border-t border-white/15 pt-4 text-xs text-zinc-400 hover:text-[#CCFF00] cursor-pointer lg:mt-auto"
          >
            <LogOut size={15} /> Sign Out
          </button>
        </aside>

        {/* Main Workspace */}
        <section className="min-w-0 p-5 sm:p-8 lg:p-10">
          {/* 1. DASHBOARD */}
          {tab === 'dashboard' && (
            <div className="space-y-8">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
                <div>
                  <h1 className="font-display text-4xl text-ink">Dashboard</h1>
                  <p className="text-xs text-taupe">
                    Welcome back, {adminUser.displayName}. Every change publishes live without redeployment.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTab('importer')}
                    className="inline-flex h-10 items-center gap-2 bg-ink px-4 text-[11px] uppercase tracking-[0.14em] text-ivory hover:bg-espresso cursor-pointer"
                  >
                    <Sparkles size={14} /> AI Import
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProduct(null)
                      setProductSubView('form')
                      setTab('products')
                    }}
                    className="inline-flex h-10 items-center gap-2 border border-ink bg-ivory px-4 text-[11px] uppercase tracking-[0.14em] text-ink hover:bg-sand cursor-pointer"
                  >
                    <PlusCircle size={14} /> Add Product
                  </button>
                </div>
              </div>

              <div className="flex gap-2">
                {(['overview', 'analytics'] as const).map((sub) => (
                  <button
                    key={sub}
                    type="button"
                    onClick={() => setDashboardSubView(sub)}
                    aria-pressed={dashboardSubView === sub}
                    className={`border px-4 py-2 text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                      dashboardSubView === sub
                        ? 'border-ink bg-ink text-ivory'
                        : 'border-line bg-cream text-ink hover:border-ink'
                    }`}
                  >
                    {sub === 'overview' ? 'Overview' : 'Affiliate Analytics'}
                  </button>
                ))}
              </div>

              {dashboardSubView === 'overview' ? (
                <>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
                    {[
                      ['Live Products', publishedCount],
                      ['Drafts', draftCount],
                      ['Affiliate Clicks', clicks.length],
                      ['Amazon', amazonClicks],
                      ['Flipkart', flipkartClicks],
                      ['Active Offers', activeCampaignCount],
                    ].map(([label, val]) => (
                      <div key={String(label)} className="border border-line bg-cream p-4">
                        <p className="text-[9px] uppercase tracking-[0.18em] text-taupe">{label}</p>
                        <p className="mt-1 font-display text-3xl text-ink">{val}</p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Automation Cards */}
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <button
                      type="button"
                      onClick={() => setTab('importer')}
                      className="border border-line bg-cream p-5 text-left transition hover:border-ink cursor-pointer"
                    >
                      <Sparkles size={18} className="text-champagne-deep" />
                      <h2 className="mt-3 font-display text-2xl text-ink">AI Product Importer</h2>
                      <p className="mt-1 text-xs text-taupe">
                        Import Amazon/Flipkart URLs, generate Gen-Z copy, preview &amp; publish instantly.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('team')}
                      className="border border-line bg-cream p-5 text-left transition hover:border-ink cursor-pointer"
                    >
                      <Users size={18} className="text-champagne-deep" />
                      <h2 className="mt-3 font-display text-2xl text-ink">Team Management</h2>
                      <p className="mt-1 text-xs text-taupe">
                        Invite co-admins via Supabase Auth with equal full access &amp; own passwords.
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab('logs')}
                      className="border border-line bg-cream p-5 text-left transition hover:border-ink cursor-pointer"
                    >
                      <ClipboardList size={18} className="text-champagne-deep" />
                      <h2 className="mt-3 font-display text-2xl text-ink">Activity Logs</h2>
                      <p className="mt-1 text-xs text-taupe">
                        Audit who imported, published, edited products, or managed admin accounts.
                      </p>
                    </button>
                  </div>

                  <div className="border border-line bg-cream p-6">
                    <h2 className="mb-4 font-display text-2xl text-ink">Top Products</h2>
                    <div className="divide-y divide-line/70">
                      {adminProducts.length === 0 ? (
                        <p className="py-6 text-sm text-taupe">
                          No products in Supabase yet. Launch the <strong>AI Product Importer</strong> or click <strong>Add Product</strong> to publish your first item!
                        </p>
                      ) : (
                        adminProducts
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
                                      setProductSubView('form')
                                      setTab('products')
                                    }}
                                    className="text-ink underline underline-offset-4 cursor-pointer"
                                  >
                                    Edit
                                  </button>
                                </div>
                              </div>
                            )
                          })
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <AnalyticsPanel
                  clicks={clicks}
                  products={adminProducts}
                  loading={loadingClicks}
                  dateRange={analyticsDays}
                  onDateRangeChange={setAnalyticsDays}
                />
              )}
            </div>
          )}

          {/* 2. ALL PRODUCTS */}
          {tab === 'products' && (
            <div className="space-y-6">
              {productSubView === 'form' ? (
                <ProductForm
                  editingProduct={editingProduct}
                  categories={adminCategories}
                  brands={adminBrands}
                  onSaved={async () => {
                    await logAdminActivity(adminUser, {
                      action: editingProduct ? 'product_edited' : 'product_published',
                      entityType: 'product',
                      entityId: editingProduct?.id || null,
                      entityLabel: editingProduct?.name || 'Product saved from form',
                    })
                    await syncAll()
                    setEditingProduct(null)
                    setProductSubView('list')
                  }}
                  onCancel={() => {
                    setEditingProduct(null)
                    setProductSubView('list')
                  }}
                  onToast={showToast}
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
                    <div>
                      <h2 className="font-display text-3xl text-ink">All Products</h2>
                      <p className="text-xs text-taupe">
                        {adminProducts.length} total ({publishedCount} live, {draftCount} drafts).
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="relative flex h-10 w-full items-center border border-line bg-cream px-3 sm:w-64">
                        <Search size={14} className="text-taupe" />
                        <input
                          type="search"
                          value={manageQuery}
                          onChange={(e) => setManageQuery(e.target.value)}
                          placeholder="Filter products…"
                          className="w-full bg-transparent px-2.5 text-xs focus:outline-none"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingProduct(null)
                          setProductSubView('form')
                        }}
                        className="inline-flex h-10 items-center gap-1.5 bg-ink px-4 text-[10px] uppercase tracking-[0.14em] text-ivory cursor-pointer"
                      >
                        <PlusCircle size={13} /> Add Manual
                      </button>
                      <button
                        type="button"
                        onClick={() => setTab('importer')}
                        className="inline-flex h-10 items-center gap-1.5 border border-ink bg-ivory px-4 text-[10px] uppercase tracking-[0.14em] text-ink cursor-pointer"
                      >
                        <Sparkles size={13} /> AI Import
                      </button>
                    </div>
                  </div>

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
                          <th className="px-3 py-3 text-left">Affiliate</th>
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
                            <td className="px-3 py-3 text-taupe" data-label="Affiliate">
                              {[
                                p.amazonUrl ? 'Amazon' : '',
                                p.flipkartUrl ? 'Flipkart' : '',
                                p.myntraUrl ? 'Myntra' : '',
                                p.ajioUrl ? 'AJIO' : '',
                              ]
                                .filter(Boolean)
                                .join(' + ') || 'None'}
                            </td>
                            <td className="px-3 py-3 font-medium text-ink" data-label="Price">{formatRupee(p.price)}</td>
                            <td className="px-3 py-3" data-label="Status">
                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await toggleProductPublished(p.id, !p.published)
                                    await logAdminActivity(adminUser, {
                                      action: !p.published ? 'product_published' : 'product_edited',
                                      entityType: 'product',
                                      entityId: p.id,
                                      entityLabel: p.name,
                                      details: { published: !p.published },
                                    })
                                    showToast(p.published ? 'Moved to draft' : 'Published live!', 'success')
                                    await syncAll()
                                  } catch (err) {
                                    showToast(err instanceof Error ? err.message : 'Update failed', 'error')
                                  }
                                }}
                                className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] uppercase tracking-[0.12em] cursor-pointer ${
                                  p.published ? 'bg-[#e8f0eb] text-[#235036]' : 'bg-sand text-taupe'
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
                                    setProductSubView('form')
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
                </>
              )}
            </div>
          )}

          {/* 3. AI PRODUCT IMPORTER */}
          {tab === 'importer' && (
            <AiImporterPanel
              admin={adminUser}
              categories={adminCategories}
              brands={adminBrands}
              defaultTone={siteSettings.defaultAiTone}
              onPublished={async () => {
                await syncAll()
              }}
              onToast={showToast}
            />
          )}

          {/* 4. CATEGORIES */}
          {tab === 'categories' && (
            <CategoriesPanel
              admin={adminUser}
              categories={adminCategories}
              products={adminProducts}
              onRefresh={syncAll}
              onToast={showToast}
            />
          )}

          {/* 5. BANNERS & CONTENT (Collections + Festive Offers + Review Moderation) */}
          {tab === 'banners' && (
            <div className="space-y-6">
              <div className="flex gap-2 border-b border-line pb-4">
                <button
                  type="button"
                  onClick={() => setBannerSubView('campaigns')}
                  aria-pressed={bannerSubView === 'campaigns'}
                  className={`border px-4 py-2 text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                    bannerSubView === 'campaigns'
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-cream text-ink'
                  }`}
                >
                  Banners &amp; Festive Campaigns ({adminCollections.length})
                </button>
                <button
                  type="button"
                  onClick={() => setBannerSubView('reviews')}
                  aria-pressed={bannerSubView === 'reviews'}
                  className={`border px-4 py-2 text-[10px] uppercase tracking-[0.16em] cursor-pointer ${
                    bannerSubView === 'reviews'
                      ? 'border-ink bg-ink text-ivory'
                      : 'border-line bg-cream text-ink'
                  }`}
                >
                  Reviews Moderation {pendingReviewCount > 0 ? `(${pendingReviewCount})` : ''}
                </button>
              </div>

              {bannerSubView === 'campaigns' ? (
                <CollectionsPanel
                  collections={adminCollections}
                  products={adminProducts}
                  onRefresh={async () => {
                    await logAdminActivity(adminUser, {
                      action: 'banner_updated',
                      entityType: 'collection',
                      entityLabel: 'Banners & Festive Campaigns',
                    })
                    await syncAll()
                  }}
                  onToast={showToast}
                />
              ) : (
                <div className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-3xl text-ink">Review Moderation</h2>
                      <p className="text-xs text-taupe">
                        Only approved real submissions appear publicly. Never fabricate reviews.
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
            </div>
          )}

          {/* 6. TEAM MANAGEMENT */}
          {tab === 'team' && (
            <TeamManagementPanel currentAdmin={adminUser} onToast={showToast} />
          )}

          {/* 7. ACTIVITY LOGS */}
          {tab === 'logs' && <ActivityLogsPanel />}

          {/* 8. SETTINGS */}
          {tab === 'settings' && (
            <SettingsPanel admin={adminUser} onToast={showToast} />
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
