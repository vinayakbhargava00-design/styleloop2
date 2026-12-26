import { useEffect } from 'react'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Footer } from './components/Footer'
import { Header } from './components/Header'
import { MobileBottomNav } from './components/MobileBottomNav'
import { ToastRegion } from './components/Toast'
import { StoreProvider } from './context/StoreContext'
import { AdminLoginPage } from './pages/admin/AdminLoginPage'
import { AdminPage } from './pages/admin/AdminPage'
import { ResetPasswordPage } from './pages/admin/ResetPasswordPage'
import { HomePage } from './pages/HomePage'
import { ProductDetailPage } from './pages/ProductDetailPage'
import {
  AccessoriesPage,
  BestDealsPage,
  FestivePage,
  MenPage,
  NewArrivalsPage,
  SearchPage,
  ShopPage,
  SneakersPage,
  TraditionalPage,
  TrendingPage,
  WishlistPage,
  WomenPage,
} from './pages/SectionPages'
import {
  AboutPage,
  AffiliateDisclosurePage,
  ContactPage,
  HelpSupportPage,
  PrivacyPage,
  ReviewsHubPage,
  TermsPage,
} from './pages/StaticPages'
import { TryOnPage } from './pages/TryOnPage'

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [pathname])
  return null
}

function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-cream text-ink">
      <ScrollToTop />
      <Header />
      <div className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/men" element={<MenPage />} />
          <Route path="/women" element={<WomenPage />} />
          <Route path="/traditional" element={<TraditionalPage />} />
          <Route path="/sneakers" element={<SneakersPage />} />
          <Route path="/accessories" element={<AccessoriesPage />} />
          <Route path="/festive" element={<FestivePage />} />
          <Route path="/new-arrivals" element={<NewArrivalsPage />} />
          <Route path="/trending" element={<TrendingPage />} />
          <Route path="/deals" element={<BestDealsPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route path="/product/:id" element={<ProductDetailPage />} />
          <Route path="/try-on" element={<TryOnPage />} />
          <Route path="/try-on/:id" element={<TryOnPage />} />
          <Route path="/reviews" element={<ReviewsHubPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/affiliate" element={<AffiliateDisclosurePage />} />
          <Route path="/support" element={<HelpSupportPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/reset-password" element={<ResetPasswordPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <Footer />
      <MobileBottomNav />
      <ToastRegion />
    </div>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <AppLayout />
    </StoreProvider>
  )
}
