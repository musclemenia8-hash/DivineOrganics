import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatINR } from '../lib/validation';
import { MediaSlotVisual } from './MediaSlotVisual';

export const CartDrawer: React.FC = () => {
  const {
    cart,
    cartCount,
    cartSubtotal,
    cartTotal,
    discountAmount,
    appliedCoupon,
    cartHasPendingPricing,
    cartOpen,
    setCartOpen,
    updateCartQuantity,
    removeFromCart,
    setBuyNowItem,
  } = useStore();
  const navigate = useNavigate();

  useEffect(() => {
    if (!cartOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCartOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [cartOpen, setCartOpen]);

  if (!cartOpen) return null;

  const proceedToCheckout = () => {
    setBuyNowItem(null);
    setCartOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="fixed inset-0 z-[70] flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping bag">
      <div
        className="fixed inset-0 bg-[#1D3021]/55 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />
      <aside className="relative z-10 w-full max-w-md h-full bg-[#F5E3D8] border-l border-[#263D2B]/20 flex flex-col shadow-xl">
        <div className="px-5 h-16 bg-[#A66A3F] text-[#F5E3D8] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-[#F5E3D8]" />
            <h2 className="font-serif text-lg text-[#F5E3D8]">
              Shopping Bag <span className="text-sm font-sans text-[#F5E3D8]/80 tabular-nums">({cartCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#F5E3D8] hover:bg-[#8C5630]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center">
              <p className="font-serif text-lg text-[#263D2B]">Your bag is empty</p>
              <p className="mt-1.5 text-sm text-[#263D2B]/75">
                Explore our Kashmir dry fruits, saffron, valley honey, and spices.
              </p>
              <Link
                to="/products"
                onClick={() => setCartOpen(false)}
                className="inline-block mt-5 px-5 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630]"
              >
                Explore Products
              </Link>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={item.key}
                className="flex gap-3.5 pb-4 border-b border-[#263D2B]/15 last:border-b-0"
              >
                <Link
                  to={`/products/${item.productSlug}`}
                  onClick={() => setCartOpen(false)}
                  className="w-20 h-20 rounded-lg overflow-hidden border border-[#263D2B]/20 shrink-0"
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
                    <Link
                      to={`/products/${item.productSlug}`}
                      onClick={() => setCartOpen(false)}
                      className="font-serif text-sm font-medium text-[#263D2B] leading-snug hover:underline"
                    >
                      {item.productName}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.key)}
                      aria-label={`Remove ${item.productName}`}
                      className="text-[#A66A3F] hover:text-[#8C5630] p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="mt-0.5 text-[11px] text-[#263D2B]/70">
                    {item.weight} · <span className="font-mono">{item.sku}</span>
                  </p>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="inline-flex items-center rounded-lg border border-[#263D2B]/20 bg-[#ECD4C5]">
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#263D2B] hover:bg-[#A66A3F] hover:text-[#F5E3D8] rounded-l-lg transition-colors"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium text-[#263D2B] tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQuantity(item.key, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="w-7 h-7 flex items-center justify-center text-[#263D2B] hover:bg-[#A66A3F] hover:text-[#F5E3D8] rounded-r-lg transition-colors"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    <p className="text-sm font-semibold text-[#263D2B] tabular-nums">
                      {item.unitPrice !== null
                        ? formatINR(item.unitPrice * item.quantity)
                        : 'Price on request'}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-5 border-t border-[#F5E3D8]/15 bg-[#263D2B] text-[#F5E3D8] space-y-3">
            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-[#F5E3D8]/80">
                <span>Subtotal</span>
                <span className="tabular-nums font-medium text-[#F5E3D8]">
                  {cartSubtotal > 0 ? formatINR(cartSubtotal) : 'On confirmation'}
                </span>
              </div>
              {appliedCoupon && discountAmount > 0 && (
                <div className="flex justify-between text-[#F5E3D8]">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span className="tabular-nums">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-base font-semibold text-[#F5E3D8] pt-1.5 border-t border-[#F5E3D8]/15">
                <span>Estimated Total</span>
                <span className="tabular-nums">
                  {cartTotal > 0 ? formatINR(cartTotal) : 'Price on WhatsApp'}
                </span>
              </div>
              {cartHasPendingPricing && (
                <p className="text-[11px] text-[#F5E3D8]/75">
                  Includes items awaiting admin harvest pricing — confirmed directly over WhatsApp.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                to="/cart"
                onClick={() => setCartOpen(false)}
                className="py-2.5 px-4 rounded-lg border border-[#F5E3D8]/35 text-[#F5E3D8] text-xs sm:text-sm font-medium text-center hover:bg-[#1D3021] transition-colors"
              >
                View Cart
              </Link>
              <button
                type="button"
                onClick={proceedToCheckout}
                className="py-2.5 px-4 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium hover:bg-[#8C5630] transition-colors"
              >
                Checkout
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
};
