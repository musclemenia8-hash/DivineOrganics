import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  ArrowLeft,
  BadgeCheck,
  FolderTree,
  Gift,
  Image,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Package,
  Settings,
  ShieldAlert,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { BrandLogo } from '../../components/BrandLogo';

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/admin/products', label: 'Products', icon: Package },
  { to: '/admin/product-addition', label: 'AI Product Addition', icon: ShieldCheck },
  { to: '/admin/ai-upload', label: 'AI Upload & Heritage', icon: Sparkles },
  { to: '/admin/price-verification', label: 'Price Verification', icon: BadgeCheck },
  { to: '/admin/bulk-import', label: 'Bulk CSV Import', icon: Upload },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree },
  { to: '/admin/media', label: 'Media Slots (4+4)', icon: Image },
  { to: '/admin/orders', label: 'Orders', icon: ShoppingCart },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/admin/spin-coupons', label: 'Spin & Coupons', icon: Gift },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings },
];

export const AdminLayout: React.FC = () => {
  const { user, authReady, isAdmin, storefront, signInWithGoogle, logout, refreshData } = useStore();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [authError, setAuthError] = useState('');
  const [signingIn, setSigningIn] = useState(false);

  useEffect(() => {
    document.title = 'Admin Dashboard | DIVINE ORGANICS';
  }, []);

  useEffect(() => {
    if (isAdmin) {
      void refreshData(true);
    }
  }, [isAdmin, refreshData]);

  const handleLogin = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Unable to complete Google sign-in right now.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F5E3D8] flex items-center justify-center p-6">
        <p className="text-sm text-[#263D2B]">Verifying Firebase session...</p>
      </div>
    );
  }

  // Gate 1: Not signed in
  if (!user) {
    return (
      <div className="min-h-screen bg-[#F5E3D8] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#263D2B] text-[#F5E3D8] rounded-2xl p-7 sm:p-9 space-y-6">
          <div>
            <div className="mb-3.5">
              <BrandLogo
                logoUrl={storefront.logoUrl}
                brandName={storefront.brandName || 'DIVINE ORGANICS'}
                variant="admin"
              />
            </div>
            <p className="font-mono text-[11px] tracking-[0.12em] text-[#A66A3F]">
              PROTECTED ADMIN PORTAL
            </p>
            <h1 className="mt-1.5 font-serif text-2xl sm:text-3xl text-[#F5E3D8]">
              DIVINE ORGANICS
            </h1>
            <p className="mt-2 text-sm text-[#F5E3D8]/80 leading-relaxed">
              Sign in with an authorized Google administrator account to manage products, price
              verification, SKUs, media slots, orders, reviews, and storefront settings.
            </p>
          </div>

          {authError && (
            <div className="p-3 rounded-lg bg-[#A66A3F]/25 border border-[#A66A3F] text-xs text-[#F5E3D8]">
              {authError}
            </div>
          )}

          <button
            type="button"
            disabled={signingIn}
            onClick={handleLogin}
            className="w-full py-3 px-5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>

          <p className="text-xs text-[#F5E3D8]/75 leading-relaxed">
            Authorized administrator access is enforced by Firebase Authentication and Firestore
            Security Rules (business account: <span className="font-mono">divineorganics062@gmail.com</span>).
          </p>

          <div className="pt-2 border-t border-[#F5E3D8]/15">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#F5E3D8] hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Storefront</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Gate 2: Signed in, but NOT an authorized admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F5E3D8] flex items-center justify-center p-5">
        <div className="w-full max-w-md bg-[#263D2B] text-[#F5E3D8] rounded-2xl p-7 sm:p-9 space-y-5 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#A66A3F] text-[#F5E3D8] flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="font-serif text-2xl text-[#F5E3D8]">Access Restricted</h1>
          <p className="text-sm text-[#F5E3D8]/80 leading-relaxed">
            Signed in as <span className="font-mono text-[#F5E3D8]">{user.email}</span>, which is
            not authorized for Divine Organics administration.
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
            <button
              type="button"
              onClick={logout}
              className="flex-1 py-2.5 px-4 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold"
            >
              Switch Account
            </button>
            <Link
              to="/"
              className="flex-1 py-2.5 px-4 rounded-lg border border-[#F5E3D8]/35 text-[#F5E3D8] text-sm font-medium hover:bg-[#F5E3D8]/10"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const navContent = (
    <div className="flex flex-col h-full">
      <div className="px-4 min-h-[74px] py-2 bg-[#A66A3F] text-[#F5E3D8] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <BrandLogo
            logoUrl={storefront.logoUrl}
            brandName={storefront.brandName || 'DIVINE ORGANICS'}
            variant="admin-sidebar"
            onNavigate={() => setSidebarOpen(false)}
          />
          <span className="text-[10px] font-mono uppercase tracking-wider text-[#F5E3D8]/90 shrink-0">
            Admin
          </span>
        </div>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close admin sidebar"
          className="lg:hidden p-1.5 text-[#F5E3D8] hover:bg-[#8C5630] rounded"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {ADMIN_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm transition-colors ${
                  isActive
                    ? 'bg-[#A66A3F] text-[#F5E3D8] font-semibold'
                    : 'text-[#F5E3D8]/85 hover:bg-[#F5E3D8]/10 hover:text-[#F5E3D8]'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-[#F5E3D8]/15 space-y-2.5 text-xs">
        <p className="text-[#F5E3D8]/75 truncate">{user.email}</p>
        <div className="flex items-center gap-2">
          <Link
            to="/"
            className="flex-1 py-2 px-3 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] font-medium text-center transition-colors"
          >
            Storefront
          </Link>
          <button
            type="button"
            onClick={logout}
            className="py-2 px-3 rounded-lg border border-[#F5E3D8]/30 text-[#F5E3D8] hover:bg-[#F5E3D8]/10 inline-flex items-center gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F5E3D8] text-[#263D2B] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 bg-[#263D2B] text-[#F5E3D8] sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#263D2B]/55"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-64 h-full bg-[#263D2B] text-[#F5E3D8] shadow-xl">
            {navContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 bg-[#A66A3F] text-[#F5E3D8] flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open admin menu"
            className="p-2 -ml-2 text-[#F5E3D8]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif text-base font-semibold text-[#F5E3D8]">
            DIVINE ORGANICS Admin
          </span>
          <Link to="/" className="text-xs font-semibold text-[#F5E3D8] underline">
            Store
          </Link>
        </header>

        <main className="flex-1 p-4 sm:p-7 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
