import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { ChevronDown, ChevronRight, Heart, Menu, Pause, Play, Search, User, X } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { BrandLogoMark } from './BrandLogo'
import { SearchAutocomplete } from './SearchAutocomplete'

interface MegaColumn {
  heading: string
  links: { label: string; to: string }[]
}

interface MegaMenuConfig {
  id: 'men' | 'women' | 'traditional'
  title: string
  tagline: string
  ctaLabel: string
  ctaTo: string
  image: string
  columns: MegaColumn[]
}

const MEGA_MENUS: Record<'men' | 'women' | 'traditional', MegaMenuConfig> = {
  women: {
    id: 'women',
    title: "Women's Wardrobe",
    tagline: 'From tailored everyday separates to festive Indian drapes.',
    ctaLabel: 'Shop All Women',
    ctaTo: '/women',
    image: 'https://images.unsplash.com/photo-1496747611176-843222e1e57c?auto=format&fit=crop&w=900&q=85',
    columns: [
      {
        heading: 'Western & Everyday',
        links: [
          { label: "Women's Western Wear", to: '/women?section=western' },
          { label: 'Dresses', to: '/women?section=dresses' },
          { label: 'Tops & T-Shirts', to: '/women?section=tops' },
          { label: 'Co-ord Sets', to: '/women?section=co-ord-sets' },
          { label: 'Jeans & Bottoms', to: '/women?section=bottoms' },
          { label: 'Footwear', to: '/women?section=footwear' },
        ],
      },
      {
        heading: 'Indian, Bags & Value',
        links: [
          { label: "Women's Ethnic Wear", to: '/women?section=ethnic' },
          { label: 'Kurtis', to: '/women?section=kurtis' },
          { label: 'Sarees', to: '/women?section=sarees' },
          { label: 'Bags & Accessories', to: '/women?section=accessories' },
          { label: 'Anarkali & Lehengas', to: '/traditional?audience=Women' },
          { label: 'Under ₹799 Edits', to: '/deals?max=799&audience=Women' },
        ],
      },
    ],
  },
  men: {
    id: 'men',
    title: "Men's Streetwear & Edit",
    tagline: 'Oversized tees, cargos, utility layers, and sharp kurtas.',
    ctaLabel: 'Shop All Men',
    ctaTo: '/men',
    image: 'https://images.unsplash.com/photo-1552374196-1ab2a1c593e8?auto=format&fit=crop&w=900&q=85',
    columns: [
      {
        heading: 'Apparel & Streetwear',
        links: [
          { label: 'Oversized T-Shirts & Polos', to: '/men?section=t-shirts' },
          { label: 'Casual Shirts', to: '/men?section=shirts' },
          { label: 'Hoodies & Layers', to: '/men?section=hoodies' },
          { label: 'Cargos & Baggy Fit', to: '/men?section=bottoms' },
          { label: 'Court Sneakers', to: '/men?section=sneakers' },
        ],
      },
      {
        heading: 'Ethnic, Gear & Value',
        links: [
          { label: "Men's Kurta & Ethnic", to: '/men?section=ethnic' },
          { label: 'Sherwani & Jackets', to: '/traditional?audience=Men&category=sherwani' },
          { label: 'Watches & Eyewear', to: '/men?section=accessories' },
          { label: 'Under ₹499 Picks', to: '/deals?max=499&audience=Men' },
        ],
      },
    ],
  },
  traditional: {
    id: 'traditional',
    title: 'Traditional Collection',
    tagline: 'Heritage Indian silhouettes curated for weddings, pujas, and festive nights.',
    ctaLabel: 'Explore Traditional',
    ctaTo: '/traditional',
    image: 'https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=900&q=85',
    columns: [
      {
        heading: "Women's Heritage",
        links: [
          { label: "Women's Sarees", to: '/traditional?category=womens-sarees&audience=Women' },
          { label: 'Kurtis', to: '/traditional?category=kurtis&audience=Women' },
          { label: 'Anarkali Suits', to: '/traditional?category=anarkali-suits&audience=Women' },
          { label: 'Salwar Suits', to: '/traditional?category=salwar-suits&audience=Women' },
          { label: 'Lehengas', to: '/traditional?category=lehengas&audience=Women' },
        ],
      },
      {
        heading: "Men's & Festive",
        links: [
          { label: "Men's Kurta", to: '/traditional?category=mens-kurta&audience=Men' },
          { label: 'Sherwani', to: '/traditional?category=sherwani&audience=Men' },
          { label: 'Ethnic Jackets', to: '/traditional?category=ethnic-jackets&audience=Men' },
          { label: 'Festive Wear', to: '/traditional?category=festive-wear' },
          { label: 'Wedding Wear', to: '/traditional?category=wedding-wear' },
        ],
      },
    ],
  },
}

