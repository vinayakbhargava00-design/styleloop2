import { Heart, Home, LayoutGrid, Sparkles, User } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useStore } from '../context/StoreContext'

const CATEGORY_PATHS = new Set([
  '/shop',
  '/men',
  '/women',
  '/traditional',
  '/sneakers',
  '/accessories',
  '/festive',
  '/deals',
  '/new-arrivals',
  '/trending',
])

export function MobileBottomNav() {
  const { pathname } = useLocation()
  const { wishlist } = useStore()

  // Keep admin workspace distraction-free without storefront bottom bar
  if (pathname.startsWith('/admin')) return null

  const items = [
    {
      label: 'Home',
      to: '/',
      icon: Home,
      active: pathname === '/',
    },
    {
      label: 'Categories',
      to: '/shop',
      icon: LayoutGrid,
      active: CATEGORY_PATHS.has(pathname),
    },
    {
      label: 'Try-On',
      to: '/try-on',
      icon: Sparkles,
      active: pathname.startsWith('/try-on'),
    },
    {
      label: 'Wishlist',
      to: '/wishlist',
      icon: Heart,
      active: pathname === '/wishlist',
      badge: wishlist.length,
    },
    {
      label: 'Profile',
      to: '/admin',
      icon: User,
      active: pathname.startsWith('/admin'),
    },
  ]

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-ivory/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md shadow-[0_-4px_20px_rgba(23,23,23,0.06)] lg:hidden"
    >
      <ul className="grid grid-cols-5">
        {items.map(({ label, to, icon: Icon, active, badge }) => (
          <li key={to}>
            <Link
              to={to}
              aria-current={active ? 'page' : undefined}
              className={`relative flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] tracking-[0.06em] transition-colors ${
                active ? 'font-medium text-ink' : 'text-taupe hover:text-ink'
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 h-[2px] w-7 rounded-full bg-burgundy"
                />
              )}
              <span className="relative">
                <Icon size={18} strokeWidth={active ? 2.2 : 1.75} />
                {badge !== undefined && badge > 0 && (
                  <span className="absolute -right-2 -top-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-burgundy px-1 text-[8px] font-semibold text-ivory">
                    {badge}
                  </span>
                )}
              </span>
              <span>{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
