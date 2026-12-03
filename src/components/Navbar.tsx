import React, { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Heart, Menu, Search, ShoppingBag, Sparkles, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BrandLogo } from './BrandLogo';

const DRAWER_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'All Products', to: '/products' },
  { label: 'Shop by Category', to: '/#shop-by-category' },
  { label: 'Best Sellers', to: '/best-sellers' },
  { label: 'My Orders', to: '/my-orders' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'FAQs', to: '/faq' },
  { label: 'Shipping & Policies', to: '/policies/shipping-policy' },
  { label: 'Privacy Policy', to: '/policies/privacy-policy' },
  { label: 'Returns & Refunds', to: '/policies/returns-refunds' },
  { label: 'Terms & Conditions', to: '/terms-and-conditions' },
];

export const Navbar: React.FC = () => {
  const {
    storefront,
    isAdmin,
    cartCount,
    wishlistIds,
    menuOpen,
    setMenuOpen,
    setSearchOpen,
    setCartOpen,
  } = useStore();
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname, location.hash, setMenuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen, setMenuOpen]);

  return (
    <>
      {/* Mandatory Nut Brown (#A66A3F) Navigation Bar with crisp Cream (#F5E3D8) icons and typography */}
      <header className="sticky top-0 z-40 w-full bg-[#A66A3F] text-[#F5E3D8] border-b border-[#263D2B]/20 shadow-xs">
        <div className="max-w-7xl mx-auto px-3.5 sm:px-6 min-h-[68px] sm:min-h-[78px] py-1.5 flex items-center justify-between gap-2 sm:gap-4">
          {/* Left group: 1. Hamburger menu icon -> 2. Brand logo & tagline (clickable to homepage) -> 3. Brand name */}
          <div className="flex items-center gap-2 sm:gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open navigation menu"
              className="w-10 h-10 -ml-1.5 flex items-center justify-center rounded-lg text-[#F5E3D8] hover:bg-[#8C5630] transition-colors shrink-0"
            >
              <Menu className="w-5 h-5" strokeWidth={1.8} />
            </button>

            <BrandLogo
              logoUrl={storefront.logoUrl}
              brandName={storefront.brandName || 'DIVINE ORGANICS'}
              variant="navbar"
              showBrandWord
            />
          </div>

          {/* Right group: 4. Wishlist/heart -> 5. Search -> 6. Shopping bag/cart */}
          <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
            <Link
              to="/wishlist"
              aria-label={`Wishlist (${wishlistIds.length} saved)`}
              className="relative w-10 h-10 flex items-center justify-center rounded-lg text-[#F5E3D8] hover:bg-[#8C5630] transition-colors"
            >
              <Heart className="w-[19px] h-[19px]" strokeWidth={1.8} />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#263D2B] text-[#F5E3D8] text-[10px] font-medium tabular-nums flex items-center justify-center">
                  {wishlistIds.length}
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products and SKUs"
              className="w-10 h-10 flex items-center justify-center rounded-lg text-[#F5E3D8] hover:bg-[#8C5630] transition-colors"
            >
              <Search className="w-[19px] h-[19px]" strokeWidth={1.8} />
            </button>

            <button
              type="button"
              onClick={() => setCartOpen(true)}
              aria-label={`Shopping bag (${cartCount} items)`}
              className="relative w-10 h-10 flex items-center justify-center rounded-lg text-[#F5E3D8] hover:bg-[#8C5630] transition-colors"
            >
              <ShoppingBag className="w-[19px] h-[19px]" strokeWidth={1.8} />
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#263D2B] text-[#F5E3D8] text-[10px] font-medium tabular-nums flex items-center justify-center">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Height Smooth Side Drawer */}
      {menuOpen && (
        <div
          className="fixed inset-0 z-[70] flex"
          role="dialog"
          aria-modal="true"
          aria-label="Site navigation"
        >
          <div
            className="fixed inset-0 bg-[#263D2B]/55 backdrop-blur-[2px] transition-opacity"
            onClick={() => setMenuOpen(false)}
          />
          <aside className="relative z-10 w-[84vw] max-w-xs sm:max-w-sm h-full bg-[#F5E3D8] border-r border-[#263D2B]/20 flex flex-col shadow-xl">
            <div className="px-4 min-h-[74px] py-2 bg-[#A66A3F] text-[#F5E3D8] flex items-center justify-between gap-2">
              <BrandLogo
                logoUrl={storefront.logoUrl}
                brandName={storefront.brandName || 'DIVINE ORGANICS'}
                variant="drawer"
                onNavigate={() => setMenuOpen(false)}
              />
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
                className="w-9 h-9 flex items-center justify-center rounded-lg text-[#F5E3D8] hover:bg-[#8C5630] shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-0.5">
              {/* Featured Luxury Spin & Win Entry inside Three-Line Menu */}
              <Link
                to="/spin-and-win"
                onClick={() => setMenuOpen(false)}
                className="mb-3 flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl bg-[#263D2B] text-[#F5E3D8] border border-[#D4AF6A]/65 hover:bg-[#1D3021] transition-colors shadow-sm"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-8 h-8 rounded-full bg-[#A66A3F] border border-[#E8C987]/70 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4 text-[#F5E3D8]" />
                  </span>
                  <div className="min-w-0">
                    <span className="block font-serif text-sm font-semibold text-[#F5E3D8] leading-tight">
                      Spin &amp; Win
                    </span>
                    <span className="block text-[11px] text-[#E8C987] leading-tight mt-0.5">
                      Unlock Guest Privilege Coupon
                    </span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-[#E8C987] uppercase tracking-wider shrink-0">
                  Open
                </span>
              </Link>

              {DRAWER_LINKS.map((item) => {
                const isMyOrders = item.to === '/my-orders';
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMenuOpen(false)}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-colors ${
                      isMyOrders
                        ? 'text-[#263D2B] font-semibold hover:bg-[#ECD4C5]'
                        : 'text-[#263D2B] hover:bg-[#ECD4C5]'
                    }`}
                  >
                    <span>{item.label}</span>
                    {isMyOrders && (
                      <span className="text-xs text-[#A66A3F] font-medium">History</span>
                    )}
                  </Link>
                );
              })}

              {isAdmin && (
                <Link
                  to="/admin"
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between px-3 py-2.5 mt-4 border-t border-[#263D2B]/15 pt-4 rounded-lg text-sm text-[#A66A3F] font-semibold hover:bg-[#ECD4C5] transition-colors"
                >
                  <span>Admin Dashboard</span>
                </Link>
              )}
            </nav>

            <div className="px-5 py-4 border-t border-[#263D2B]/15 bg-[#263D2B] text-xs text-[#F5E3D8]/85 space-y-1">
              <p className="font-medium text-[#F5E3D8]">{storefront.businessMobile}</p>
              <p>{storefront.businessEmail}</p>
            </div>
          </aside>
        </div>
      )}
    </>
  );
};
