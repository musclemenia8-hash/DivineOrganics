import React, { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { fetchOrders, updateOrderStatus } from '../../lib/storeService';
import { formatINR } from '../../lib/validation';
import { normalizeWhatsAppDigits } from '../../lib/whatsapp';
import { Order, OrderStatus } from '../../types';

const STATUS_OPTIONS: { value: OrderStatus; label: string }[] = [
  { value: 'pending_whatsapp', label: 'Pending WhatsApp Confirmation' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'packed', label: 'Packed' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export const AdminOrders: React.FC = () => {
  const { showToast } = useStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const loadOrders = async () => {
    setLoading(true);
    try {
      const data = await fetchOrders();
      setOrders(data);
    } catch {
      setOrders([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOrders();
  }, []);

  const handleStatusChange = async (orderId: string, nextStatus: OrderStatus) => {
    try {
      await updateOrderStatus(orderId, nextStatus);
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: nextStatus } : o))
      );
      showToast(`Order status updated to ${nextStatus.replace('_', ' ')}`);
    } catch {
      showToast('Failed to update order status.', 'error');
    }
  };

  const filtered = orders.filter((o) => statusFilter === 'all' || o.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Orders Management</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Review customer WhatsApp checkout requests and update fulfilment status. Payment is verified manually outside the storefront.
          </p>
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3.5 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
        >
          <option value="all">All Statuses ({orders.length})</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="text-sm text-[#263D2B]/75">Loading orders...</p>
      ) : filtered.length === 0 ? (
        <div className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-10 text-center">
          <p className="font-serif text-xl text-[#F5E3D8]">No orders recorded yet</p>
          <p className="mt-1.5 text-sm text-[#F5E3D8]/75">
            Orders placed through Buy Now or Cart WhatsApp Checkout will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((order) => {
            const customerWa = `https://wa.me/${normalizeWhatsAppDigits(
              order.mobile
            )}?text=${encodeURIComponent(
              `Hello ${order.customerName}, thank you for your DIVINE ORGANICS order (${order.orderNumber}).`
            )}`;
            return (
              <div
                key={order.id}
                className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-5 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#F5E3D8]/15 pb-3">
                  <div>
                    <p className="font-mono text-sm font-semibold text-[#F5E3D8]">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#A66A3F] mt-0.5 font-medium">
                      {order.customerName} · {order.mobile} · PIN {order.pinCode}
                    </p>
                    <p className="text-xs text-[#F5E3D8]/75">
                      {order.address}, {order.city}, {order.state}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      value={order.status}
                      onChange={(e) => handleStatusChange(order.id, e.target.value as OrderStatus)}
                      className="px-3 py-1.5 text-xs rounded-lg bg-[#1D3021] border border-[#F5E3D8]/20 text-[#F5E3D8] font-medium"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    <a
                      href={customerWa}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[#8C5630]"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  </div>
                </div>

                <div className="divide-y divide-[#F5E3D8]/15 text-xs sm:text-sm">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="py-2 flex justify-between gap-4">
                      <div>
                        <span className="font-medium text-[#F5E3D8]">{item.productName}</span>
                        <span className="text-[#F5E3D8]/75 ml-2">
                          ({item.weight} × {item.quantity}) ·{' '}
                          <span className="font-mono text-[11px]">{item.sku}</span>
                        </span>
                      </div>
                      <span className="tabular-nums font-medium text-[#F5E3D8]">
                        {item.lineTotal !== null ? formatINR(item.lineTotal) : 'Price pending'}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="pt-2 border-t border-[#F5E3D8]/15 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F5E3D8]/75">
                  <span>
                    Channel: {order.channel === 'whatsapp_buy_now' ? 'Buy Now' : 'Cart Checkout'}
                    {' · '}
                    Payment:{' '}
                    {order.paymentMethod === 'cod'
                      ? `COD (+${formatINR(order.codFee ?? 100)} fee)`
                      : 'Prepaid'}
                    {order.couponCode ? ` · Coupon: ${order.couponCode}` : ''}
                  </span>
                  <span className="text-sm font-semibold text-[#F5E3D8] tabular-nums">
                    Total: {order.total > 0 ? formatINR(order.total) : 'Confirmed via WhatsApp'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
