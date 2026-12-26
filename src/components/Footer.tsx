import { Link } from 'react-router-dom'
import { BrandLogoMark } from './BrandLogo'

const CURRENT_YEAR = new Date().getFullYear()

export function Footer() {
  return (
    <footer className="bg-ink text-ivory">
      <div className="mx-auto grid max-w-[1320px] grid-cols-1 gap-12 px-6 py-16 sm:grid-cols-2 lg:grid-cols-4 lg:px-10">
        <div>
          <Link to="/" className="inline-flex items-center gap-2.5 leading-none group">
            <BrandLogoMark className="h-8 w-8 transition-transform duration-300 group-hover:scale-105" />
            <span>
              <span className="block font-display text-3xl tracking-[0.12em] text-ivory">
                STYLELOOP
              </span>
              <span className="mt-1.5 block text-[8px] uppercase tracking-[0.34em] text-champagne/80">
                Discover Your Loop
              </span>
            </span>
          </Link>
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-ivory/65">
            An independent fashion discovery platform curating contemporary western wear,
            heirloom Indian ethnic silhouettes, sneakers, and accessories across trusted retailers.
          </p>
        </div>

        <div>
          <h3 className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne">
            Shop Sections
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
            <li><Link to="/men" className="hover:text-ivory transition">Men</Link></li>
            <li><Link to="/women" className="hover:text-ivory transition">Women</Link></li>
            <li><Link to="/traditional" className="hover:text-ivory transition">Traditional Wear</Link></li>
            <li><Link to="/sneakers" className="hover:text-ivory transition">Sneakers</Link></li>
            <li><Link to="/accessories" className="hover:text-ivory transition">Accessories</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne">
            Curated Edits
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
            <li><Link to="/festive" className="hover:text-ivory transition">Festive Offers</Link></li>
            <li><Link to="/new-arrivals" className="hover:text-ivory transition">New Arrivals</Link></li>
            <li><Link to="/trending" className="hover:text-ivory transition">Trending Products</Link></li>
            <li><Link to="/deals" className="hover:text-ivory transition">Best Deals</Link></li>
            <li><Link to="/try-on" className="hover:text-ivory transition">Prompt Try-On Studio</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[10px] font-medium uppercase tracking-[0.22em] text-champagne">
            Platform &amp; Trust
          </h3>
          <ul className="mt-4 space-y-2.5 text-sm text-ivory/75">
            <li><Link to="/reviews" className="hover:text-ivory transition">Reviews Policy</Link></li>
            <li><Link to="/about" className="hover:text-ivory transition">About StyleLoop</Link></li>
            <li><Link to="/contact" className="hover:text-ivory transition">Contact</Link></li>
            <li><Link to="/privacy" className="hover:text-ivory transition">Privacy Policy</Link></li>
            <li><Link to="/affiliate" className="hover:text-ivory transition">Affiliate Disclosure</Link></li>
            <li><Link to="/admin" className="hover:text-champagne transition">Admin Console</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-ivory/10 px-6 py-5 lg:px-10">
        <div className="mx-auto flex max-w-[1320px] flex-col items-start justify-between gap-2 text-[11px] text-ivory/50 sm:flex-row sm:items-center">
          <p>© {CURRENT_YEAR} StyleLoop · Independent Fashion Discovery Platform</p>
          <p>Discounts are labeled &ldquo;Verified&rdquo; only after live retailer confirmation. No fake reviews.</p>
        </div>
      </div>
    </footer>
  )
}
