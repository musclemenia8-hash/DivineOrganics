export type ProductImageSlotKey =
  | 'IMG-RAW-01'
  | 'IMG-RAW-02'
  | 'IMG-RAW-03'
  | 'IMG-JAR-01'
  | 'IMG-PACK-01';

export const PRODUCT_IMAGE_SLOTS: { key: ProductImageSlotKey; label: string; hint: string }[] = [
  { key: 'IMG-RAW-01', label: 'IMG-RAW-01', hint: 'Primary raw product photograph' },
  { key: 'IMG-RAW-02', label: 'IMG-RAW-02', hint: 'Secondary raw product angle' },
  { key: 'IMG-RAW-03', label: 'IMG-RAW-03', hint: 'Detail / texture raw photograph' },
  { key: 'IMG-JAR-01', label: 'IMG-JAR-01', hint: 'Jar or container presentation' },
  { key: 'IMG-PACK-01', label: 'IMG-PACK-01', hint: 'Pouch, packet, or gift pack' },
];

export type ProductImageMap = Partial<Record<ProductImageSlotKey, string>>;

export interface ProductVariant {
  id: string;
  name: string;
  weight: string;
  price: number | null;
  salePrice?: number | null;
  variantSku?: string;
  inventory: number | null;
  available: boolean;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  iconUrl?: string;
  order: number;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Product {
  id: string;
  sku: string;
  serial?: number;
  name: string;
  slug: string;
  categoryId: string;
  categoryName?: string;
  categorySlug: string;
  description?: string;
  shortDescription?: string;
  highlights?: string[];
  specifications?: Record<string, string>;
  ingredients?: string;
  origin?: string;
  images?: ProductImageMap;
  videoUrl?: string;
  variants?: ProductVariant[];
  status: 'active' | 'draft';
  availability: 'in_stock' | 'out_of_stock' | 'enquiry_only';
  isBestSeller: boolean;
  bestSellerBadgeText?: string;
  seoTitle?: string;
  seoDescription?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Review {
  id: string;
  customerName: string;
  rating: number;
  comment: string;
  productId?: string;
  productSku?: string;
  productName?: string;
  status: 'pending' | 'approved' | 'rejected';
  userId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CartItem {
  key: string; // productId::variantId
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  variantId: string;
  variantName: string;
  weight: string;
  variantSku?: string;
  unitPrice: number | null;
  quantity: number;
  imageUrl?: string;
}

export interface OrderItem {
  productId: string;
  productName: string;
  sku: string;
  variantName: string;
  weight: string;
  variantSku?: string;
  quantity: number;
  unitPrice: number | null;
  lineTotal: number | null;
}

export type OrderStatus =
  | 'pending_whatsapp'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type PaymentMethod = 'prepaid' | 'cod';

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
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
  hasPendingPricing?: boolean;
  status: OrderStatus;
  channel: 'whatsapp_buy_now' | 'whatsapp_cart';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface HeroVideoSlot {
  id: string;
  slotIndex: number;
  productLabel: string;
  title: string;
  url: string;
  posterUrl?: string;
}

export interface HeroImageSlot {
  id: string;
  slotIndex: number;
  title: string;
  url: string;
  alt: string;
}

export interface CollageSlot {
  id: string;
  slotIndex: number;
  title: string;
  caption?: string;
  url: string;
  objectPosition?: string;
}

export interface FooterMediaItem {
  id: string;
  slotType: 'kashmir_image' | 'product_image_1' | 'product_image_2' | 'video';
  label: string;
  url: string;
  posterUrl?: string;
}

export interface StorefrontSettings {
  brandName: string;
  logoUrl: string;
  businessMobile: string;
  whatsappNumber: string;
  businessEmail: string;
  instagramHandle: string;
  instagramUrl: string;
  facebookUrl: string;
  youtubeUrl: string;
  otherSocialUrl: string;
  announcementEnabled: boolean;
  announcementMessages: string[];
  announcementBg: string;
  announcementText: string;
  announcementSpeedSec: number;
  heroHeading: string;
  heroDescription: string;
  collageHeading: string;
  collageDescription: string;
  videoShowcaseHeading: string;
  videoShowcaseDescription: string;
  footerDescription: string;
}

export interface MediaSettings {
  heroSlideDurationMs: number;
  heroVideos: HeroVideoSlot[]; // Strict 4 video slots followed by 4 image slots (Total: 8)
  heroImages: HeroImageSlot[]; // Strict 4 image slots
  collageImages: CollageSlot[]; // Strict 4 square slots (2x2)
  promoBanner: {
    id: string; // PROMO-BANNER-01
    active: boolean;
    imageUrl: string;
    destinationUrl: string;
    altText: string;
  };
  videoShowcaseIndex: number; // 0..3 index referencing heroVideos
  footerMedia: FooterMediaItem[]; // 1 Kashmir image, 2 product images, 1 video
}

export interface SpinReward {
  id: string;
  label: string;
  discountPercent: number;
  probability: number;
  minOrderAmount: number;
}

export interface SpinWinSettings {
  enabled: boolean;
  validityDays: number;
  heading: string;
  subheading: string;
  rewards: SpinReward[];
}

export interface PolicyFaqItem {
  question: string;
  answer: string;
}

export interface PoliciesSettings {
  aboutUs: string;
  privacyPolicy: string;
  shippingPolicy: string;
  returnsRefundPolicy: string;
  termsAndConditions: string;
  faqs: PolicyFaqItem[];
}

export interface Coupon {
  id: string;
  code: string;
  discountPercent: number;
  minOrderAmount?: number;
  maxUses?: number;
  usedCount?: number;
  active: boolean;
  expiresAt?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PriceVerificationStatus =
  | 'Pending Analysis'
  | 'Product Identified'
  | 'Weight Identified'
  | 'Price Extracted'
  | 'Cross-Verification Pending'
  | 'Conflict Detected'
  | 'Manual Verification Required'
  | 'Verified'
  | 'Approved for Publishing'
  | 'Published';

export interface PriceVerificationRecord {
  id: string;
  productId?: string;
  sku: string;
  productName: string;
  variantLabel: string;
  weight: string;
  existingPrice: number | null;
  proposedPrice: number | null;
  proposedMrp?: number | null;
  sourceName: string;
  sourceType: 'image' | 'pdf' | 'csv' | 'text' | 'manual';
  sourcePreviewUrl?: string;
  extractedRawText?: string;
  conflictReason?: string;
  status: PriceVerificationStatus;
  confidence?: number;
  reviewedBy?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PriceHistoryEntry {
  id: string;
  productId: string;
  sku: string;
  productName: string;
  variantName: string;
  weight: string;
  previousPrice: number | null;
  newPrice: number | null;
  source: string;
  approvalStatus: 'Approved & Published' | 'Manual Update' | 'Rejected';
  adminEmail: string;
  notes?: string;
  createdAt?: unknown;
}
