import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ClipboardList,
  LogIn,
  LogOut,
  MessageCircle,
  Package,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { fetchUserOrders } from '../lib/storeService';
import { formatInr } from '../lib/validation';
import { buildWhatsAppUrl } from '../lib/whatsapp';
import { Order, OrderStatus } from '../types';

export const LOCAL_RECENT_ORDERS_KEY = 'divine_organics_recent_orders_v1';

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_whatsapp: 'Pending WhatsApp Confirmation',
  confirmed: 'Confirmed',
  packed: 'Packed',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};

function formatOrderDate(val: unknown): string {
  if (!val) return 'Recent order';
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    return new Date(Number((val as { seconds: number }).seconds) * 1000).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  const parsed = Date.parse(String(val));
  if (Number.isNaN(parsed)) return 'Recent order';
  return new Date(parsed).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function readLocalRecentOrders(): Order[] {
  try {
    const raw = localStorage.getItem(LOCAL_RECENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

export const MyOrdersPage: React.FC = () => {
  const { user, authReady, signInWithGoogle, logout, storefront, showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [localOrders, setLocalOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const loadOrders = async (uid: string) => {
    setLoading(true);
    try {
      const list = await fetchUserOrders(uid);
      setOrders(list);
    } catch {
      showToast('Could not load your orders right now. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLocalOrders(readLocalRecentOrders());
  }, []);

  useEffect(() => {
    if (user && user.emailVerified) {
      void loadOrders(user.uid);
    } else {
      setOrders([]);
    }
  }, [user]);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
      showToast('Signed in. Loading your order history.');
    } catch {
      showToast('Sign-in cancelled or blocked. Please try again.', 'error');
    } finally {
      setSigningIn(false);
    }
  };

  const renderOrderCard = (order: Order, isLocalReceipt = false) => {
    const supportMsg = `Hello DIVINE ORGANICS, I would like an update on my order ${order.orderNumber}.`;
    const waUrl = buildWhatsAppUrl(storefront.whatsappNumber, supportMsg);

    return (
      <article
        key={order.id || order.orderNumber}
        className="rounded-xl overflow-hidden border border-[#263D2B]/20 bg-[#263D2B] text-[#F5E3D8] shadow-xs"
      >
        {/* Top Summary Strip */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#F5E3D8]/15 flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono text-xs sm:text-sm font-semibold text-[#F5E3D8]">
              {order.orderNumber}
            </p>
            <p className="text-[11px] text-[#F5E3D8]/70 mt-0.5">
              Placed on {formatOrderDate(order.createdAt)}
              {isLocalReceipt ? ' · Saved on this device' : ''}
            </p>
          </div>
          <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-[#A66A3F] text-[#F5E3D8] text-[11px] font-semibold">
            {STATUS_LABELS[order.status] || order.status}
          </span>
        </div>

        {/* Ordered Items */}
        <div className="px-4 sm:px-5 py-4 space-y-2.5">
          {(order.items || []).map((item, idx) => (
            <div
              key={`${order.orderNumber}-${item.sku}-${idx}`}
              className="flex items-start justify-between gap-3 text-xs sm:text-sm border-b border-[#F5E3D8]/10 pb-2.5 last:border-b-0 last:pb-0"
            >
              <div className="min-w-0">
                <p className="font-medium text-[#F5E3D8]">{item.productName}</p>
                <p className="text-[11px] text-[#F5E3D8]/70 mt-0.5">
                  <span className="font-mono">{item.sku}</span> · {item.weight} · Qty {item.quantity}
                </p>
              </div>
              <p className="font-semibold text-[#F5E3D8] tabular-nums shrink-0">
                {item.lineTotal !== null ? formatInr(item.lineTotal) : 'Price on request'}
              </p>
            </div>
          ))}
        </div>

        {/* Footer Totals & WhatsApp Support */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#1D3021] border-t border-[#F5E3D8]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-[#F5E3D8]/80 space-y-0.5">
            <p>
              Deliver to: <span className="text-[#F5E3D8] font-medium">{order.customerName}</span>,{' '}
              {order.city}, {order.state} – {order.pinCode}
            </p>
            <p className="text-xs text-[#F5E3D8]/75">
              Payment:{' '}
              {order.paymentMethod === 'cod'
                ? `Cash on Delivery (incl. ${formatInr(order.codFee ?? 100)} COD fee)`
                : 'Online / Prepaid'}
            </p>
            <p className="text-sm font-semibold text-[#F5E3D8] tabular-nums">
              Total: {order.total > 0 ? formatInr(order.total) : 'Confirmed on WhatsApp'}
              {order.discountAmount && order.discountAmount > 0
                ? ` (Saved ${formatInr(order.discountAmount)})`
                : ''}
            </p>
          </div>

          <a
            href={waUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            <span>WhatsApp Order Support</span>
          </a>
        </div>
      </article>
    );
  };

  return (
    <main className="w-full min-h-[70vh] bg-[#F5E3D8] text-[#263D2B] pb-mobile-nav">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[#263D2B]/15">
          <div>
            <p className="text-xs uppercase tracking-[0.14em] text-[#A66A3F] font-semibold">
              Order History
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#263D2B] mt-1">
              My Orders
            </h1>
            <p className="text-sm text-[#263D2B]/75 mt-1">
              View your previous DIVINE ORGANICS orders synced securely from your account.
            </p>
          </div>

          {user && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => void loadOrders(user.uid)}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#263D2B]/30 text-[#263D2B] text-xs font-medium hover:bg-[#ECD4C5] transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={() => void logout()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#263D2B] text-[#F5E3D8] text-xs font-medium hover:bg-[#1D3021] transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {/* Auth & Firestore Order History State */}
        {!authReady ? (
          <div className="py-16 text-center text-sm text-[#263D2B]/75">
            Checking your account...
          </div>
        ) : !user ? (
          <div className="mt-8 space-y-8">
            <div className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-6 sm:p-8 border border-[#263D2B]/20 text-center max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-full bg-[#A66A3F] text-[#F5E3D8] flex items-center justify-center mx-auto mb-4">
                <ClipboardList className="w-6 h-6" />
              </div>
              <h2 className="font-serif text-xl sm:text-2xl text-[#F5E3D8]">
                Sign in to view your synced order history
              </h2>
              <p className="text-xs sm:text-sm text-[#F5E3D8]/80 mt-2 leading-relaxed">
                Sign in with your Google account to automatically retrieve all previous orders
                placed while signed in on DIVINE ORGANICS.
              </p>
              <button
                type="button"
                disabled={signingIn}
                onClick={() => void handleSignIn()}
                className="mt-5 inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold transition-colors disabled:opacity-60"
              >
                <LogIn className="w-4 h-4" />
                <span>{signingIn ? 'Signing in...' : 'Sign in with Google'}</span>
              </button>
            </div>

            {localOrders.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-serif text-lg text-[#263D2B]">
                  Recent Guest Orders on This Device ({localOrders.length})
                </h3>
                <div className="space-y-4">
                  {localOrders.map((ord) => renderOrderCard(ord, true))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <div className="rounded-lg bg-[#ECD4C5] border border-[#263D2B]/15 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#263D2B]">
              <span>
                Signed in as <strong className="font-semibold">{user.email}</strong>
              </span>
              <span className="font-mono">{orders.length} order(s) found</span>
            </div>

            {loading ? (
              <div className="py-14 text-center text-sm text-[#263D2B]/75">
                Fetching your orders from DIVINE ORGANICS...
              </div>
            ) : orders.length === 0 ? (
              <div className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-8 sm:p-10 text-center max-w-xl mx-auto">
                <Package className="w-10 h-10 text-[#A66A3F] mx-auto mb-3" />
                <h2 className="font-serif text-xl text-[#F5E3D8]">No orders placed yet</h2>
                <p className="text-xs sm:text-sm text-[#F5E3D8]/80 mt-2">
                  Once you confirm an order through checkout while signed in, it will appear here
                  with live status updates.
                </p>
                <Link
                  to="/products"
                  className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold transition-colors"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>Explore Products</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {orders.map((order) => renderOrderCard(order, false))}
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
};
