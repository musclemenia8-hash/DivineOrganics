import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Database, RefreshCw } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { fetchOrders, syncMasterCatalogueToFirestore } from '../../lib/storeService';
import { Order } from '../../types';
import { getProductPriceSummary } from '../../lib/validation';

export const AdminOverview: React.FC = () => {
  const { products, categories, reviews, usingSeedFallback, refreshData, showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    fetchOrders()
      .then((res) => setOrders(res))
      .catch(() => setOrders([]))
      .finally(() => setLoadingOrders(false));
  }, []);

  const handleSyncCatalogue = async () => {
    setSyncing(true);
    try {
      const res = await syncMasterCatalogueToFirestore();
      await refreshData(true);
      showToast(
        `Synced ${res.categoriesWritten} categories & ${res.productsWritten} official products to Firestore`
      );
    } catch {
      showToast('Failed to sync catalogue to Firestore', 'error');
    } finally {
      setSyncing(false);
    }
  };

  const activeProducts = products.filter((p) => p.status === 'active').length;
  const draftProducts = products.filter((p) => p.status === 'draft').length;
  const pricedProducts = products.filter((p) => getProductPriceSummary(p.variants).hasPrice).length;
  const pendingReviews = reviews.filter((r) => r.status === 'pending').length;
  const approvedReviews = reviews.filter((r) => r.status === 'approved').length;

  const stats = [
    { label: 'Total Products', value: products.length, note: `${activeProducts} active · ${draftProducts} draft` },
    { label: 'Categories', value: categories.length, note: `${categories.filter((c) => c.active).length} active` },
    { label: 'Pricing Configured', value: pricedProducts, note: `${products.length - pricedProducts} awaiting price` },
    { label: 'Orders Recorded', value: loadingOrders ? '—' : orders.length, note: 'WhatsApp checkout log' },
    { label: 'Approved Reviews', value: approvedReviews, note: `${pendingReviews} pending moderation` },
    { label: 'Best Sellers', value: products.filter((p) => p.isBestSeller).length, note: 'Homepage showcase' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Real-time operational metrics connected to Cloud Firestore.
          </p>
        </div>

        <button
          type="button"
          disabled={syncing}
          onClick={handleSyncCatalogue}
          className="self-start sm:self-auto px-4 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium inline-flex items-center gap-2 hover:bg-[#8C5630] disabled:opacity-50 transition-colors"
        >
          {syncing ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Database className="w-4 h-4" />}
          <span>
            {syncing
              ? 'Syncing to Firestore...'
              : usingSeedFallback
                ? `Initialize Official ${products.length}-Product Catalogue in Firestore`
                : 'Re-Sync Master Catalogue Baseline'}
          </span>
        </button>
      </div>

      {usingSeedFallback && (
        <div className="p-4 rounded-xl bg-[#ECD4C5] border border-[#263D2B]/20 text-sm text-[#263D2B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="font-medium">Firestore Catalogue Not Initialized Yet</p>
            <p className="text-xs text-[#263D2B]/75 mt-0.5">
              Click <strong>Initialize Official {products.length}-Product Catalogue in Firestore</strong> above to
              write all {categories.length} active categories, {products.length} SKU records from your Master Catalogue, verified INR
              pricing, and default settings directly into Cloud Firestore so edits persist immediately.
            </p>
          </div>
        </div>
      )}

      {/* Real Data KPI Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div
            key={s.label}
            className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-5"
          >
            <p className="text-xs text-[#F5E3D8]/75">{s.label}</p>
            <p className="mt-1.5 font-serif text-3xl text-[#F5E3D8] tabular-nums">{s.value}</p>
            <p className="mt-1 text-xs text-[#A66A3F] font-medium">{s.note}</p>
          </div>
        ))}
      </div>

      {/* Quick Operational Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-3">
          <h2 className="font-serif text-lg text-[#263D2B]">Catalogue, Pricing &amp; Media Workflow</h2>
          <p className="text-xs text-[#263D2B]/80 leading-relaxed">
            Manage verified product pricing, review flagged price-sheet conflicts with AI-assisted extraction,
            and configure the 4 Hero Videos, 4 Hero Images, 4 Kashmir Collage Squares, and Promotional Banner.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to="/admin/products"
              className="px-4 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
            >
              Manage Products &amp; Pricing
            </Link>
            <Link
              to="/admin/product-addition"
              className="px-4 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
            >
              AI Product-by-Product Addition
            </Link>
            <Link
              to="/admin/ai-upload"
              className="px-4 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
            >
              AI Batch Upload &amp; Kashmir Heritage
            </Link>
            <Link
              to="/admin/price-verification"
              className="px-4 py-2 rounded-lg bg-[#263D2B] text-[#F5E3D8] text-xs font-medium hover:bg-[#1D3021]"
            >
              AI Price Verification &amp; Audit
            </Link>
            <Link
              to="/admin/media"
              className="px-4 py-2 rounded-lg border border-[#263D2B]/30 text-[#263D2B] text-xs font-medium hover:bg-[#F5E3D8]"
            >
              Manage 4+4 Hero Media
            </Link>
          </div>
        </div>

        <div className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-3">
          <h2 className="font-serif text-lg text-[#263D2B]">Orders &amp; Customer Moderation</h2>
          <p className="text-xs text-[#263D2B]/80 leading-relaxed">
            Track incoming WhatsApp checkout requests, update fulfilment status, and review customer
            testimonials before they appear on the storefront.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to="/admin/orders"
              className="px-4 py-2 rounded-lg bg-[#263D2B] text-[#F5E3D8] text-xs font-medium hover:bg-[#1D3021]"
            >
              View Orders ({loadingOrders ? '…' : orders.length})
            </Link>
            <Link
              to="/admin/reviews"
              className="px-4 py-2 rounded-lg border border-[#263D2B]/30 text-[#263D2B] text-xs font-medium hover:bg-[#F5E3D8]"
            >
              Moderate Reviews ({pendingReviews} pending)
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
