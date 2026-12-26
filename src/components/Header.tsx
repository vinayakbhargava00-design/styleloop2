import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, Menu, Search, User, X, ChevronRight } from 'lucide-react'
import { useStore } from '../context/StoreContext'
import { BrandLogoMark } from './BrandLogo'
import { SearchAutocomplete } from './SearchAutocomplete'

const PRIMARY_LINKS = [
  { to: '/men', label: 'Men' },
  { to: '/women', label: 'Women' },
  { to: '/traditional', label: 'Traditional' },
  { to: '/sneakers', label: 'Sneakers' },
  { to: '/accessories', label: 'Accessories' },
  { to: '/festive', label: 'Festive' },
  { to: '/deals', label: 'Deals' },
]

const SECONDARY_LINKS = [
  { to: '/shop', label: 'All Products' },
  { to: '/new-arrivals', label: 'New Arrivals' },
  { to: '/trending', label: 'Trending Products' },
  { to: '/try-on', label: 'Virtual Try-On' },
  { to: '/wishlist', label: 'Wishlist' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/about', label: 'About' },
  { to: '/contact', label: 'Contact' },
]

export function Header() {
  const { wishlist, catalogSource, siteSettings } = useStore()
  const location = useLocation()
  const drawerRef = useRef<HTMLDialogElement>(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    setSearchOpen(false)
    if (drawerRef.current?.open) {
      drawerRef.current.close()
      setMenuOpen(false)
    }
  }, [location.pathname])

  const openMenu = () => {
    drawerRef.current?.showModal()
    setMenuOpen(true)
  }

  const closeMenu = () => {
    drawerRef.current?.close()
    setMenuOpen(false)
  }

  return (
    <>
      <div className="bg-ink px-4 py-2 text-center text-[10px] uppercase tracking-[0.22em] text-ivory/90">
        <Link to={siteSettings.announcementLink || '/festive'} className="hover:text-champagne transition-colors">
          {siteSettings.announcementText}
        </Link>
        {catalogSource === 'demo' && (
          <span className="ml-3 hidden border border-champagne/40 px-2 py-0.5 text-[9px] text-champagne sm:inline-block">
            Preview Catalog
          </span>
        )}
      </div>

      <header className="sticky top-0 z-40 border-b border-ink/10 bg-ivory/95 backdrop-blur-md">
        <div className="mx-auto flex h-[74px] max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          {/* Brand */}
          <Link to="/" className="group flex shrink-0 items-center gap-2 sm:gap-2.5 leading-none">
            <BrandLogoMark className="h-7 w-7 sm:h-8 sm:w-8 transition-transform duration-300 group-hover:scale-105" />
            <span className="block">
              <span className="block font-display text-[23px] tracking-[0.12em] text-ink sm:text-[27px]">
                STYLELOOP
              </span>
              <span className="mt-1 block text-[7px] uppercase tracking-[0.34em] text-taupe group-hover:text-ink transition-colors">
                Discover Your Loop
              </span>
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden items-center gap-6 xl:gap-8 lg:flex">
            {PRIMARY_LINKS.map((link) => {
              const active = location.pathname === link.to
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={active ? 'page' : undefined}
                  className="nav-link text-[11px] font-medium uppercase tracking-[0.14em] text-ink/90 hover:text-ink whitespace-nowrap"
                >
                  {link.label}
                </Link>
              )
            })}
            <Link
              to="/new-arrivals"
              aria-current={location.pathname === '/new-arrivals' ? 'page' : undefined}
              className="nav-link hidden text-[11px] font-medium uppercase tracking-[0.14em] text-ink/90 hover:text-ink whitespace-nowrap xl:inline-block"
            >
              New In
            </Link>
          </nav>

          {/* Actions */}
          <div className="flex items-center gap-2 sm:gap-3.5">
            <button
              type="button"
              onClick={() => setSearchOpen((v) => !v)}
              aria-expanded={searchOpen}
              aria-label="Toggle search bar"
              className="grid h-10 w-10 place-items-center text-ink transition hover:bg-sand cursor-pointer"
            >
              {searchOpen ? <X size={19} /> : <Search size={19} />}
            </button>

            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlist.length} saved)`}
              className="relative grid h-10 w-10 place-items-center text-ink transition hover:bg-sand"
            >
              <Heart size={19} />
              {wishlist.length > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-ink px-1 text-[9px] font-medium text-ivory">
                  {wishlist.length}
                </span>
              )}
            </Link>

            <Link
              to="/admin"
              aria-label="Admin dashboard"
              className="grid h-10 w-10 place-items-center text-ink transition hover:bg-sand"
            >
              <User size={19} />
            </Link>

            <button
              type="button"
              onClick={openMenu}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav-drawer"
              aria-label="Open navigation menu"
              className="grid h-10 w-10 place-items-center text-ink transition hover:bg-sand lg:hidden cursor-pointer"
            >
              <Menu size={21} />
            </button>
          </div>
        </div>

        {/* Expandable Global Search Bar */}
        {searchOpen && (
          <div className="border-t border-line bg-cream/95 px-4 py-4 shadow-sm animate-fade-up sm:px-6 lg:px-10">
            <div className="mx-auto max-w-3xl">
              <SearchAutocomplete
                autoFocus
                onNavigate={() => setSearchOpen(false)}
              />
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
        <div className="sl-drawer-panel ml-auto flex h-full w-[min(86dvw,380px)] flex-col bg-ivory shadow-2xl">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <span className="flex items-center gap-2">
              <BrandLogoMark className="h-6 w-6" />
              <span className="font-display text-2xl tracking-[0.1em]">STYLELOOP</span>
            </span>
            <button
              type="button"
              onClick={closeMenu}
              autoFocus
              aria-label="Close navigation menu"
              className="grid h-10 w-10 place-items-center text-ink hover:bg-sand cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>

          <div className="border-b border-line px-5 py-4">
            <SearchAutocomplete compact onNavigate={closeMenu} />
          </div>

          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-5 py-5">
            <p className="mb-3 text-[10px] uppercase tracking-[0.22em] text-taupe">Collections</p>
            <ul className="space-y-1">
              {PRIMARY_LINKS.map((link) => {
                const active = location.pathname === link.to
                return (
                  <li key={link.to}>
                    <Link
                      to={link.to}
                      onClick={closeMenu}
                      aria-current={active ? 'page' : undefined}
                      className={`flex items-center justify-between border-b border-line/60 py-3 font-display text-2xl tracking-wide transition ${
                        active ? 'text-champagne-deep' : 'text-ink hover:text-champagne-deep'
                      }`}
                    >
                      {link.label}
                      <ChevronRight size={16} className="text-taupe" />
                    </Link>
                  </li>
                )
              })}
            </ul>

            <p className="mb-3 mt-7 text-[10px] uppercase tracking-[0.22em] text-taupe">Discover</p>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
              {SECONDARY_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    onClick={closeMenu}
                    className="text-taupe hover:text-ink transition"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="border-t border-line bg-cream px-5 py-4">
            <Link
              to="/admin"
              onClick={closeMenu}
              className="flex h-11 w-full items-center justify-center gap-2 bg-ink text-[11px] uppercase tracking-[0.16em] text-ivory hover:bg-espresso"
            >
              <User size={15} /> Admin Dashboard
            </Link>
          </div>
        </div>
      </dialog>
    </>
  )
}
