import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ClipboardList, Grid2X2, Home, Search, ShoppingBag } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const FloatingMobileNav: React.FC = () => {
  const { cartCount, setSearchOpen, setCartOpen } = useStore();
  const location = useLocation();

  // Hide on admin routes or checkout so forms remain completely unobstructed
  if (location.pathname.startsWith('/admin') || location.pathname === '/checkout') {
    return null;
  }

  const isHome = location.pathname === '/';
  const isProducts = location.pathname === '/products';
  const isMyOrders = location.pathname === '/my-orders';

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed inset-x-3 z-[60] pointer-events-none"
      style={{ bottom: 'calc(54px + env(safe-area-inset-bottom, 0px))' }}
    >
      <div className="pointer-events-auto max-w-md mx-auto bg-[#263D2B] text-[#F5E3D8] rounded-2xl border border-[#A66A3F]/55 shadow-xl px-1.5 py-1.5 grid grid-cols-5 gap-0.5">
        <Link
          to="/"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl text-[12px] leading-tight font-medium transition-colors ${
            isHome ? 'bg-[#A66A3F] text-[#F5E3D8]' : 'text-[#F5E3D8]/90 hover:text-[#F5E3D8]'
          }`}
        >
          <Home className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={1.8} />
          <span className="truncate max-w-full">Home</span>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          className="flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl text-[12px] leading-tight font-medium text-[#F5E3D8]/90 hover:text-[#F5E3D8] transition-colors"
        >
          <Search className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={1.8} />
          <span className="truncate max-w-full">Search</span>
        </button>

        <Link
          to="/products"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl text-[12px] leading-tight font-medium transition-colors ${
            isProducts ? 'bg-[#A66A3F] text-[#F5E3D8]' : 'text-[#F5E3D8]/90 hover:text-[#F5E3D8]'
          }`}
        >
          <Grid2X2 className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={1.8} />
          <span className="truncate max-w-full">Products</span>
        </Link>

        <Link
          to="/my-orders"
          className={`flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl text-[12px] leading-tight font-medium transition-colors ${
            isMyOrders ? 'bg-[#A66A3F] text-[#F5E3D8]' : 'text-[#F5E3D8]/90 hover:text-[#F5E3D8]'
          }`}
        >
          <ClipboardList className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={1.8} />
          <span className="truncate max-w-full">Orders</span>
        </Link>

        <button
          type="button"
          onClick={() => setCartOpen(true)}
          className="relative flex flex-col items-center justify-center py-1.5 px-0.5 rounded-xl text-[12px] leading-tight font-medium text-[#F5E3D8]/90 hover:text-[#F5E3D8] transition-colors"
        >
          <div className="relative">
            <ShoppingBag className="w-4 h-4 mb-0.5 shrink-0" strokeWidth={1.8} />
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#A66A3F] text-[#F5E3D8] text-[11px] font-semibold tabular-nums flex items-center justify-center">
                {cartCount}
              </span>
            )}
          </div>
          <span className="truncate max-w-full">Cart</span>
        </button>
      </div>
    </nav>
  );
};
