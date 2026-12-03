import { OrderItem, PaymentMethod } from '../types';
import { formatINR } from './validation';

export interface WhatsAppOrderPayload {
  orderNumber: string;
  customerName: string;
  mobile: string;
  address: string;
  city: string;
  state: string;
  pinCode: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount?: number;
  couponCode?: string;
  paymentMethod?: PaymentMethod;
  codFee?: number;
  total: number;
  hasPendingPricing: boolean;
  whatsappNumber: string;
}

export function normalizeWhatsAppDigits(rawNumber: string): string {
  const digits = rawNumber.replace(/[^0-9]/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits || '917006804849';
}

export function buildWhatsAppOrderMessage(payload: WhatsAppOrderPayload): string {
  const isCod = payload.paymentMethod === 'cod';
  const codFee = isCod ? (typeof payload.codFee === 'number' ? payload.codFee : 100) : 0;

  const lines: string[] = [
    '*DIVINE ORGANICS — NEW ORDER REQUEST*',
    `Order Reference: ${payload.orderNumber}`,
    `Payment Method: ${isCod ? 'Cash on Delivery (COD)' : 'Online / Prepaid (UPI / Bank Transfer)'}`,
    '',
    '*Customer Details*',
    `Name: ${payload.customerName}`,
    `Mobile: ${payload.mobile}`,
    `Address: ${payload.address}`,
    `City: ${payload.city}`,
    `State: ${payload.state}`,
    `PIN Code: ${payload.pinCode}`,
    '',
    '*Order Summary*',
  ];

  payload.items.forEach((item, idx) => {
    const unitLabel = item.unitPrice !== null ? formatINR(item.unitPrice) : 'Price on confirmation';
    const totalLabel = item.lineTotal !== null ? formatINR(item.lineTotal) : 'Price on confirmation';
    lines.push(`${idx + 1}. ${item.productName}`);
    lines.push(`   SKU: ${item.sku}${item.variantSku ? ` | Variant SKU: ${item.variantSku}` : ''}`);
    lines.push(`   Weight / Pack: ${item.weight} (${item.variantName})`);
    lines.push(`   Qty: ${item.quantity} × ${unitLabel} = ${totalLabel}`);
  });

  lines.push('');
  if (payload.hasPendingPricing && payload.subtotal === 0) {
    if (isCod) {
      lines.push(`Delivery Fee (COD): ${formatINR(codFee)}`);
    }
    lines.push('*Estimated Total:* Product price to be confirmed by Divine Organics');
  } else {
    lines.push(`Product Subtotal: ${formatINR(payload.subtotal)}`);
    if (payload.couponCode && payload.discountAmount && payload.discountAmount > 0) {
      lines.push(`Coupon Discount (${payload.couponCode}): -${formatINR(payload.discountAmount)}`);
    }
    lines.push(
      isCod
        ? `Delivery Fee (COD): ${formatINR(codFee)}`
        : 'Delivery Fee: ₹0 (Online / Prepaid)'
    );
    lines.push(
      `*Final Payable Amount:* ${formatINR(payload.total)}${
        payload.hasPendingPricing ? ' (+ unpriced items to be confirmed)' : ''
      }`
    );
  }

  lines.push('');
  lines.push('Please confirm availability, final total, and dispatch timeline.');

  return lines.join('\n');
}

export function buildWhatsAppDeepLink(payload: WhatsAppOrderPayload): string {
  const phone = normalizeWhatsAppDigits(payload.whatsappNumber);
  const message = buildWhatsAppOrderMessage(payload);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function buildWhatsAppUrl(whatsappNumber: string, message: string): string {
  const phone = normalizeWhatsAppDigits(whatsappNumber);
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
