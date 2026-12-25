import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { getActiveCollections, loadCatalog, loadSiteSettings } from '../lib/catalog'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { DEFAULT_SITE_SETTINGS, type Brand, type Category, type Collection, type Product, type Review, type SiteSettings } from '../types'

interface ToastItem {
  id: number
  message: string
  tone?: 'info' | 'success' | 'error'
}

interface StoreContextValue {
  products: Product[]
  categories: Category[]
  brands: Brand[]
  collections: Collection[]
  activeCollections: Collection[]
  reviews: Review[]
  siteSettings: SiteSettings
  catalogSource: 'supabase' | 'demo'
  catalogWarning?: string
  loading: boolean
  refreshCatalog: () => Promise<void>
  wishlist: string[]
  toggleWishlist: (id: string) => void
  clearWishlist: () => void
  isWishlisted: (id: string) => boolean
  toasts: ToastItem[]
  showToast: (message: string, tone?: 'info' | 'success' | 'error') => void
  dismissToast: (id: number) => void
}

const WISHLIST_STORAGE_KEY = 'styleloop-wishlist'

const StoreContext = createContext<StoreContextValue | null>(null)

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [brands, setBrands] = useState<Brand[]>([])
  const [collections, setCollections] = useState<Collection[]>([])
  const [reviews, setReviews] = useState<Review[]>([])
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS)
  const [catalogSource, setCatalogSource] = useState<'supabase' | 'demo'>('demo')
  const [catalogWarning, setCatalogWarning] = useState<string | undefined>(undefined)
  const [loading, setLoading] = useState(true)

  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY)
      const parsed = raw ? JSON.parse(raw) : []
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  })

  const [toasts, setToasts] = useState<ToastItem[]>([])

  const showToast = useCallback((message: string, tone: 'info' | 'success' | 'error' = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000)
    setToasts((prev) => [...prev.slice(-2), { id, message, tone }])
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id))
    }, 3400)
  }, [])

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const refreshCatalog = useCallback(async () => {
    setLoading(true)
    const [snap, settings] = await Promise.all([loadCatalog(), loadSiteSettings()])
    setProducts(snap.products)
    setCategories(snap.categories)
    setBrands(snap.brands)
    setCollections(snap.collections)
    setReviews(snap.reviews)
    setSiteSettings(settings)
    setCatalogSource(snap.source)
    setCatalogWarning(snap.warning)
    setLoading(false)
  }, [])

  useEffect(() => {
    void refreshCatalog()
  }, [refreshCatalog])

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist))
    } catch {
      // Ignore storage quota issues
    }
  }, [wishlist])

  // Optional Supabase wishlist sync for signed-in users
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return
    let active = true
    supabase.auth.getSession().then(async ({ data }) => {
      const uid = data.session?.user?.id
      if (!uid || !supabase || !active) return
      const { data: rows } = await supabase
        .from('wishlists')
        .select('product_id')
        .eq('user_id', uid)
      if (rows && rows.length > 0 && active) {
        setWishlist((prev) => Array.from(new Set([...prev, ...rows.map((r: any) => r.product_id)])))
      }
    })
    return () => {
      active = false
    }
  }, [])

  const toggleWishlist = useCallback(
    (id: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(id)
        const next = exists ? prev.filter((x) => x !== id) : [...prev, id]
        showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist', exists ? 'info' : 'success')

        // Sync to Supabase if user is authenticated and id is a UUID
        if (supabase && /^[0-9a-f-]{36}$/i.test(id)) {
          supabase.auth.getSession().then(({ data }) => {
            const uid = data.session?.user?.id
            if (!uid || !supabase) return
            if (exists) {
              void supabase.from('wishlists').delete().eq('user_id', uid).eq('product_id', id)
            } else {
              void supabase.from('wishlists').upsert({ user_id: uid, product_id: id })
            }
          })
        }
        return next
      })
    },
    [showToast],
  )

  const clearWishlist = useCallback(() => {
    setWishlist([])
    showToast('Wishlist cleared')
  }, [showToast])

  const isWishlisted = useCallback((id: string) => wishlist.includes(id), [wishlist])

  const activeCollections = useMemo(() => getActiveCollections(collections), [collections])

  const value = useMemo(
    () => ({
      products,
      categories,
      brands,
      collections,
      activeCollections,
      reviews,
      siteSettings,
      catalogSource,
      catalogWarning,
      loading,
      refreshCatalog,
      wishlist,
      toggleWishlist,
      clearWishlist,
      isWishlisted,
      toasts,
      showToast,
      dismissToast,
    }),
    [
      products,
      categories,
      brands,
      collections,
      activeCollections,
      reviews,
      siteSettings,
      catalogSource,
      catalogWarning,
      loading,
      refreshCatalog,
      wishlist,
      toggleWishlist,
      clearWishlist,
      isWishlisted,
      toasts,
      showToast,
      dismissToast,
    ],
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}
