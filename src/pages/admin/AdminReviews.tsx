import React, { useState } from 'react';
import { Check, Plus, Star, Trash2, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { deleteReview, moderateReview, submitCustomerReview } from '../../lib/storeService';

export const AdminReviews: React.FC = () => {
  const { reviews, products, refreshData, showToast } = useStore();
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [adding, setAdding] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [productId, setProductId] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = reviews.filter((r) => filter === 'all' || r.status === filter);

  const handleModerate = async (id: string, status: 'approved' | 'rejected' | 'pending') => {
    try {
      await moderateReview(id, status);
      await refreshData(true);
      showToast(`Review marked as ${status}`);
    } catch {
      showToast('Failed to update review status.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await deleteReview(id);
      await refreshData(true);
      showToast('Review deleted');
    } catch {
      showToast('Failed to delete review.', 'error');
    }
  };

  const handleAddVerifiedReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (customerName.trim().length < 2 || comment.trim().length < 5) return;
    setSaving(true);
    try {
      const prod = products.find((p) => p.id === productId);
      await submitCustomerReview({
        customerName: customerName.trim(),
        rating,
        comment: comment.trim(),
        productId: prod?.id,
        productSku: prod?.sku,
        productName: prod?.name,
        status: 'approved',
      });
      await refreshData(true);
      setAdding(false);
      setCustomerName('');
      setComment('');
      setProductId('');
      showToast('Genuine customer review published');
    } catch {
      showToast('Unable to save review.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Review Moderation</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Only approved reviews are displayed publicly on the Divine Organics storefront.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setAdding((v) => !v)}
          className="self-start sm:self-auto px-4 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#8C5630]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Verified Customer Review</span>
        </button>
      </div>

      {adding && (
        <form
          onSubmit={handleAddVerifiedReview}
          className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-4"
        >
          <h2 className="font-serif text-lg text-[#263D2B]">
            Record Genuine Customer Feedback (e.g., Received via WhatsApp)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer Name"
              className="px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            />
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            >
              <option value="">General Store Review</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku})
                </option>
              ))}
            </select>
            <select
              value={rating}
              onChange={(e) => setRating(Number(e.target.value))}
              className="px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Stars
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={3}
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="Exact verified customer quote..."
            className="w-full px-3 py-2 text-sm rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdding(false)}
              className="px-4 py-2 rounded-lg border border-[#263D2B]/25 text-xs text-[#263D2B]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
            >
              {saving ? 'Publishing...' : 'Publish Approved Review'}
            </button>
          </div>
        </form>
      )}

      {/* Filter Tabs */}
      <div className="inline-flex p-1 rounded-lg bg-[#ECD4C5] border border-[#263D2B]/15 gap-1">
        {(['all', 'pending', 'approved', 'rejected'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`px-3.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
              filter === tab
                ? 'bg-[#A66A3F] text-[#F5E3D8] shadow-xs'
                : 'text-[#263D2B]/75 hover:text-[#263D2B]'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-10 text-center">
          <p className="font-serif text-lg text-[#F5E3D8]">No reviews in this queue</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => (
            <div
              key={rev.id}
              className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-medium text-[#F5E3D8]">{rev.customerName}</span>
                  <span className="text-[#F5E3D8]/50">·</span>
                  <span className="inline-flex items-center gap-0.5 text-[#A66A3F]">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star key={i} className="w-3 h-3" fill="currentColor" />
                    ))}
                  </span>
                  <span className="text-[#F5E3D8]/50">·</span>
                  <span className="capitalize font-medium text-[#F5E3D8]/80">{rev.status}</span>
                </div>
                {rev.productName && (
                  <p className="text-[11px] font-mono text-[#A66A3F]">
                    {rev.productName} ({rev.productSku})
                  </p>
                )}
                <p className="text-sm text-[#F5E3D8]/90 leading-relaxed">“{rev.comment}”</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {rev.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => handleModerate(rev.id, 'approved')}
                    className="px-3 py-1.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium inline-flex items-center gap-1 hover:bg-[#8C5630]"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Approve</span>
                  </button>
                )}
                {rev.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => handleModerate(rev.id, 'rejected')}
                    className="px-3 py-1.5 rounded-lg border border-[#F5E3D8]/30 text-[#F5E3D8] text-xs font-medium inline-flex items-center gap-1 hover:bg-[#1D3021]"
                  >
                    <X className="w-3.5 h-3.5" />
                    <span>Reject</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => handleDelete(rev.id)}
                  aria-label="Delete review"
                  className="p-2 text-[#A66A3F] hover:bg-[#1D3021] rounded-lg"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
