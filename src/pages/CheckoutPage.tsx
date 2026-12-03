import React, { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  ExternalLink,
  MessageCircle,
  ShieldCheck,
  Tag,
  Truck,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { createOrderRecord } from '../lib/storeService';
import {
  getGuestSessionHeaders,
  getSavedCouponCode,
  saveActiveCouponCode,
} from '../lib/guestSpinSession';
import { formatINR, validateIndianMobile, validateIndianPinCode } from '../lib/validation';
import { buildWhatsAppDeepLink, buildWhatsAppOrderMessage } from '../lib/whatsapp';
import { Order, OrderItem, PaymentMethod } from '../types';
import { LOCAL_RECENT_ORDERS_KEY } from './MyOrdersPage';

const COD_DELIVERY_CHARGE_INR = 100;

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chandigarh',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu and Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Ladakh',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
];

interface ConfirmedCheckoutState {
  orderNumber: string;
  paymentMethod: PaymentMethod;
  paymentVerificationRef?: string;
  paymentVerified: boolean;
  paymentTransactionRef?: string;
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  total: number;
  hasPendingPricing: boolean;
  whatsappUrl: string;
  messagePreview: string;
  savedToDatabase: boolean;
}

export const CheckoutPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const isBuyNowMode = searchParams.get('mode') === 'buy-now';

  const {
    cart,
    buyNowItem,
    setBuyNowItem,
    clearCart,
    appliedCoupon,
    setAppliedCoupon,
    storefront,
    user,
    showToast,
  } = useStore();

  const checkoutItems = useMemo(() => {
    if (isBuyNowMode && buyNowItem) return [buyNowItem];
    return cart;
  }, [isBuyNowMode, buyNowItem, cart]);

  const [verifiedPriceOverrides, setVerifiedPriceOverrides] = useState<Record<string, number | null>>({});
  const [priceChangeNotice, setPriceChangeNotice] = useState<string>('');

  const [fullName, setFullName] = useState(user?.displayName || '');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('prepaid');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const [couponInput, setCouponInput] = useState(
    () => appliedCoupon?.code || getSavedCouponCode() || ''
  );
  const [couponError, setCouponError] = useState('');
  const [couponSuccess, setCouponSuccess] = useState('');
  const [validatingCoupon, setValidatingCoupon] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedCheckoutState | null>(null);
  const [copied, setCopied] = useState(false);
  const [upiRefInput, setUpiRefInput] = useState('');
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [paymentVerifyError, setPaymentVerifyError] = useState('');

  useEffect(() => {
    document.title = 'Checkout | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });
  }, []);

  const resolvedCheckoutItems = useMemo(
    () =>
      checkoutItems.map((item) => {
        if (item.key in verifiedPriceOverrides) {
          return { ...item, unitPrice: verifiedPriceOverrides[item.key] };
        }
        return item;
      }),
    [checkoutItems, verifiedPriceOverrides]
  );

  const subtotal = useMemo(
    () =>
      resolvedCheckoutItems.reduce((sum, item) => {
        if (item.unitPrice === null) return sum;
        return sum + item.unitPrice * item.quantity;
      }, 0),
    [resolvedCheckoutItems]
  );

  const hasPendingPricing = useMemo(
    () => resolvedCheckoutItems.some((item) => item.unitPrice === null),
    [resolvedCheckoutItems]
  );

  // Server-backed coupon validation helper (never trusts browser-calculated discount)
  const validateCouponWithServer = async (codeToCheck: string, currentSubtotal: number, silent = false) => {
    const cleanCode = codeToCheck.trim().toUpperCase();
    if (!cleanCode) return false;
    setValidatingCoupon(true);
    if (!silent) {
      setCouponError('');
      setCouponSuccess('');
    }
    try {
      const res = await fetch('/api/coupons/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getGuestSessionHeaders(),
        },
        body: JSON.stringify({ code: cleanCode, subtotal: currentSubtotal }),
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
        if (silent) {
          setAppliedCoupon(null);
        }
        setCouponSuccess('');
        setCouponError(json.error || 'Invalid or expired coupon code.');
        return false;
      }
      const verifiedDiscount =
        typeof json.discountAmount === 'number'
          ? json.discountAmount
          : currentSubtotal > 0
            ? Math.round((currentSubtotal * (json.discountPercent || 0)) / 100)
            : 0;
      setAppliedCoupon({
        couponId: json.couponId,
        code: json.code,
        label: json.label,
        discountPercent: json.discountPercent || 0,
        minOrderAmount: json.minOrderAmount || 0,
        expiresAt: json.expiresAt,
        verifiedDiscountAmount: verifiedDiscount,
      });
      setCouponInput(json.code);
      setCouponError('');
      setCouponSuccess(
        verifiedDiscount > 0
          ? `Coupon ${json.code} applied! You save ${formatINR(verifiedDiscount)} (${json.discountPercent}% off product subtotal).`
          : `Coupon ${json.code} verified (${json.discountPercent}% off product subtotal).`
      );
      if (!silent) {
        showToast(`Coupon ${json.code} applied`);
      }
      return true;
    } catch {
      if (!silent) {
        setCouponError('Unable to validate coupon right now. Please try again.');
      }
      return false;
    } finally {
      setValidatingCoupon(false);
    }
  };

  // Re-verify any active/saved coupon on checkout mount or subtotal change
  useEffect(() => {
    const activeCode = appliedCoupon?.code || getSavedCouponCode();
    if (!activeCode || resolvedCheckoutItems.length === 0) return;
    void validateCouponWithServer(activeCode, subtotal, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal, resolvedCheckoutItems.length]);

  // Discount deducts STRICTLY from actual product subtotal only (never delivery fee)
  const discountAmount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0) return 0;
    if (appliedCoupon.minOrderAmount > 0 && subtotal < appliedCoupon.minOrderAmount) return 0;
    if (typeof appliedCoupon.verifiedDiscountAmount === 'number') {
      return Math.min(subtotal, Math.max(0, appliedCoupon.verifiedDiscountAmount));
    }
    return Math.min(subtotal, Math.round((subtotal * appliedCoupon.discountPercent) / 100));
  }, [appliedCoupon, subtotal]);

  // Delivery fee is NEVER discounted or modified by coupon
  const codFee = paymentMethod === 'cod' ? COD_DELIVERY_CHARGE_INR : 0;
  const total = Math.max(0, subtotal - discountAmount) + codFee;

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = couponInput.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      setCouponSuccess('');
      return;
    }
    await validateCouponWithServer(code, subtotal, false);
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    saveActiveCouponCode(null);
    setCouponInput('');
    setCouponError('');
    setCouponSuccess('');
    showToast('Coupon removed');
  };

  const validateForm = (): boolean => {
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Enter your full name.';
    if (!validateIndianMobile(mobile)) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number (optional +91).';
    }
    if (address.trim().length < 5) next.address = 'Enter your complete street / house address.';
    if (city.trim().length < 2) next.city = 'Enter your city or town.';
    if (stateName.trim().length < 2) next.stateName = 'Select or enter your state.';
    if (!validateIndianPinCode(pinCode)) next.pinCode = 'Enter a valid 6-digit Indian PIN code.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm() || resolvedCheckoutItems.length === 0) return;

    setSubmitting(true);
    setPriceChangeNotice('');
    setCouponError('');

    // Atomic Server-Side Verification of live product prices, coupon validity, guest session
    // ownership, subtotal-only discount, untouched delivery fee, and single-use redemption.
    let activeItems = resolvedCheckoutItems;
    let finalSubtotal = subtotal;
    let finalPending = hasPendingPricing;
    let finalDiscount = 0;
    let verifiedDeliveryFee = paymentMethod === 'cod' ? COD_DELIVERY_CHARGE_INR : 0;
    let finalTotal = Math.max(0, finalSubtotal) + verifiedDeliveryFee;
    let verifiedCouponCode: string | undefined;
    let orderNumber = `DO-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;
    let paymentVerificationRef: string | undefined;

    try {
      const confirmRes = await fetch('/api/checkout/confirm', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...getGuestSessionHeaders(),
        },
        body: JSON.stringify({
          paymentMethod,
          couponCode: appliedCoupon?.code || undefined,
          items: resolvedCheckoutItems.map((item) => ({
            productId: item.productId,
            sku: item.sku,
            variantId: item.variantId,
            weight: item.weight,
            unitPrice: item.unitPrice,
            quantity: item.quantity,
          })),
        }),
      });

      const confirmJson = (await confirmRes.json()) as {
        confirmed?: boolean;
        priceChanged?: boolean;
        couponError?: string;
        error?: string;
        orderNumber?: string;
        paymentVerificationRef?: string;
        subtotal?: number;
        discountAmount?: number;
        couponCode?: string;
        deliveryFee?: number;
        codFee?: number;
        total?: number;
        hasPendingPricing?: boolean;
        items?: Array<{
          productId: string;
          variantId: string;
          verifiedPrice: number | null;
          priceChanged: boolean;
          available: boolean;
        }>;
      };

      if (!confirmRes.ok || !confirmJson.confirmed) {
        if (confirmJson.priceChanged && Array.isArray(confirmJson.items)) {
          const nextOverrides: Record<string, number | null> = { ...verifiedPriceOverrides };
          confirmJson.items.forEach((vItem, idx) => {
            const match = resolvedCheckoutItems[idx];
            if (match && vItem.priceChanged) {
              nextOverrides[match.key] = vItem.verifiedPrice;
            }
          });
          setVerifiedPriceOverrides(nextOverrides);
          setPriceChangeNotice(
            'Live store pricing was updated for one or more items. Please review the refreshed Order Summary and click Confirm again.'
          );
          showToast('Order summary refreshed with latest live pricing.');
          setSubmitting(false);
          return;
        }

        if (confirmJson.couponError) {
          setCouponError(confirmJson.couponError);
          setCouponSuccess('');
          setAppliedCoupon(null);
          showToast(confirmJson.couponError, 'error');
          setSubmitting(false);
          return;
        }

        setPriceChangeNotice(
          confirmJson.error || 'Unable to verify checkout totals right now. Please try again.'
        );
        setSubmitting(false);
        return;
      }

      if (Array.isArray(confirmJson.items)) {
        activeItems = resolvedCheckoutItems.map((item, idx) => ({
          ...item,
          unitPrice: confirmJson.items?.[idx]?.verifiedPrice ?? item.unitPrice,
        }));
      }

      orderNumber = confirmJson.orderNumber || orderNumber;
      paymentVerificationRef = confirmJson.paymentVerificationRef;
      finalSubtotal = typeof confirmJson.subtotal === 'number' ? confirmJson.subtotal : finalSubtotal;
      finalDiscount = typeof confirmJson.discountAmount === 'number' ? confirmJson.discountAmount : 0;
      verifiedDeliveryFee =
        typeof confirmJson.deliveryFee === 'number'
          ? confirmJson.deliveryFee
          : paymentMethod === 'cod'
            ? COD_DELIVERY_CHARGE_INR
            : 0;
      finalTotal =
        typeof confirmJson.total === 'number'
          ? confirmJson.total
          : Math.max(0, finalSubtotal - finalDiscount) + verifiedDeliveryFee;
      finalPending = Boolean(confirmJson.hasPendingPricing);
      verifiedCouponCode = confirmJson.couponCode;
    } catch {
      setPriceChangeNotice(
        'Could not reach our server to verify prices and coupon eligibility. Please check your connection and try again.'
      );
      setSubmitting(false);
      return;
    }

    const orderItems: OrderItem[] = activeItems.map((item) => ({
      productId: item.productId,
      productName: item.productName,
      sku: item.sku,
      variantName: item.variantName,
      weight: item.weight,
      variantSku: item.variantSku,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineTotal: item.unitPrice !== null ? item.unitPrice * item.quantity : null,
    }));

    const orderPayload: Omit<Order, 'id' | 'createdAt' | 'updatedAt'> = {
      orderNumber,
      userId: user?.emailVerified ? user.uid : undefined,
      customerName: fullName.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pinCode: pinCode.trim(),
      items: orderItems,
      subtotal: finalSubtotal,
      discountAmount: finalDiscount,
      couponCode: verifiedCouponCode,
      paymentMethod,
      codFee: verifiedDeliveryFee,
      total: finalTotal,
      hasPendingPricing: finalPending,
      status: 'pending_whatsapp',
      channel: isBuyNowMode ? 'whatsapp_buy_now' : 'whatsapp_cart',
    };

    let savedToDatabase = false;
    try {
      await createOrderRecord(orderPayload);
      savedToDatabase = true;
    } catch {
      savedToDatabase = false;
    }

    // Store lightweight receipt locally so guest shoppers can also view recent orders in My Orders
    try {
      const existingRaw = localStorage.getItem(LOCAL_RECENT_ORDERS_KEY);
      const existingList = existingRaw ? (JSON.parse(existingRaw) as Order[]) : [];
      const receipt: Order = {
        ...orderPayload,
        id: `local-${orderNumber}`,
        createdAt: new Date().toISOString(),
      };
      localStorage.setItem(
        LOCAL_RECENT_ORDERS_KEY,
        JSON.stringify([receipt, ...existingList.slice(0, 14)])
      );
    } catch {
      // Ignore storage errors
    }

    const whatsappPayload = {
      orderNumber,
      customerName: fullName.trim(),
      mobile: mobile.trim(),
      address: address.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pinCode: pinCode.trim(),
      items: orderItems,
      subtotal: finalSubtotal,
      discountAmount: finalDiscount,
      couponCode: verifiedCouponCode,
      paymentMethod,
      codFee: verifiedDeliveryFee,
      total: finalTotal,
      hasPendingPricing: finalPending,
      whatsappNumber: storefront.whatsappNumber || '+91 7006804849',
    };

    const whatsappUrl = buildWhatsAppDeepLink(whatsappPayload);
    const messagePreview = buildWhatsAppOrderMessage(whatsappPayload);

    setConfirmed({
      orderNumber,
      paymentMethod,
      paymentVerificationRef,
      paymentVerified: paymentMethod === 'cod',
      subtotal: finalSubtotal,
      discountAmount: finalDiscount,
      couponCode: verifiedCouponCode,
      deliveryFee: verifiedDeliveryFee,
      total: finalTotal,
      hasPendingPricing: finalPending,
      whatsappUrl,
      messagePreview,
      savedToDatabase,
    });

    setAppliedCoupon(null);
    saveActiveCouponCode(null);

    if (isBuyNowMode) {
      setBuyNowItem(null);
    } else {
      clearCart();
    }
    setSubmitting(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleVerifyOnlinePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirmed || !confirmed.paymentVerificationRef) return;
    setVerifyingPayment(true);
    setPaymentVerifyError('');
    try {
      const res = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderNumber: confirmed.orderNumber,
          paymentVerificationRef: confirmed.paymentVerificationRef,
          amount: confirmed.total,
          transactionRef: upiRefInput.trim(),
        }),
      });
      const json = (await res.json()) as {
        verified?: boolean;
        transactionRef?: string;
        error?: string;
      };
      if (!res.ok || !json.verified) {
        setPaymentVerifyError(json.error || 'Could not verify payment reference.');
        return;
      }
      setConfirmed((prev) =>
        prev
          ? {
              ...prev,
              paymentVerified: true,
              paymentTransactionRef: json.transactionRef,
            }
          : prev
      );
      showToast('Online payment amount verified server-side');
    } catch {
      setPaymentVerifyError('Connection interrupted while verifying payment.');
    } finally {
      setVerifyingPayment(false);
    }
  };

  const handleCopyMessage = async () => {
    if (!confirmed) return;
    try {
      await navigator.clipboard.writeText(confirmed.messagePreview);
      setCopied(true);
      showToast('Order message copied to clipboard');
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      showToast('Please select and copy the message text manually', 'error');
    }
  };

  // Post-Submission Verified Order Summary & Payment / WhatsApp Handoff
  if (confirmed) {
    const isCodOrder = confirmed.paymentMethod === 'cod';
    return (
      <main className="min-h-[70vh] bg-[#F5E3D8] py-8 sm:py-12 pb-mobile-nav">
        <div className="max-w-2xl mx-auto px-4 sm:px-6">
          <div className="bg-[#263D2B] text-[#F5E3D8] border border-[#D4AF6A]/45 rounded-2xl p-6 sm:p-8 space-y-6 shadow-lg">
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#E8C987] inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {isCodOrder
                    ? 'Cash on Delivery Order Recorded — Server-Verified Total'
                    : 'Online Payment Order Prepared — Discount Applied Server-Side'}
                </span>
              </p>
              <h1 className="font-serif text-2xl sm:text-3xl text-[#F5E3D8]">
                Order Reference {confirmed.orderNumber}
              </h1>
              <p className="text-sm text-[#F5E3D8]/80 leading-relaxed">
                {isCodOrder
                  ? `Your discounted Cash on Delivery total (${formatINR(confirmed.total)}, including original ₹${confirmed.deliveryFee} COD delivery fee) is locked in. Tap Open in WhatsApp below to send your confirmed order.`
                  : `Your server-verified Online Payment total is ${formatINR(confirmed.total)}. Complete payment for this exact discounted amount via UPI / Bank Transfer on WhatsApp confirmation (${storefront.whatsappNumber}).`}
              </p>
            </div>

            {/* Verified Financial Breakdown */}
            <div className="rounded-xl bg-[#1D3021] border border-[#D4AF6A]/35 p-4 space-y-2 text-sm">
              <div className="flex justify-between text-[#F5E3D8]/80">
                <span>Product Subtotal</span>
                <span className="tabular-nums font-medium text-[#F5E3D8]">
                  {confirmed.subtotal > 0 ? formatINR(confirmed.subtotal) : 'On confirmation'}
                </span>
              </div>
              {confirmed.discountAmount > 0 && (
                <div className="flex justify-between text-[#E8C987] font-medium">
                  <span>
                    Coupon Discount {confirmed.couponCode ? `(${confirmed.couponCode})` : ''}
                  </span>
                  <span className="tabular-nums">-{formatINR(confirmed.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#F5E3D8]/85">
                <span>{isCodOrder ? 'Delivery Fee (COD)' : 'Delivery Fee (Online / Prepaid)'}</span>
                <span className="tabular-nums font-medium text-[#F5E3D8]">
                  {confirmed.deliveryFee > 0 ? formatINR(confirmed.deliveryFee) : '₹0'}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#F5E3D8] pt-2 border-t border-[#F5E3D8]/15">
                <span>Final Payable Amount</span>
                <span className="tabular-nums text-[#E8C987]">
                  {confirmed.subtotal > 0 ? formatINR(confirmed.total) : 'Confirmed on WhatsApp'}
                </span>
              </div>
            </div>

            {/* Online Payment / Pay Now Server Verification Box */}
            {!isCodOrder && confirmed.subtotal > 0 && confirmed.paymentVerificationRef && (
              <div className="rounded-xl bg-[#192B1D] border border-[#D4AF6A]/45 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#E8C987] inline-flex items-center gap-1.5">
                    <CreditCard className="w-4 h-4" />
                    <span>Online Payment Verification ({formatINR(confirmed.total)})</span>
                  </span>
                  {confirmed.paymentVerified && (
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#E8C987]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </span>
                  )}
                </div>
                {confirmed.paymentVerified ? (
                  <p className="text-xs text-[#F5E3D8]/85">
                    Payment of <strong>{formatINR(confirmed.total)}</strong> verified server-side
                    {confirmed.paymentTransactionRef ? ` (Ref: ${confirmed.paymentTransactionRef})` : ''}.
                  </p>
                ) : (
                  <form onSubmit={handleVerifyOnlinePayment} className="space-y-2.5">
                    <p className="text-xs text-[#F5E3D8]/80 leading-relaxed">
                      Pay exactly <strong>{formatINR(confirmed.total)}</strong> via UPI / Bank Transfer on
                      WhatsApp ({storefront.whatsappNumber}), then optionally record your UPI / UTR reference
                      below for instant server-side amount verification:
                    </p>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={upiRefInput}
                        onChange={(e) => setUpiRefInput(e.target.value)}
                        placeholder="UPI / UTR Reference (optional)"
                        maxLength={60}
                        className="flex-1 px-3 py-2 text-xs font-mono rounded-lg bg-[#F5E3D8] text-[#263D2B] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={verifyingPayment}
                        className="px-4 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        {verifyingPayment ? 'Verifying...' : `Verify ${formatINR(confirmed.total)}`}
                      </button>
                    </div>
                    {paymentVerifyError && (
                      <p className="text-xs text-[#E8C987]">{paymentVerifyError}</p>
                    )}
                  </form>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={confirmed.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-3 px-5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Open in WhatsApp to Send Order</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-85" />
              </a>

              <button
                type="button"
                onClick={handleCopyMessage}
                className="py-3 px-4 rounded-lg border border-[#F5E3D8]/40 text-[#F5E3D8] text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#F5E3D8]/10 transition-colors"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy Text'}</span>
              </button>
            </div>

            <div>
              <p className="text-xs font-medium text-[#F5E3D8]/75 mb-2">
                Prepared WhatsApp Message Preview
              </p>
              <pre className="p-4 rounded-lg bg-[#1D3021] border border-[#F5E3D8]/15 text-xs font-mono text-[#F5E3D8] whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {confirmed.messagePreview}
              </pre>
            </div>

            <div className="pt-2 border-t border-[#F5E3D8]/15 flex items-center justify-between text-sm">
              <Link to="/my-orders" className="text-[#F5E3D8] font-medium underline underline-offset-4">
                View My Orders
              </Link>
              <Link to="/products" className="text-[#F5E3D8]/85 hover:text-[#F5E3D8]">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  if (resolvedCheckoutItems.length === 0) {
    return (
      <main className="min-h-[65vh] flex items-center justify-center p-6 bg-[#F5E3D8]">
        <div className="max-w-md w-full bg-[#263D2B] text-[#F5E3D8] rounded-xl p-8 text-center">
          <h1 className="font-serif text-2xl text-[#F5E3D8]">No Items Selected for Checkout</h1>
          <p className="mt-2 text-sm text-[#F5E3D8]/80">
            Add a product to your bag or click Buy Now on any product page.
          </p>
          <Link
            to="/products"
            className="inline-block mt-5 px-6 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold"
          >
            Browse Products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-[#F5E3D8] text-[#263D2B] py-8 sm:py-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h1 className="font-serif text-3xl font-medium text-[#263D2B]">
            {isBuyNowMode ? 'Express WhatsApp Checkout' : 'WhatsApp Checkout'}
          </h1>
          <p className="mt-1 text-sm text-[#263D2B]/80">
            Complete your Indian shipping details to generate your verified WhatsApp order message for{' '}
            <span className="font-semibold text-[#263D2B]">{storefront.whatsappNumber}</span>.
          </p>
        </div>

        {priceChangeNotice && (
          <div className="mb-6 rounded-xl bg-[#263D2B] text-[#F5E3D8] border border-[#A66A3F] p-4 flex items-start gap-3 text-xs sm:text-sm">
            <AlertTriangle className="w-5 h-5 text-[#A66A3F] shrink-0 mt-0.5" />
            <span>{priceChangeNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          {/* Customer Delivery Details Form */}
          <form
            onSubmit={handleSubmitOrder}
            noValidate
            className="lg:col-span-7 bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 sm:p-7 space-y-5"
          >
            <h2 className="font-serif text-xl text-[#263D2B]">Delivery Details</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#263D2B] mb-1.5">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Recipient's full name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25 focus:outline-none focus:border-[#A66A3F]"
                />
                {errors.fullName && <p className="mt-1 text-xs text-[#A66A3F] font-medium">{errors.fullName}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263D2B] mb-1.5">
                  Mobile Number (India) *
                </label>
                <input
                  type="tel"
                  required
                  maxLength={16}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25 focus:outline-none focus:border-[#A66A3F]"
                />
                {errors.mobile && <p className="mt-1 text-xs text-[#A66A3F] font-medium">{errors.mobile}</p>}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#263D2B] mb-1.5">
                Full Address *
              </label>
              <textarea
                required
                rows={3}
                maxLength={500}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House / Flat No., Building, Street, Locality, Landmark"
                className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25 focus:outline-none focus:border-[#A66A3F]"
              />
              {errors.address && <p className="mt-1 text-xs text-[#A66A3F] font-medium">{errors.address}</p>}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#263D2B] mb-1.5">City *</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="City / Town"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25 focus:outline-none focus:border-[#A66A3F]"
                />
                {errors.city && <p className="mt-1 text-xs text-[#A66A3F] font-medium">{errors.city}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263D2B] mb-1.5">State *</label>
                <select
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25 focus:outline-none focus:border-[#A66A3F]"
                >
                  <option value="">Select State</option>
                  {INDIAN_STATES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                {errors.stateName && (
                  <p className="mt-1 text-xs text-[#A66A3F] font-medium">{errors.stateName}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#263D2B] mb-1.5">
                  PIN Code (6 digits) *
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/[^0-9]/g, '').slice(0, 6))}
                  placeholder="190001"
                  className="w-full px-3.5 py-2.5 text-sm font-mono rounded-lg bg-[#F5E3D8] text-[#263D2B] border border-[#263D2B]/25 focus:outline-none focus:border-[#A66A3F]"
                />
                {errors.pinCode && <p className="mt-1 text-xs text-[#A66A3F] font-medium">{errors.pinCode}</p>}
              </div>
            </div>

            {/* Payment Method Selection (Online Payment / Pay Now vs Cash on Delivery with ₹100 COD Fee) */}
            <div className="pt-2 border-t border-[#263D2B]/15 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-serif text-lg text-[#263D2B]">Payment Method</h3>
                <span className="text-xs text-[#263D2B]/80">
                  {appliedCoupon ? 'Coupon applies to both options' : 'Choose Online Payment or COD'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Payment method">
                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === 'prepaid'}
                  onClick={() => setPaymentMethod('prepaid')}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    paymentMethod === 'prepaid'
                      ? 'bg-[#263D2B] text-[#F5E3D8] border-[#263D2B] shadow-xs'
                      : 'bg-[#F5E3D8] text-[#263D2B] border-[#263D2B]/25 hover:border-[#A66A3F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm inline-flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 shrink-0" />
                      <span>Online Payment / Pay Now</span>
                    </span>
                    <span
                      className={`text-xs font-medium shrink-0 ${
                        paymentMethod === 'prepaid' ? 'text-[#E8C987]' : 'text-[#A66A3F]'
                      }`}
                    >
                      ₹0 Delivery Fee
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-xs leading-relaxed ${
                      paymentMethod === 'prepaid' ? 'text-[#F5E3D8]/80' : 'text-[#263D2B]/75'
                    }`}
                  >
                    Pay discounted total via UPI / Bank Transfer with server-side payment verification.
                  </p>
                </button>

                <button
                  type="button"
                  role="radio"
                  aria-checked={paymentMethod === 'cod'}
                  onClick={() => setPaymentMethod('cod')}
                  className={`p-3.5 rounded-xl border text-left transition-all ${
                    paymentMethod === 'cod'
                      ? 'bg-[#263D2B] text-[#F5E3D8] border-[#263D2B] shadow-xs'
                      : 'bg-[#F5E3D8] text-[#263D2B] border-[#263D2B]/25 hover:border-[#A66A3F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm inline-flex items-center gap-1.5">
                      <Truck className="w-4 h-4 shrink-0" />
                      <span>Cash on Delivery (COD)</span>
                    </span>
                    <span
                      className={`text-xs font-semibold tabular-nums shrink-0 ${
                        paymentMethod === 'cod' ? 'text-[#E8C987]' : 'text-[#A66A3F]'
                      }`}
                    >
                      +{formatINR(COD_DELIVERY_CHARGE_INR)}
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-xs leading-relaxed ${
                      paymentMethod === 'cod' ? 'text-[#F5E3D8]/80' : 'text-[#263D2B]/75'
                    }`}
                  >
                    Pay discounted total in cash upon delivery. Includes original ₹100 COD delivery fee.
                  </p>
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>
                  {submitting
                    ? 'Verifying Prices & Coupon...'
                    : paymentMethod === 'cod'
                      ? `Place COD Order${subtotal > 0 ? ` (${formatINR(total)})` : ''}`
                      : `Proceed to Pay Now${subtotal > 0 ? ` (${formatINR(total)})` : ''}`}
                </span>
              </button>
              <p className="mt-2 text-xs text-[#263D2B]/75 text-center">
                Product prices, coupon discounts, and delivery fees are verified on our server before order confirmation.
              </p>
            </div>
          </form>

          {/* Order Summary Sidebar — Forest Green (#263D2B) Surface */}
          <aside className="lg:col-span-5 bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/20 rounded-xl p-5 sm:p-6 space-y-5">
            <h2 className="font-serif text-xl text-[#F5E3D8]">Order Summary</h2>

            <div className="divide-y divide-[#F5E3D8]/15">
              {resolvedCheckoutItems.map((item) => (
                <div key={item.key} className="py-3 first:pt-0 flex justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-[#F5E3D8] leading-snug">{item.productName}</p>
                    <p className="text-xs text-[#F5E3D8]/70 mt-0.5">
                      {item.weight} · Qty {item.quantity} · <span className="font-mono">{item.sku}</span>
                      {item.variantSku ? ` (${item.variantSku})` : ''}
                    </p>
                  </div>
                  <div className="text-right shrink-0 tabular-nums">
                    <p className="font-semibold text-[#F5E3D8]">
                      {item.unitPrice !== null
                        ? formatINR(item.unitPrice * item.quantity)
                        : 'On request'}
                    </p>
                    {item.unitPrice !== null && (
                      <p className="text-[11px] text-[#F5E3D8]/70">{formatINR(item.unitPrice)} / unit</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Coupon Code Application Box */}
            <form onSubmit={handleApplyCoupon} className="pt-3 border-t border-[#F5E3D8]/15 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="checkout-coupon-input" className="text-xs font-semibold text-[#F5E3D8] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#E8C987]" />
                  <span>Have a Coupon Code?</span>
                </label>
                <Link
                  to="/spin-and-win"
                  className="text-[11px] font-medium text-[#E8C987] hover:underline"
                >
                  Spin &amp; Win
                </Link>
              </div>

              <div className="flex gap-2">
                <input
                  id="checkout-coupon-input"
                  type="text"
                  value={couponInput}
                  onChange={(e) => {
                    setCouponInput(e.target.value.toUpperCase());
                    setCouponError('');
                  }}
                  placeholder="Enter coupon code"
                  className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-lg bg-[#F5E3D8] text-[#263D2B] placeholder:text-[#263D2B]/50 focus:outline-none focus:ring-2 focus:ring-[#D4AF6A]"
                />
                <button
                  type="submit"
                  disabled={validatingCoupon}
                  className="px-4 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold uppercase tracking-wider transition-colors disabled:opacity-50"
                >
                  {validatingCoupon ? '...' : 'Apply'}
                </button>
              </div>

              {couponError && (
                <p
                  role="alert"
                  className="text-xs text-[#F5E3D8] bg-[#A66A3F]/35 border border-[#E8C987]/40 px-3 py-2 rounded-lg"
                >
                  {couponError}
                </p>
              )}

              {couponSuccess && appliedCoupon && (
                <p
                  role="status"
                  className="text-xs text-[#E8C987] bg-[#1D3021] border border-[#D4AF6A]/45 px-3 py-2 rounded-lg"
                >
                  {couponSuccess}
                </p>
              )}

              {appliedCoupon && (
                <div className="flex items-center justify-between gap-2 text-xs text-[#F5E3D8] bg-[#1D3021] border border-[#D4AF6A]/60 px-3 py-2 rounded-lg">
                  <span className="truncate">
                    Active: <strong className="font-mono text-[#E8C987]">{appliedCoupon.code}</strong> ({appliedCoupon.discountPercent}% off)
                  </span>
                  <button
                    type="button"
                    onClick={handleRemoveCoupon}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#A66A3F]/35 hover:bg-[#A66A3F] text-[#F5E3D8] text-[11px] font-semibold uppercase tracking-wider transition-colors shrink-0"
                  >
                    <X className="w-3 h-3" />
                    <span>Remove</span>
                  </button>
                </div>
              )}
            </form>

            {/* Clear Itemized Breakdown: Final Payable = Product Subtotal - Coupon Discount + Delivery Fee */}
            <div className="space-y-2 text-sm border-t border-[#F5E3D8]/15 pt-4">
              <div className="flex justify-between text-[#F5E3D8]/85">
                <span>Product Subtotal</span>
                <span className="tabular-nums font-medium text-[#F5E3D8]">
                  {subtotal > 0 ? formatINR(subtotal) : 'On confirmation'}
                </span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#E8C987] font-medium">
                  <span>
                    Coupon Discount{appliedCoupon ? ` (${appliedCoupon.code})` : ''}
                  </span>
                  <span className="tabular-nums">-{formatINR(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#F5E3D8]/85">
                <span>
                  {paymentMethod === 'cod' ? 'Delivery Fee (COD)' : 'Delivery Fee'}
                </span>
                <span className="tabular-nums font-medium text-[#F5E3D8]">
                  {paymentMethod === 'cod' ? formatINR(codFee) : '₹0 (Online / Prepaid)'}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#F5E3D8] pt-2.5 border-t border-[#F5E3D8]/20">
                <span>Final Payable Amount</span>
                <span className="tabular-nums text-[#E8C987]">
                  {subtotal > 0
                    ? formatINR(total)
                    : paymentMethod === 'cod'
                      ? `${formatINR(codFee)} + Product Price`
                      : 'Confirmed on WhatsApp'}
                </span>
              </div>
              {discountAmount > 0 && (
                <p className="text-[11px] text-[#F5E3D8]/70 pt-0.5">
                  Discount applied strictly to Product Subtotal. Delivery fee remains unchanged.
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
};
