import React from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { StoreProvider, useStore } from './context/StoreContext';
import { AnnouncementStrip } from './components/AnnouncementStrip';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { FloatingMobileNav } from './components/FloatingMobileNav';
import { CartDrawer } from './components/CartDrawer';
import { SearchModal } from './components/SearchModal';

import { HomePage } from './pages/HomePage';
import { ProductsPage } from './pages/ProductsPage';
import { CategoryPage } from './pages/CategoryPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { WishlistPage } from './pages/WishlistPage';
import { MyOrdersPage } from './pages/MyOrdersPage';
import { SpinAndWinPage } from './pages/SpinAndWinPage';
import { ContactPage, FaqPage, PolicyDocPage } from './pages/InfoPages';

import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOverview } from './pages/admin/AdminOverview';
import { AdminProducts } from './pages/admin/AdminProducts';
import { AdminBulkImport } from './pages/admin/AdminBulkImport';
import { AdminCategories } from './pages/admin/AdminCategories';
import { AdminMedia } from './pages/admin/AdminMedia';
import { AdminOrders } from './pages/admin/AdminOrders';
import { AdminReviews } from './pages/admin/AdminReviews';
import { AdminSpinAndCoupons } from './pages/admin/AdminSpinAndCoupons';
import { AdminSettings } from './pages/admin/AdminSettings';
import { AdminPriceVerification } from './pages/admin/AdminPriceVerification';
import { AdminAiCatalogueUpload } from './pages/admin/AdminAiCatalogueUpload';
import { AdminProductAddition } from './pages/admin/AdminProductAddition';

const ToastBanner: React.FC = () => {
  const { toast } = useStore();
  if (!toast) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-16 right-4 z-50 max-w-sm px-4 py-3 rounded-lg shadow-lg text-xs sm:text-sm font-medium border ${
        toast.tone === 'error'
          ? 'bg-[#A66A3F] text-[#F5E3D8] border-[#263D2B]'
          : 'bg-[#263D2B] text-[#F5E3D8] border-[#A66A3F]'
      }`}
    >
      {toast.text}
    </div>
  );
};

const StorefrontLayout: React.FC = () => {
  return (
    <div className="min-h-screen flex flex-col bg-[#F5E3D8] text-[#263D2B]">
      {/* Section 01 — Thin Top Announcement Marquee */}
      <AnnouncementStrip />

      {/* Section 02 — Main Navigation Bar (Nut Brown #A66A3F) */}
      <Navbar />

      {/* Routed Storefront Content */}
      <div className="flex-1 bg-[#F5E3D8]">
        <Outlet />
      </div>

      {/* Section 12 — Comprehensive Footer (Forest Green #263D2B) */}
      <Footer />

      {/* Floating Mobile Bottom Navigation with My Orders */}
      <FloatingMobileNav />

      {/* Global Overlays */}
      <CartDrawer />
      <SearchModal />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Storefront Routes */}
            <Route element={<StorefrontLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/products" element={<ProductsPage />} />
              <Route path="/products/:slug" element={<ProductDetailPage />} />
              <Route path="/categories/:slug" element={<CategoryPage />} />
              <Route path="/best-sellers" element={<ProductsPage onlyBestSellers />} />
              <Route path="/wishlist" element={<WishlistPage />} />
              <Route path="/my-orders" element={<MyOrdersPage />} />
              <Route path="/cart" element={<CartPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/spin-and-win" element={<SpinAndWinPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/faq" element={<FaqPage />} />
              <Route
                path="/about"
                element={
                  <PolicyDocPage
                    title="About DIVINE ORGANICS"
                    subtitle="Kashmir-inspired natural selections curated with care."
                    policyKey="aboutUs"
                  />
                }
              />
              <Route
                path="/policies/privacy-policy"
                element={
                  <PolicyDocPage
                    title="Privacy Policy"
                    subtitle="How Divine Organics handles customer order and contact information."
                    policyKey="privacyPolicy"
                  />
                }
              />
              <Route
                path="/policies/shipping-policy"
                element={
                  <PolicyDocPage
                    title="Shipping Policy"
                    subtitle="Pan India delivery & protective packaging guidelines."
                    policyKey="shippingPolicy"
                  />
                }
              />
              <Route
                path="/policies/returns-refunds"
                element={
                  <PolicyDocPage
                    title="Returns & Refund Policy"
                    subtitle="Order assistance and perishable goods guidelines."
                    policyKey="returnsRefundPolicy"
                  />
                }
              />
              <Route
                path="/terms-and-conditions"
                element={
                  <PolicyDocPage
                    title="Terms & Conditions"
                    subtitle="Terms governing browsing and WhatsApp orders with Divine Organics."
                    policyKey="termsAndConditions"
                  />
                }
              />
            </Route>

            {/* Protected Admin Dashboard Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="products" element={<AdminProducts />} />
              <Route path="product-addition" element={<AdminProductAddition />} />
              <Route path="ai-upload" element={<AdminAiCatalogueUpload />} />
              <Route path="price-verification" element={<AdminPriceVerification />} />
              <Route path="bulk-import" element={<AdminBulkImport />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="media" element={<AdminMedia />} />
              <Route path="orders" element={<AdminOrders />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="spin-coupons" element={<AdminSpinAndCoupons />} />
              <Route path="settings" element={<AdminSettings />} />
            </Route>

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastBanner />
        </BrowserRouter>
      </StoreProvider>
    </ErrorBoundary>
  );
}