const PRIMARY_LINKS: {
  to: string
  label: string
  megaId?: 'men' | 'women' | 'traditional'
}[] = [
  { to: '/men', label: 'Men', megaId: 'men' },
  { to: '/women', label: 'Women', megaId: 'women' },
  { to: '/traditional', label: 'Traditional', megaId: 'traditional' },
  { to: '/sneakers', label: 'Sneakers' },
  { to: '/accessories', label: 'Accessories' },
  { to: '/festive', label: 'Festive' },
  { to: '/deals', label: 'Deals' },
  { to: '/new-arrivals', label: 'New In' },
]

const SECONDARY_LINKS = [
  { to: '/shop', label: 'All Products' },
  { to: '/trending', label: 'Trending' },
  { to: '/try-on', label: 'Prompt Try-On' },
  { to: '/reviews', label: 'Reviews Policy' },
  { to: '/about', label: 'About StyleLoop' },
  { to: '/support', label: 'Help & Support' },
]

const DEFAULT_ANNOUNCEMENTS = [
  'FESTIVE DROPS LIVE — DIWALI & STREETWEAR SPECIAL · LIMITED CURATIONS',
  'VERIFIED AFFILIATE PRICING · SMART FINDS UNDER ₹999',
  'NEW ARRIVALS ADDED DAILY ACROSS AMAZON, MYNTRA & AJIO',
]

