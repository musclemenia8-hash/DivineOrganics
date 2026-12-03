export const ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const SLUG_PATTERN = /^[a-z0-9-]+$/;
export const SKU_PATTERN = /^[A-Z0-9-]+$/;
export const INDIAN_MOBILE_PATTERN = /^(?:\+?91[\s-]?)?[6-9]\d{9}$/;
export const INDIAN_PIN_PATTERN = /^[1-9][0-9]{5}$/;

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 120);
}

export function sanitizeSku(input: string): string {
  return input
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

export function isSafeMediaUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeDestinationUrl(url: string | undefined | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (trimmed.startsWith('/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateIndianMobile(mobile: string): boolean {
  const cleaned = mobile.trim().replace(/[\s-]+/g, '');
  return INDIAN_MOBILE_PATTERN.test(cleaned);
}

export function validateIndianPinCode(pin: string): boolean {
  return INDIAN_PIN_PATTERN.test(pin.trim());
}

export function formatINR(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) {
    return 'Price on request';
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const formatInr = formatINR;

export function getProductPriceSummary(variants?: { price: number | null; salePrice?: number | null; available: boolean }[]): {
  hasPrice: boolean;
  minPrice: number | null;
  maxPrice: number | null;
  displayText: string;
} {
  if (!variants || variants.length === 0) {
    return { hasPrice: false, minPrice: null, maxPrice: null, displayText: 'Price on request' };
  }
  const priced = variants
    .map((v) => (v.salePrice && v.salePrice > 0 ? v.salePrice : v.price))
    .filter((p): p is number => typeof p === 'number' && p > 0);

  if (priced.length === 0) {
    return { hasPrice: false, minPrice: null, maxPrice: null, displayText: 'Price on request' };
  }

  const minPrice = Math.min(...priced);
  const maxPrice = Math.max(...priced);
  if (minPrice === maxPrice) {
    return { hasPrice: true, minPrice, maxPrice, displayText: formatINR(minPrice) };
  }
  return {
    hasPrice: true,
    minPrice,
    maxPrice,
    displayText: `${formatINR(minPrice)} – ${formatINR(maxPrice)}`,
  };
}
