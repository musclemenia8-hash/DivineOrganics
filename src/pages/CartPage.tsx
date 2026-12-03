import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/validation';
import { getGuestSessionHeaders } from '../lib/guestSpinSession';
import { MediaSlotVisual } from '../components/MediaSlotVisual';

export const CartPage: React.FC = () => {
  const {
    cart,
    cartSubtotal,
    cartTotal,
    discountAmount,
    appliedCoupon,
    cartHasPendingPricing,
    updateCartQuantity,
    removeFromCart,
    setAppliedCoupon,
    setBuyNowItem,
    showToast,
  } = useStore();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [validating, setValidating] = useState(false);

  useEffect(() => {
    document.title = 'Shopping Bag | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });
  }, []);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setCouponError('');
    setCouponSuccess('');
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }

    setValidating(true);
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getGuestSessionHeaders(),
        },
        body: JSON.stringify({ code, subtotal: cartSubtotal }),
      });
      const json = (await res.json()) as {
        valid?: boolean;
        couponId?: string;
        code?: string;
        label?: string;
        discountPercent?: number;
        discountAmount?: number;
        minOrderAmount?: number;
        expiresAt?: string;
        error?: string;
      };
      if (!res.ok || !json.valid || !json.code) {
        setCouponError(json.error || 'Invalid or expired coupon code.');
        return;
      }
      setAppliedCoupon({
        couponId: json.couponId,
        code: json.code,
        label: json.label,
        discountPercent: json.discountPercent || 0,
        minOrderAmount: json.minOrderAmount || 0,
        expiresAt: json.expiresAt,
        verifiedDiscountAmount: json.discountAmount,
      });
      setCouponSuccess(`Coupon ${json.code} applied (${json.discountPercent}% off product subtotal).`);
      showToast(`Coupon ${json.code} (${json.discountPercent}% off) applied`);
    } catch {
      setCouponError('Could not verify coupon right now.');
    } finally {
      setValidating(false);
    }
  };

  return (
    <main className="min-h-[65vh] bg-[#F5E3D8] py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h1 className="font-serif text-3xl font-medium text-[#263D2B]">Shopping Bag</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Review selected weights, quantities, and SKUs before proceeding to WhatsApp checkout.
          </p>
        </div>

        {cart.length === 0 ? (
          <div className="rounded-xl border border-[#263D2B]/20 bg-[#263D2B] text-[#F5E3D8] p-10 text-center">
            <p className="font-serif text-xl text-[#F5E3D8]">Your shopping bag is currently empty</p>
            <p className="mt-2 text-sm text-[#F5E3D8]/75">
              Discover dry fruits, Kashmiri saffron, pure honey, whole spices, and botanical oils.
            </p>
            <Link
              to="/products"
              className="inline-block mt-6 px-6 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630]"
            >
              Browse All Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
            <div className="lg:col-span-8 bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl divide-y divide-[#263D2B]/15">
              {cart.map((item) => (
                <div key={item.key} className="p-4 sm:p-5 flex gap-4">
                  <Link
                    to={`/products/${item.productSlug}`}
                    className="w-24 h-24 rounded-lg overflow-hidden border border-[#263D2B]/20 shrink-0"
                  >
                    <MediaSlotVisual
                      src={item.imageUrl}
                      alt={item.productName}
                      title={item.productName}
                      slotTag={item.sku}
                      variant="product"
                      className="w-full h-full"
                    />
                  </Link>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          to={`/products/${item.productSlug}`}
                          className="font-serif text-base sm:text-lg font-medium text-[#263D2B] hover:underline"
                        >
                          {item.productName}
                        </Link>
                        <p className="mt-0.5 text-xs text-[#263D2B]/70">
                          Pack: {item.weight} · SKU: <span className="font-mono">{item.sku}</span>
                          {item.variantSku ? ` (${item.variantSku})` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.key)}
                        aria-label={`Remove ${item.productName}`}
                        className="p-1.5 text-[#A66A3F] hover:text-[#8C5630]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="inline-flex items-center rounded-lg border border-[#263D2B]/20 bg-[#F5E3D8]">
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                          aria-label="Decrease quantity"
                          className="w-8 h-8 flex items-center justify-center text-[#263D2B] hover:bg-[#A66A3F] hover:text-[#F5E3D8] rounded-l-lg transition-colors"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-9 text-center text-xs font-medium text-[#263D2B] tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                          aria-label="Increase quantity"
                          className="w-8 h-8 flex items-center justify-center text-[#263D2B] hover:bg-[#A66A3F] hover:text-[#F5E3D8] rounded-r-lg transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-semibold text-[#263D2B] tabular-nums">
                          {item.unitPrice !== null
                            ? formatINR(item.unitPrice * item.quantity)
                            : 'Price on request'}
                        </p>
                        {item.unitPrice !== null && item.quantity > 1 && (
                          <p className="text-[11px] text-[#263D2B]/70 tabular-nums">
                            {formatINR(item.unitPrice)} each
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary & Server-Validated Coupon */}
            <aside className="lg:col-span-4 bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-5 space-y-5 shadow-md">
              <h2 className="font-serif text-xl text-[#F5E3D8]">Order Summary</h2>

              <form onSubmit={handleApplyCoupon} className="space-y-2.5">
                <label className="text-xs font-semibold text-[#F5E3D8] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#E8C987]" />
                  <span>Have a Coupon Code?</span>
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      setCouponError('');
                    }}
                    placeholder="Enter coupon code"
                    className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-lg bg-[#1D3021] border border-[#F5E3D8]/25 text-[#F5E3D8] placeholder:text-[#F5E3D8]/45 focus:outline-none focus:border-[#E8C987]"
                  />
                  <button
                    type="submit"
                    disabled={validating}
                    className="px-4 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-semibold uppercase tracking-wider hover:bg-[#8C5630] transition-colors disabled:opacity-50"
                  >
                    {validating ? '...' : 'Apply'}
                  </button>
                </div>
                {couponError && (
                  <p className="text-xs text-[#F5E3D8] bg-[#A66A3F]/35 border border-[#E8C987]/40 px-2.5 py-1.5 rounded-lg">
                    {couponError}
                  </p>
                )}
                {couponSuccess && appliedCoupon && (
                  <p className="text-xs text-[#E8C987] bg-[#1D3021] border border-[#D4AF6A]/45 px-2.5 py-1.5 rounded-lg">
                    {couponSuccess}
                  </p>
                )}
                {appliedCoupon && (
                  <div className="flex items-center justify-between gap-2 text-xs text-[#F5E3D8] bg-[#1D3021] border border-[#D4AF6A]/55 px-3 py-2 rounded-lg">
                    <span>
                      <strong className="font-mono text-[#E8C987]">{appliedCoupon.code}</strong> ({appliedCoupon.discountPercent}% off)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                        setCouponSuccess('');
                        setCouponError('');
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#A66A3F]/30 hover:bg-[#A66A3F] text-[#F5E3D8] text-[11px] font-semibold uppercase transition-colors"
                    >
                      <X className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  </div>
                )}
              </form>

              <div className="space-y-2 text-sm border-t border-[#F5E3D8]/15 pt-4">
                <div className="flex justify-between text-[#F5E3D8]/80">
                  <span>Subtotal</span>
                  <span className="tabular-nums font-medium text-[#F5E3D8]">
                    {cartSubtotal > 0 ? formatINR(cartSubtotal) : 'On confirmation'}
                  </span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#F5E3D8]">
                    <span>Discount</span>
                    <span className="tabular-nums">-{formatINR(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-semibold text-[#F5E3D8] pt-2 border-t border-[#F5E3D8]/15">
                  <span>Estimated Total</span>
                  <span className="tabular-nums">
                    {cartTotal > 0 ? formatINR(cartTotal) : 'Price on WhatsApp'}
                  </span>
                </div>
                {cartHasPendingPricing && (
                  <p className="text-xs text-[#F5E3D8]/75 pt-1">
                    Items without fixed pricing will be quoted directly on WhatsApp before dispatch.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setBuyNowItem(null);
                  navigate('/checkout');
                }}
                className="w-full py-3 px-5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630] transition-colors"
              >
                Proceed to WhatsApp Checkout
              </button>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
};