export function Header() {
  const { wishlist, siteSettings } = useStore()
  const location = useLocation()
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [openMega, setOpenMega] = useState<'men' | 'women' | 'traditional' | null>(null)
  const [announcementIdx, setAnnouncementIdx] = useState(0)
  const [announcementPaused, setAnnouncementPaused] = useState(false)

  const drawerRef = useRef<HTMLDialogElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const megaTimerRef = useRef<number | null>(null)
  const megaOpenedAtRef = useRef<number>(0)
  const megaMenuId = useId()

  const messages = (() => {
    const custom = siteSettings.announcementText?.trim()
    const validCustom =
      custom &&
      !/fytlist/i.test(custom) &&
      !DEFAULT_ANNOUNCEMENTS.some((m) => m.toLowerCase() === custom.toLowerCase()) &&
      custom !== 'Discover your next favourite look.' &&
      custom !== 'Discover your next favourite look. · Premium style. Smart prices.'
        ? [custom]
        : []
    return [...DEFAULT_ANNOUNCEMENTS, ...validCustom]
  })()

  useEffect(() => {
    if (announcementPaused || messages.length <= 1) return
    const timer = window.setInterval(() => {
      setAnnouncementIdx((prev) => (prev + 1) % messages.length)
    }, 5200)
    return () => window.clearInterval(timer)
  }, [announcementPaused, messages.length])

  useEffect(() => {
    setSearchOpen(false)
    setOpenMega(null)
    if (drawerRef.current?.open) drawerRef.current.close()
  }, [location.pathname, location.search])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openMega) setOpenMega(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openMega])

  const openMenu = () => {
    drawerRef.current?.showModal()
    setMenuOpen(true)
  }

  const closeMenu = () => {
    drawerRef.current?.close()
    setMenuOpen(false)
  }

  const handleMegaEnter = (id: 'men' | 'women' | 'traditional') => {
    if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current)
    if (openMega !== id) {
      megaOpenedAtRef.current = Date.now()
    }
    setOpenMega(id)
  }

  const scheduleMegaClose = () => {
    if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current)
    megaTimerRef.current = window.setTimeout(() => setOpenMega(null), 140)
  }

  const activeMegaConfig = openMega ? MEGA_MENUS[openMega] : null

  return (
    <>
      {/* Top Dark Announcement Bar */}
      <div className="relative border-b border-white/10 bg-[#08080A] px-10 py-2 text-center text-[10px] font-medium uppercase tracking-[0.2em] text-[#D7F858]">
        <Link
          to={siteSettings.announcementLink || '/festive'}
          className="inline-block transition-opacity duration-300 hover:text-white"
        >
          ⚡ {messages[announcementIdx % messages.length]}
        </Link>
        <button
          type="button"
          onClick={() => setAnnouncementPaused((p) => !p)}
          aria-pressed={announcementPaused}
          aria-label={announcementPaused ? 'Resume announcement rotation' : 'Pause announcement rotation'}
          className="absolute right-3 top-1/2 -translate-y-1/2 grid h-6 w-6 place-items-center text-zinc-400 transition hover:text-[#CCFF00] cursor-pointer sm:right-5"
        >
          {announcementPaused ? <Play size={10} /> : <Pause size={10} />}
        </button>
      </div>

      {/* Sticky Streetwear Header */}
      <header
        ref={headerRef}
        onMouseLeave={scheduleMegaClose}
        onBlur={(e) => {
          if (headerRef.current && !headerRef.current.contains(e.relatedTarget as Node | null)) {
            setOpenMega(null)
          }
        }}
        className="sticky top-0 z-40 border-b border-white/10 bg-[#121215]/95 text-white backdrop-blur-md"
      >
        <div className="mx-auto flex h-[68px] sm:h-[74px] max-w-[1440px] items-center justify-between gap-2 px-3 sm:px-6 lg:px-10">
          {/* Left Wordmark */}
          <Link
            to="/"
            className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-2.5 text-white transition-opacity hover:opacity-90 group"
            aria-label="STYLELOOP Home"
          >
            <BrandLogoMark className="h-6 w-6 sm:h-7 sm:w-7 text-white transition-transform duration-300 group-hover:scale-105" />
            <span className="leading-none">
              <span className="block font-display text-[22px] tracking-[0.06em] text-white sm:text-[26px]">
                STYLELOOP
              </span>
              <span className="mt-0.5 block text-[7px] uppercase tracking-[0.26em] text-zinc-400 sm:text-[8px]">
                Your Style. Your List.
              </span>
            </span>
          </Link>

          {/* Center Navigation */}
          <nav aria-label="Main navigation" className="hidden items-center gap-3.5 xl:gap-6 lg:flex">
            {PRIMARY_LINKS.map((link) => {
              const active = location.pathname === link.to
              const isMegaOpen = link.megaId !== undefined && openMega === link.megaId
              return (
                <div
                  key={link.to}
                  className="relative flex items-center gap-0.5"
                  onMouseEnter={() => {
                    if (link.megaId) handleMegaEnter(link.megaId)
                    else setOpenMega(null)
                  }}
                >
                  <Link
                    to={link.to}
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOpenMega(null)}
                    className={`nav-link whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.12em] xl:tracking-[0.15em] transition-colors ${
                      active ? 'text-[#CCFF00]' : 'text-zinc-200 hover:text-[#CCFF00]'
                    }`}
                  >
                    {link.label}
                  </Link>
                  {link.megaId && (
                    <button
                      type="button"
                      aria-expanded={isMegaOpen}
                      aria-controls={megaMenuId}
                      aria-label={`Toggle ${link.label} categories menu`}
                      onClick={() => {
                        if (openMega === link.megaId && Date.now() - megaOpenedAtRef.current < 450) {
                          return
                        }
                        setOpenMega((cur) => (cur === link.megaId ? null : link.megaId || null))
                      }}
                      className="grid h-5 w-4 place-items-center text-zinc-400 transition hover:text-[#CCFF00] cursor-pointer"
                    >
                      <ChevronDown
                        size={11}
                        className={`transition-transform duration-200 ${isMegaOpen ? 'rotate-180 text-[#CCFF00]' : ''}`}
                      />
                    </button>
                  )}
                </div>
              )
            })}
          </nav>

          {/* Right Actions: Search | Wishlist | Account */}
          <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
            <button
              type="button"
              onClick={() => {
                setOpenMega(null)
                setSearchOpen((v) => !v)
              }}
              aria-expanded={searchOpen}
              aria-label="Toggle search bar"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#CCFF00] transition hover:bg-white/10 cursor-pointer sm:h-10 sm:w-10 xl:w-auto xl:gap-1.5 xl:px-2.5"
            >
              {searchOpen ? <X size={18} /> : <Search size={18} />}
              <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-200 xl:inline">
                Search
              </span>
            </button>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlist.length} saved)`}
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition hover:bg-white/10 sm:h-10 sm:w-10 xl:w-auto xl:gap-1.5 xl:px-2.5"
            >
              <Heart size={18} />
              <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] xl:inline">
                Saved
              </span>
              {wishlist.length > 0 && (
                <span className="absolute right-0.5 top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-[#CCFF00] px-1 text-[9px] font-bold text-[#0B0B0D] xl:static">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/admin"
              aria-label="Account & Admin Dashboard"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition hover:bg-white/10 sm:h-10 sm:w-10 xl:w-auto xl:gap-1.5 xl:px-2.5"
            >
              <User size={18} />
              <span className="hidden text-[10px] font-medium uppercase tracking-[0.14em] xl:inline">
                Profile
              </span>
            </Link>

            <button
              type="button"
              onClick={openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Open navigation menu"
              className="grid h-9 w-9 place-items-center rounded-lg text-white transition hover:bg-white/10 lg:hidden cursor-pointer sm:h-10 sm:w-10"
            >
              <Menu size={20} />
            </button>
          </div>
        </div>

        {/* Desktop Category Mega-Menu */}
        {activeMegaConfig && (
          <div
            id={megaMenuId}
            onMouseEnter={() => {
              if (megaTimerRef.current) window.clearTimeout(megaTimerRef.current)
            }}
            onMouseLeave={scheduleMegaClose}
            className="hidden border-t border-white/10 bg-[#141417]/98 shadow-2xl backdrop-blur-md lg:block animate-fade-up"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-[1.1fr_1fr_1fr_0.95fr] gap-8 px-10 py-8">
              <div className="flex flex-col justify-between border-r border-white/10 pr-6">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#CCFF00]">
                    Editorial Category
                  </p>
                  <h2 className="mt-2 font-display text-4xl tracking-wide text-white">
                    {activeMegaConfig.title}
                  </h2>
                  <p className="mt-2 text-xs leading-relaxed text-zinc-400">
                    {activeMegaConfig.tagline}
                  </p>
                </div>
                <Link
                  to={activeMegaConfig.ctaTo}
                  onClick={() => setOpenMega(null)}
                  className="mt-6 inline-flex w-fit items-center gap-2 border-b border-[#CCFF00] pb-1 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#CCFF00] transition hover:text-white"
                >
                  {activeMegaConfig.ctaLabel} <ChevronRight size={13} />
                </Link>
              </div>

              {activeMegaConfig.columns.map((col) => (
                <div key={col.heading}>
                  <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-zinc-400">
                    {col.heading}
                  </p>
                  <ul className="mt-3.5 space-y-2.5">
                    {col.links.map((item) => (
                      <li key={item.to + item.label}>
                        <Link
                          to={item.to}
                          onClick={() => setOpenMega(null)}
                          className="inline-block text-sm text-zinc-200 transition hover:translate-x-0.5 hover:text-[#CCFF00]"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}

              <Link
                to={activeMegaConfig.ctaTo}
                onClick={() => setOpenMega(null)}
                className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-white/10 bg-[#1F1F24]"
              >
                <img
                  src={activeMegaConfig.image}
                  alt={activeMegaConfig.title}
                  className="h-full w-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/85 via-transparent to-transparent" />
                <span className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.16em] text-white">
                  {activeMegaConfig.ctaLabel}
                  <ChevronRight size={14} className="text-[#CCFF00]" />
                </span>
              </Link>
            </div>
          </div>
        )}

        {/* Expandable Global Fuzzy Search Bar */}
        {searchOpen && (
          <div className="border-t border-white/10 bg-[#0B0B0D]/98 px-4 py-4 shadow-xl animate-fade-up sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl">
              <SearchAutocomplete variant="pill" autoFocus onNavigate={() => setSearchOpen(false)} />
            </div>
          </div>
        )}
      </header>

      {/* Native <dialog> Mobile Navigation Drawer */}
      <dialog
        id="mobile-nav-drawer"
        ref={drawerRef}
        aria-label="Site navigation"
        className="sl-drawer"
        onClose={() => setMenuOpen(false)}
        onClick={(e) => {
          if (e.target === drawerRef.current) closeMenu()
        }}
      >
        <div className="sl-drawer-panel ml-auto flex h-full w-[min(88dvw,390px)] flex-col border-l border-white/10 bg-[#0B0B0D] text-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/10 bg-[#141417] px-5 py-4">
            <span className="flex items-center gap-2 text-white">
              <BrandLogoMark className="h-6 w-6 text-white" />
              <span className="font-display text-2xl tracking-[0.08em]">STYLELOOP</span>
            </span>
            <button
              type="button"
              onClick={closeMenu}
              autoFocus
              aria-label="Close navigation menu"
              className="grid h-10 w-10 place-items-center rounded-lg text-white hover:bg-white/10 cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <div className="border-b border-white/10 bg-[#141417] px-5 py-4">
            <SearchAutocomplete compact onNavigate={closeMenu} />
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 pt-5 pb-10">
            <p className="mb-3 text-[10px] uppercase tracking-[0.22em] text-[#CCFF00]">
              Shop Categories
            </p>
            <ul className="space-y-1">
              {PRIMARY_LINKS.map((link) => {
                const active = location.pathname === link.to
                return (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={closeMenu}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center justify-between border-b border-white/10 py-3 font-display text-2xl tracking-wide transition ${
                        active ? 'text-[#CCFF00]' : 'text-white hover:text-[#CCFF00]'
                      }`}
                    >
                      {link.label}
                      <ChevronRight size={16} className="text-zinc-500" />
                    </Link>
                  </li>
                )
              })}
            </ul>

            <p className="mb-3 mt-7 text-[10px] uppercase tracking-[0.22em] text-zinc-400">
              Featured Edits
            </p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {SECONDARY_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    onClick={closeMenu}
                    className="text-zinc-300 transition hover:text-[#CCFF00]"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-white/10 bg-[#141417] px-5 py-4">
            <Link
              to="/admin"
              onClick={closeMenu}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#CCFF00] text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0B0B0D] transition hover:bg-[#d8ff3b]"
            >
              <User size={15} /> Account &amp; Admin
            </Link>
          </div>
        </div>
      </dialog>
    </>
  )
}
