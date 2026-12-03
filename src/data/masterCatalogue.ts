import {
  Category,
  MediaSettings,
  PoliciesSettings,
  PriceVerificationRecord,
  Product,
  ProductVariant,
  SpinWinSettings,
  StorefrontSettings,
} from '../types';
import { slugify } from '../lib/validation';
import {
  OFFICIAL_BRAND_LOGO_URL,
  VERIFIED_CATEGORY_COVERS,
  VERIFIED_KASHMIR_HERITAGE_IMAGES,
  VERIFIED_PRODUCT_IMAGES,
} from './uploadedBatchCatalog';

export const ADMIN_EMAILS = ['divineorganics062@gmail.com', 'musclemenia8@gmail.com'];

export const DEFAULT_STOREFRONT_SETTINGS: StorefrontSettings = {
  brandName: 'DIVINE ORGANICS',
  logoUrl: OFFICIAL_BRAND_LOGO_URL,
  businessMobile: '+91 7006804849',
  whatsappNumber: '+91 7006804849',
  businessEmail: 'divineorganics062@gmail.com',
  instagramHandle: '@divineorganics62',
  instagramUrl: 'https://www.instagram.com/divineorganics62/',
  facebookUrl: 'https://www.facebook.com/share/1J2BucWHwE/',
  youtubeUrl: '',
  otherSocialUrl: '',
  announcementEnabled: true,
  announcementMessages: [
    'Pan India Delivery',
    'Premium Quality Products',
    'Assured Shipping',
    'Natural Product Selection',
  ],
  announcementBg: '#263D2B',
  announcementText: '#F5E3D8',
  announcementSpeedSec: 34,
  heroHeading: 'Rooted in the Valleys of Kashmir',
  heroDescription:
    'Thoughtfully sourced dry fruits, saffron, pure valley honey, whole spices, and botanical treasures — curated for purity, provenance, and everyday nourishment.',
  collageHeading: 'From the Heart of Kashmir',
  collageDescription:
    'High-altitude orchards, timeless harvests, and quiet craftsmanship reflected in every jar and parcel.',
  videoShowcaseHeading: 'Craft & Provenance in Motion',
  videoShowcaseDescription:
    'A closer look at the natural texture, colour, and careful selection behind Divine Organics.',
  footerDescription:
    'A Kashmir-inspired natural products house dedicated to quality dry fruits, saffron, honey, spices, botanicals, oils, and skincare across India.',
};

// Optimized Branded Product Videos & Posters
// Desktop 720p H.264 faststart + lightweight 480p mobile/slow-internet H.264 streams + instant posters
export const VERIFIED_PRODUCT_VIDEOS: Record<
  string,
  { url: string; mobileUrl: string; posterUrl: string }
> = {
  'DRY-ALM-005': {
    url: '/assets/optimized/almonds_v2_web.mp4',
    mobileUrl: '/assets/optimized/almonds_v2_mobile.mp4',
    posterUrl: '/assets/optimized/almonds_v2_poster.jpg',
  },
  'DRY-WAL-006': {
    url: '/assets/optimized/VN20261202_215017_c57f7d7b_web.mp4',
    mobileUrl: '/assets/optimized/VN20261202_215017_c57f7d7b_mobile.mp4',
    posterUrl: '/assets/optimized/VN20261202_215017_c57f7d7b_poster.jpg',
  },
  'SAF-KES-018': {
    url: '/assets/optimized/saffron_v2_web.mp4',
    mobileUrl: '/assets/optimized/saffron_v2_mobile.mp4',
    posterUrl: '/assets/optimized/saffron_v2_poster.jpg',
  },
  'SAF-SHI-019': {
    url: '/assets/optimized/VN20261202_214632_181da57c_web.mp4',
    mobileUrl: '/assets/optimized/VN20261202_214632_181da57c_mobile.mp4',
    posterUrl: '/assets/optimized/VN20261202_214632_181da57c_poster.jpg',
  },
  'HNY-ACA-043': {
    url: '/assets/optimized/VN20261202_215426_6e5a7088_web.mp4',
    mobileUrl: '/assets/optimized/VN20261202_215426_6e5a7088_mobile.mp4',
    posterUrl: '/assets/optimized/VN20261202_215426_6e5a7088_poster.jpg',
  },
  'HNY-VRA-047': {
    url: '/assets/optimized/VN20261202_220802_063730a8_web.mp4',
    mobileUrl: '/assets/optimized/VN20261202_220802_063730a8_mobile.mp4',
    posterUrl: '/assets/optimized/VN20261202_220802_063730a8_poster.jpg',
  },
};

// STRICT HERO SEQUENCE: EXACTLY 4 VIDEOS FOLLOWED BY 4 IMAGES (TOTAL: 8 ITEMS)
export const DEFAULT_MEDIA_SETTINGS: MediaSettings = {
  heroSlideDurationMs: 4500,
  heroVideos: [
    {
      id: 'HERO-VID-01',
      slotIndex: 0,
      productLabel: 'Kashmiri Mamra Almonds',
      title: 'Kashmiri Mamra Almonds',
      url: VERIFIED_PRODUCT_VIDEOS['DRY-ALM-005'].url,
      posterUrl: VERIFIED_PRODUCT_VIDEOS['DRY-ALM-005'].posterUrl,
    },
    {
      id: 'HERO-VID-02',
      slotIndex: 1,
      productLabel: 'Kashmiri Saffron',
      title: 'Pure Kashmiri Saffron Strands',
      url: VERIFIED_PRODUCT_VIDEOS['SAF-KES-018'].url,
      posterUrl: VERIFIED_PRODUCT_VIDEOS['SAF-KES-018'].posterUrl,
    },
    {
      id: 'HERO-VID-03',
      slotIndex: 2,
      productLabel: 'Acacia Honey',
      title: 'Pure Kashmir Acacia Honey',
      url: VERIFIED_PRODUCT_VIDEOS['HNY-ACA-043'].url,
      posterUrl: VERIFIED_PRODUCT_VIDEOS['HNY-ACA-043'].posterUrl,
    },
    {
      id: 'HERO-VID-04',
      slotIndex: 3,
      productLabel: 'Kashmiri Walnuts',
      title: 'Kashmiri Walnuts & Kernels',
      url: VERIFIED_PRODUCT_VIDEOS['DRY-WAL-006'].url,
      posterUrl: VERIFIED_PRODUCT_VIDEOS['DRY-WAL-006'].posterUrl,
    },
  ],
  heroImages: VERIFIED_KASHMIR_HERITAGE_IMAGES.map((item, idx) => ({
    id: item.heroId,
    slotIndex: idx,
    title: item.title,
    url: item.url,
    alt: item.alt,
  })),
  // Exact 4 square tiles for zero-gap 2x2 Kashmir Collage (Zero brand logos overlaid)
  collageImages: VERIFIED_KASHMIR_HERITAGE_IMAGES.map((item, idx) => ({
    id: item.id,
    slotIndex: idx,
    title: item.title,
    caption: item.caption,
    url: item.url,
    objectPosition: '50% 50%',
  })),
  promoBanner: {
    id: 'PROMO-BANNER-01',
    active: true,
    imageUrl: '',
    destinationUrl: '/products',
    altText: 'Divine Organics Promotional Feature',
  },
  videoShowcaseIndex: 0,
  footerMedia: [
    {
      id: 'FOOTER-MEDIA-01',
      slotType: 'kashmir_image',
      label: 'Pampore Saffron Heritage',
      url: VERIFIED_KASHMIR_HERITAGE_IMAGES[1].url,
    },
    {
      id: 'FOOTER-MEDIA-02',
      slotType: 'product_image_1',
      label: 'Pure Kashmiri Saffron',
      url: '/assets/aistudio/1796116411409_c87931f8.jpg',
    },
    {
      id: 'FOOTER-MEDIA-03',
      slotType: 'product_image_2',
      label: 'Dried Cranberries Jar',
      url: '/assets/aistudio/1796112537248_a2eee297.png',
    },
    {
      id: 'FOOTER-MEDIA-04',
      slotType: 'video',
      label: 'Brand Film Highlight',
      url: VERIFIED_PRODUCT_VIDEOS['SAF-KES-018'].url,
      posterUrl: VERIFIED_PRODUCT_VIDEOS['SAF-KES-018'].posterUrl,
    },
  ],
};

export const DEFAULT_SPIN_WIN_SETTINGS: SpinWinSettings = {
  enabled: true,
  validityDays: 7,
  heading: 'Spin & Win — Divine Organics Privilege',
  subheading:
    'Unlock an exclusive one-time courtesy discount on our pure Kashmiri dry fruits, saffron, honey, and botanical essentials.',
  rewards: [
    { id: 'r1', label: '2% OFF', discountPercent: 2, probability: 30, minOrderAmount: 499 },
    { id: 'r2', label: '5% OFF', discountPercent: 5, probability: 16, minOrderAmount: 999 },
    { id: 'r3', label: '3% OFF', discountPercent: 3, probability: 25, minOrderAmount: 599 },
    { id: 'r4', label: '8% OFF', discountPercent: 8, probability: 7, minOrderAmount: 1499 },
    { id: 'r5', label: '4% OFF', discountPercent: 4, probability: 18, minOrderAmount: 799 },
    { id: 'r6', label: '10% OFF', discountPercent: 10, probability: 4, minOrderAmount: 1999 },
  ],
};

export const DEFAULT_POLICIES_SETTINGS: PoliciesSettings = {
  aboutUs:
    'DIVINE ORGANICS brings together carefully chosen dry fruits, Kashmiri saffron, pure valley honey, whole spices, herbal botanicals, cold-pressed oils, and Raya botanical skincare.\n\n[Business Owner Note: Update this About Us narrative anytime through Admin Dashboard → Website Settings → Policies & Pages.]',
  privacyPolicy:
    'Privacy Policy — Placeholder Pending Business Owner Confirmation.\n\nDivine Organics respects your privacy. Customer contact details, shipping addresses, and order records submitted during checkout are used solely to process, confirm, and deliver your orders via WhatsApp and Pan India shipping partners.\n\n[Edit this official policy text in Admin Dashboard → Website Settings → Policies & Pages.]',
  shippingPolicy:
    'Shipping Policy — Placeholder Pending Business Owner Confirmation.\n\nDivine Organics offers Pan India Delivery with careful protective packaging. Specific dispatch timelines, courier partners, and shipping charges will be updated here once confirmed by the business owner.\n\n[Edit this official policy text in Admin Dashboard → Website Settings → Policies & Pages.]',
  returnsRefundPolicy:
    'Returns & Refund Policy — Placeholder Pending Business Owner Confirmation.\n\nBecause natural food products are perishable consumables, specific eligibility terms for damaged, incorrect, or missing items will be published here once confirmed by Divine Organics.\n\nFor order assistance, contact +91 7006804849 or divineorganics062@gmail.com.',
  termsAndConditions:
    'Terms & Conditions — Placeholder Pending Business Owner Confirmation.\n\nAll orders placed through the Divine Organics website via WhatsApp checkout are subject to product availability, weight confirmation, and final pricing verification by our team.\n\n[Edit this official policy text in Admin Dashboard → Website Settings → Policies & Pages.]',
  faqs: [
    {
      question: 'How do I place an order on DIVINE ORGANICS?',
      answer:
        'Select your preferred product and weight option, add it to your bag or click Buy Now, fill in your Indian delivery details, and review your pre-filled order message directly in WhatsApp (+91 7006804849) to send and confirm with our team.',
    },
    {
      question: 'Do you deliver across India?',
      answer:
        'Yes, Divine Organics supports Pan India Delivery. Enter your 6-digit Indian PIN code at checkout and our team will confirm dispatch details over WhatsApp.',
    },
    {
      question: 'Why do some products show "Price on request"?',
      answer:
        'Our master catalogue is actively verified by the Divine Organics team as fresh seasonal harvests arrive. You can still add these products to your cart or send an instant WhatsApp enquiry to receive current harvest pricing.',
    },
    {
      question: 'How can I inquire about bulk orders?',
      answer:
        'Message us directly on WhatsApp at +91 7006804849 or email divineorganics062@gmail.com for bulk order enquiries and assistance.',
    },
  ],
};

// Discontinued categories & SKUs strictly excluded from storefront, navigation, search, and Firestore reads
export const REMOVED_CATEGORY_IDS = new Set<string>(['cat-gift-packs-collections']);
export const REMOVED_CATEGORY_SLUGS = new Set<string>(['gift-packs-and-special-collections']);
export const REMOVED_PRODUCT_SKUS = new Set<string>([
  'BER-STR-092', // Strawberry
  'HRB-HIB-067', // Hibiscus Flower
  'OIL-RSW-080', // Rose Water
  'GFT-PGP-084',
  'GFT-CGH-085',
  'GFT-PTM-086',
  'GFT-PMS-087',
  'GFT-RAM-088',
  'GFT-WED-089',
  'GFT-FES-090',
  'GFT-BLK-091',
]);

// SKUs with official owner-confirmed pricing & naming updates that must override stale Firestore cache
export const AUTHORITATIVE_UPDATED_SKUS = new Set<string>([
  // Updated Dates Collection
  'SED-KAL-029',
  'SED-MED-030',
  'SED-AJW-031',
  'SED-MAB-032',
  'SED-SUK-033',
  // Updated Herbal Products
  'SPC-MSR-057',
  'SPC-MSP-058',
  'HRB-ASH-059',
  'HRB-SHA-060',
  'HRB-GUC-061',
  // Updated Raya Skincare Collection
  'OIL-SFC-077',
  'OIL-SFS-078',
  'OIL-SFW-079',
  'OIL-SLB-081',
  'OIL-BLB-082',
  'OIL-SSP-083',
]);

// Raya Skincare SKUs whose newly uploaded verified photographs must replace outdated images cleanly
export const AUTHORITATIVE_RAYA_IMAGE_SKUS = new Set<string>([
  'OIL-SFC-077',
  'OIL-SFS-078',
  'OIL-SFW-079',
  'OIL-SLB-081',
  'OIL-BLB-082',
  'OIL-SSP-083',
]);

// Official 9 Categories directly derived from divine_organics_updated_master_catalogue_aabbe379.pdf
export const MASTER_CATEGORIES: Category[] = [
  {
    id: 'cat-dry-fruits-nuts',
    name: 'Dry Fruits & Nuts',
    slug: 'dry-fruits-and-nuts',
    description: 'Kashmiri Mamra almonds, walnuts, pistachios, cashews, figs, apricots, and specialty nuts.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-dry-fruits-nuts'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-dry-fruits-nuts'].iconUrl,
    order: 1,
    active: true,
  },
  {
    id: 'cat-saffron-kashmiri-specialities',
    name: 'Saffron & Kashmiri Specialities',
    slug: 'saffron-and-kashmiri-specialities',
    description: 'Kashmiri saffron, Himalayan Shilajit, traditional Kehwa, and mountain berry juices.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-saffron-kashmiri-specialities'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-saffron-kashmiri-specialities'].iconUrl,
    order: 2,
    active: true,
  },
  {
    id: 'cat-seeds-dates',
    name: 'Seeds & Dates',
    slug: 'seeds-and-dates',
    description: 'Nutrient-rich pumpkin, sunflower, chia, flax, nigella seeds, and curated date varieties.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-seeds-dates'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-seeds-dates'].iconUrl,
    order: 3,
    active: true,
  },
  {
    id: 'cat-dried-fruits-berries',
    name: 'Dried Fruits & Berries',
    slug: 'dried-fruits-and-berries',
    description: 'Cranberries, blueberries, blackberries, goji berries, and naturally dried orchard fruits.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-dried-fruits-berries'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-dried-fruits-berries'].iconUrl,
    order: 4,
    active: true,
  },
  {
    id: 'cat-honey',
    name: 'Honey',
    slug: 'honey',
    description: 'Acacia, Multiflora, Saffron, Black Forest honey, and signature HoneyVora blends.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-honey'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-honey'].iconUrl,
    order: 5,
    active: true,
  },
  {
    id: 'cat-spices-pantry',
    name: 'Spices & Pantry',
    slug: 'spices-and-pantry',
    description: 'Kashmiri Red Chili, Shahi Jeera, Kashmiri Rajma, Masala Tiki, cardamom, cinnamon, Asafoetida, and Musli.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-spices-pantry'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-spices-pantry'].iconUrl,
    order: 6,
    active: true,
  },
  {
    id: 'cat-herbs-botanicals',
    name: 'Herbs & Botanicals',
    slug: 'herbs-and-botanicals',
    description: 'Ashwagandha Powder, Shatavari, Gucchi Mushroom, Keeda Jadi, Himalayan Garlic, Dried Rose Petal, and Rose Gulkand.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-herbs-botanicals'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-herbs-botanicals'].iconUrl,
    order: 7,
    active: true,
  },
  {
    id: 'cat-oils-personal-care',
    name: 'Oils & Personal Care',
    slug: 'oils-and-personal-care',
    description: 'Walnut, almond, apricot, lavender, saffron, sea buckthorn, olive, black seed oils, and the Raya Skincare Collection.',
    imageUrl: VERIFIED_CATEGORY_COVERS['cat-oils-personal-care'].imageUrl,
    iconUrl: VERIFIED_CATEGORY_COVERS['cat-oils-personal-care'].iconUrl,
    order: 8,
    active: true,
  },
];

interface RawCatalogueRow {
  serial: number;
  name: string;
  sku: string;
  categoryId: string;
  isBestSeller?: boolean;
  origin?: string;
}

const RAW_MASTER_PRODUCTS: RawCatalogueRow[] = [
  // Dry Fruits & Nuts (5–17)
  { serial: 5, name: 'Kashmiri Mamra Almonds', sku: 'DRY-ALM-005', categoryId: 'cat-dry-fruits-nuts', isBestSeller: true, origin: 'Kashmir' },
  { serial: 6, name: 'Walnuts — In Shell & Kernels', sku: 'DRY-WAL-006', categoryId: 'cat-dry-fruits-nuts', isBestSeller: true, origin: 'Kashmir' },
  { serial: 7, name: 'Pistachios', sku: 'DRY-PIS-007', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 8, name: 'Cashews', sku: 'DRY-KAJ-008', categoryId: 'cat-dry-fruits-nuts', isBestSeller: true },
  { serial: 9, name: 'Dry Figs', sku: 'DRY-FIG-009', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 10, name: 'Kishmish — Black & Golden', sku: 'DRY-KIS-010', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 11, name: 'Munakka', sku: 'DRY-MUN-011', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 12, name: 'White Apricots', sku: 'DRY-WAP-012', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 13, name: 'Ladakhi Apricots', sku: 'DRY-LAP-013', categoryId: 'cat-dry-fruits-nuts', origin: 'Ladakh' },
  { serial: 14, name: 'Macadamia Nuts', sku: 'DRY-MAC-014', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 15, name: 'Pecan Nuts (Shahi Akhrot)', sku: 'DRY-PEC-015', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 16, name: 'Chilgoza (Pine Nuts)', sku: 'DRY-CHI-016', categoryId: 'cat-dry-fruits-nuts' },
  { serial: 17, name: 'Makhana (Fox Nuts)', sku: 'DRY-MAK-017', categoryId: 'cat-dry-fruits-nuts' },

  // Saffron & Kashmiri Specialities (18–22)
  { serial: 18, name: 'Kashmiri Saffron', sku: 'SAF-KES-018', categoryId: 'cat-saffron-kashmiri-specialities', isBestSeller: true, origin: 'Kashmir' },
  { serial: 19, name: 'Himalayan Shilajit', sku: 'SAF-SHI-019', categoryId: 'cat-saffron-kashmiri-specialities', origin: 'Himalayas' },
  { serial: 20, name: 'Kashmiri Kahwa', sku: 'SAF-KEH-020', categoryId: 'cat-saffron-kashmiri-specialities', origin: 'Kashmir' },
  { serial: 21, name: 'Sea Buckthorn Juice', sku: 'SAF-SBJ-021', categoryId: 'cat-saffron-kashmiri-specialities' },
  { serial: 22, name: 'Mixed Berries Juice', sku: 'SAF-MBJ-022', categoryId: 'cat-saffron-kashmiri-specialities' },

  // Seeds & Dates (23–33)
  { serial: 23, name: 'Pumpkin Seeds', sku: 'SED-PUM-023', categoryId: 'cat-seeds-dates' },
  { serial: 24, name: 'Sunflower Seeds', sku: 'SED-SUN-024', categoryId: 'cat-seeds-dates' },
  { serial: 25, name: 'Chia Seeds', sku: 'SED-CHI-025', categoryId: 'cat-seeds-dates' },
  { serial: 26, name: 'Flax Seeds', sku: 'SED-FLX-026', categoryId: 'cat-seeds-dates' },
  { serial: 27, name: 'Black Seeds (Nigella Seeds)', sku: 'SED-BLK-027', categoryId: 'cat-seeds-dates' },
  { serial: 28, name: 'Melon Seeds', sku: 'SED-MEL-028', categoryId: 'cat-seeds-dates' },
  { serial: 29, name: 'Kalmi Dates', sku: 'SED-KAL-029', categoryId: 'cat-seeds-dates' },
  { serial: 30, name: 'Medjool Dates', sku: 'SED-MED-030', categoryId: 'cat-seeds-dates' },
  { serial: 31, name: 'Ajwa Dates', sku: 'SED-AJW-031', categoryId: 'cat-seeds-dates' },
  { serial: 32, name: 'Mabroom Dates', sku: 'SED-MAB-032', categoryId: 'cat-seeds-dates' },
  { serial: 33, name: 'Sukhri Dates', sku: 'SED-SUK-033', categoryId: 'cat-seeds-dates' },

  // Dried Fruits & Berries (34–42)
  { serial: 34, name: 'Cranberries', sku: 'BER-CRN-034', categoryId: 'cat-dried-fruits-berries', isBestSeller: true },
  { serial: 35, name: 'Blueberries', sku: 'BER-BLU-035', categoryId: 'cat-dried-fruits-berries' },
  { serial: 36, name: 'Blackberries', sku: 'BER-BLK-036', categoryId: 'cat-dried-fruits-berries' },
  { serial: 37, name: 'Goji Berries', sku: 'BER-GOJ-037', categoryId: 'cat-dried-fruits-berries' },
  { serial: 38, name: 'Dried Peaches (Red, Yellow & Green)', sku: 'BER-PCH-038', categoryId: 'cat-dried-fruits-berries' },
  { serial: 39, name: 'Dried Kiwi', sku: 'BER-KIW-039', categoryId: 'cat-dried-fruits-berries' },
  { serial: 40, name: 'Dried Mango', sku: 'BER-MNG-040', categoryId: 'cat-dried-fruits-berries' },
  { serial: 41, name: 'Dried Pineapple', sku: 'BER-PIN-041', categoryId: 'cat-dried-fruits-berries' },
  { serial: 42, name: 'Dried Cherries', sku: 'BER-CHR-042', categoryId: 'cat-dried-fruits-berries' },

  // Honey (43–48)
  { serial: 43, name: 'Acacia Honey', sku: 'HNY-ACA-043', categoryId: 'cat-honey', isBestSeller: true, origin: 'Kashmir' },
  { serial: 44, name: 'Multiflora Honey', sku: 'HNY-MUL-044', categoryId: 'cat-honey' },
  { serial: 45, name: 'Saffron Honey', sku: 'HNY-SAF-045', categoryId: 'cat-honey', origin: 'Kashmir' },
  { serial: 46, name: 'Black Forest Honey', sku: 'HNY-BFR-046', categoryId: 'cat-honey' },
  { serial: 47, name: 'HoneyVora (Dry Fruits with Honey)', sku: 'HNY-VRA-047', categoryId: 'cat-honey' },
  { serial: 48, name: 'HoneyVora Royal Blend (Dry Fruits with Honey, Saffron & Shilajit)', sku: 'HNY-VRR-048', categoryId: 'cat-honey' },

  // Spices & Pantry (49–58) — Musli Raw & Musli Powder strictly separate; Cardamoms & Cinnamon separate
  { serial: 49, name: 'Kashmiri Red Chili', sku: 'SPC-RCH-049', categoryId: 'cat-spices-pantry', origin: 'Kashmir' },
  { serial: 50, name: 'Shahi Jeera', sku: 'SPC-ZEE-050', categoryId: 'cat-spices-pantry' },
  { serial: 51, name: 'Kashmiri Rajma', sku: 'SPC-RAJ-051', categoryId: 'cat-spices-pantry', origin: 'Kashmir' },
  { serial: 52, name: 'Masala Tiki', sku: 'SPC-MTK-052', categoryId: 'cat-spices-pantry', origin: 'Kashmir' },
  { serial: 53, name: 'Green Cardamom', sku: 'SPC-GCR-053', categoryId: 'cat-spices-pantry', isBestSeller: true },
  { serial: 54, name: 'Black Cardamom', sku: 'SPC-BCR-054', categoryId: 'cat-spices-pantry' },
  { serial: 55, name: 'Cinnamon', sku: 'SPC-CIN-055', categoryId: 'cat-spices-pantry' },
  { serial: 56, name: 'Asafoetida', sku: 'SPC-HNG-056', categoryId: 'cat-spices-pantry' },
  { serial: 57, name: 'Musli Raw', sku: 'SPC-MSR-057', categoryId: 'cat-spices-pantry' },
  { serial: 58, name: 'Musli Powder', sku: 'SPC-MSP-058', categoryId: 'cat-spices-pantry' },

  // Herbs & Botanicals (59–68, excluding removed Hibiscus Flower)
  { serial: 59, name: 'Ashwagandha Powder', sku: 'HRB-ASH-059', categoryId: 'cat-herbs-botanicals' },
  { serial: 60, name: 'Shatavari', sku: 'HRB-SHA-060', categoryId: 'cat-herbs-botanicals' },
  { serial: 61, name: 'Gucchi Mushroom', sku: 'HRB-GUC-061', categoryId: 'cat-herbs-botanicals', origin: 'Himalayas' },
  { serial: 62, name: 'Keeda Jadi', sku: 'HRB-KDJ-062', categoryId: 'cat-herbs-botanicals', origin: 'Himalayas' },
  { serial: 63, name: 'Himalayan Garlic', sku: 'HRB-GAR-063', categoryId: 'cat-herbs-botanicals', origin: 'Himalayas' },
  { serial: 64, name: 'Sea Buckthorn Berries', sku: 'HRB-SBB-064', categoryId: 'cat-herbs-botanicals' },
  { serial: 65, name: 'Himalayan Herbal Tea', sku: 'HRB-HTE-065', categoryId: 'cat-herbs-botanicals', origin: 'Himalayas' },
  { serial: 66, name: 'Dried Rose Petal', sku: 'HRB-ROS-066', categoryId: 'cat-herbs-botanicals' },
  { serial: 68, name: 'Rose Gulkand', sku: 'HRB-GUL-068', categoryId: 'cat-herbs-botanicals' },

  // Oils & Personal Care (69–83, including Raya Skincare Collection; excluding removed Rose Water)
  { serial: 69, name: 'Walnut Oil', sku: 'OIL-WAL-069', categoryId: 'cat-oils-personal-care' },
  { serial: 70, name: 'Almond Oil', sku: 'OIL-ALM-070', categoryId: 'cat-oils-personal-care' },
  { serial: 71, name: 'Apricot Kernel Oil', sku: 'OIL-APR-071', categoryId: 'cat-oils-personal-care' },
  { serial: 72, name: 'Lavender Oil', sku: 'OIL-LAV-072', categoryId: 'cat-oils-personal-care' },
  { serial: 73, name: 'Saffron Oil', sku: 'OIL-SAF-073', categoryId: 'cat-oils-personal-care' },
  { serial: 74, name: 'Sea Buckthorn Oil', sku: 'OIL-SBO-074', categoryId: 'cat-oils-personal-care' },
  { serial: 75, name: 'Olive Oil (Zaitoon Oil)', sku: 'OIL-OLV-075', categoryId: 'cat-oils-personal-care' },
  { serial: 76, name: 'Black Seed Oil (Kalonji Oil)', sku: 'OIL-KLJ-076', categoryId: 'cat-oils-personal-care' },
  { serial: 77, name: 'Raya Saffron Face Cream', sku: 'OIL-SFC-077', categoryId: 'cat-oils-personal-care' },
  { serial: 78, name: 'Raya Saffron Face Scrub', sku: 'OIL-SFS-078', categoryId: 'cat-oils-personal-care' },
  { serial: 79, name: 'Raya Saffron Face Wash', sku: 'OIL-SFW-079', categoryId: 'cat-oils-personal-care' },
  { serial: 81, name: 'Raya Saffron Lip Butter', sku: 'OIL-SLB-081', categoryId: 'cat-oils-personal-care' },
  { serial: 82, name: 'Raya Beetroot Lip Butter', sku: 'OIL-BLB-082', categoryId: 'cat-oils-personal-care' },
  { serial: 83, name: 'Raya Saffron Soap', sku: 'OIL-SSP-083', categoryId: 'cat-oils-personal-care' },
];

type VerifiedVariantSeed = {
  weight: string;
  price: number;
  salePrice?: number | null;
  name?: string;
};

// Strictly verified variant weights and INR prices from official Divine Organics price sheets.
// Conflicting or truncated rows (e.g., Kashmiri Rajma 1kg ₹299 vs 500g ₹349, and cut-off 500ml oils)
// are intentionally excluded from auto-publishing and placed in INITIAL_PRICE_VERIFICATIONS for admin review.
const VERIFIED_PRICE_MAP: Record<string, VerifiedVariantSeed[]> = {
  // Dry Fruits & Nuts
  'DRY-ALM-005': [
    { weight: '250 g', price: 599 },
    { weight: '500 g', price: 1099 },
    { weight: '1 kg', price: 1999 },
  ],
  'DRY-WAL-006': [
    { name: 'In Shell — 250 g', weight: 'In Shell 250 g', price: 249 },
    { name: 'In Shell — 500 g', weight: 'In Shell 500 g', price: 400 },
    { name: 'In Shell — 1 kg', weight: 'In Shell 1 kg', price: 650 },
    { name: 'Kernels — 250 g', weight: 'Kernels 250 g', price: 549 },
    { name: 'Kernels — 500 g', weight: 'Kernels 500 g', price: 999 },
    { name: 'Kernels — 1 kg', weight: 'Kernels 1 kg', price: 1499 },
  ],
  'DRY-PIS-007': [
    { name: 'Roasted — 250 g', weight: '250 g', price: 699 },
    { name: 'Roasted — 500 g', weight: '500 g', price: 1299 },
    { name: 'Roasted — 1 kg', weight: '1 kg', price: 2499 },
  ],
  'DRY-KAJ-008': [
    { weight: '250 g', price: 449 },
    { weight: '500 g', price: 849 },
    { weight: '1 kg', price: 1550 },
  ],
  'DRY-FIG-009': [
    { weight: '250 g', price: 449 },
    { weight: '500 g', price: 849 },
    { weight: '1 kg', price: 1499 },
  ],
  'DRY-KIS-010': [
    { weight: '250 g', price: 229 },
    { weight: '500 g', price: 399 },
    { weight: '1 kg', price: 699 },
  ],
  'DRY-MUN-011': [
    { weight: '250 g', price: 249 },
    { weight: '500 g', price: 449 },
    { weight: '1 kg', price: 750 },
  ],
  'DRY-WAP-012': [
    { weight: '250 g', price: 249 },
    { weight: '500 g', price: 449 },
    { weight: '1 kg', price: 749 },
  ],
  'DRY-LAP-013': [
    { weight: '250 g', price: 299 },
    { weight: '500 g', price: 499 },
    { weight: '1 kg', price: 899 },
  ],
  'DRY-MAC-014': [
    { weight: '250 g', price: 599 },
    { weight: '500 g', price: 1099 },
    { weight: '1 kg', price: 1999 },
  ],
  'DRY-PEC-015': [
    { weight: '250 g', price: 699 },
    { weight: '500 g', price: 1299 },
    { weight: '1 kg', price: 2499 },
  ],
  'DRY-CHI-016': [
    { name: 'Without Shell — 250 g', weight: '250 g', price: 2499 },
    { name: 'Without Shell — 500 g', weight: '500 g', price: 4799 },
    { name: 'Without Shell — 1 kg', weight: '1 kg', price: 9499 },
  ],
  'DRY-MAK-017': [
    { weight: '250 g', price: 299 },
    { weight: '500 g', price: 549 },
    { weight: '1 kg', price: 950 },
  ],

  // Saffron & Kashmiri Specialities
  'SAF-KES-018': [
    { weight: '1 g', price: 399 },
    { weight: '2 g', price: 799 },
    { weight: '5 g', price: 1899 },
    { weight: '10 g', price: 3699 },
  ],
  'SAF-SHI-019': [
    { weight: '10 g', price: 300 },
    { weight: '20 g', price: 600 },
    { weight: '50 g', price: 1450 },
    { weight: '100 g', price: 2800 },
    { weight: '250 g', price: 6750 },
    { weight: '500 g', price: 13000 },
  ],
  'SAF-KEH-020': [
    { name: 'Loose — 100 g', weight: '100 g', price: 220 },
    { name: 'Loose — 200 g', weight: '200 g', price: 400 },
  ],
  'SAF-SBJ-021': [
    { name: 'Standard Bottle', weight: 'Standard', price: 1599, salePrice: 999 },
  ],
  'SAF-MBJ-022': [
    { name: 'Standard Bottle', weight: 'Standard', price: 1599, salePrice: 999 },
  ],

  // Seeds
  'SED-PUM-023': [
    { weight: '250 g', price: 549 },
    { weight: '500 g', price: 999 },
    { weight: '1 kg', price: 1999 },
  ],
  'SED-SUN-024': [
    { weight: '250 g', price: 199 },
    { weight: '500 g', price: 349 },
    { weight: '1 kg', price: 699 },
  ],
  'SED-CHI-025': [
    { weight: '250 g', price: 199 },
    { weight: '500 g', price: 349 },
    { weight: '1 kg', price: 699 },
  ],
  'SED-FLX-026': [
    { weight: '250 g', price: 149 },
    { weight: '500 g', price: 249 },
    { weight: '1 kg', price: 499 },
  ],
  'SED-BLK-027': [
    { weight: '250 g', price: 249 },
    { weight: '500 g', price: 399 },
    { weight: '1 kg', price: 999 },
  ],
  'SED-MEL-028': [
    { weight: '250 g', price: 249 },
    { weight: '500 g', price: 399 },
    { weight: '1 kg', price: 999 },
  ],

  // Dates Collection (Updated Official Pricing)
  'SED-KAL-029': [
    { weight: '500 g', price: 600 },
    { weight: '1 kg', price: 1100 },
  ],
  'SED-MED-030': [
    { weight: '500 g', price: 900 },
    { weight: '1 kg', price: 1650 },
  ],
  'SED-AJW-031': [
    { weight: '500 g', price: 1000 },
    { weight: '1 kg', price: 1800 },
  ],
  'SED-MAB-032': [
    { weight: '500 g', price: 900 },
    { weight: '1 kg', price: 1700 },
  ],
  'SED-SUK-033': [
    { weight: '500 g', price: 450 },
    { weight: '1 kg', price: 800 },
  ],

  // Berries & Dried Fruits
  'BER-CRN-034': [
    { weight: '250 g', price: 449 },
    { weight: '500 g', price: 699 },
    { weight: '1 kg', price: 899 },
  ],
  'BER-BLU-035': [
    { weight: '250 g', price: 449 },
    { weight: '500 g', price: 699 },
    { weight: '1 kg', price: 899 },
  ],
  'BER-BLK-036': [
    { weight: '250 g', price: 499 },
    { weight: '500 g', price: 749 },
    { weight: '1 kg', price: 1000 },
  ],
  'BER-GOJ-037': [
    { weight: '250 g', price: 1399 },
    { weight: '500 g', price: 2199 },
    { weight: '1 kg', price: 2800 },
  ],
  'BER-PCH-038': [
    { weight: '250 g', price: 424 },
    { weight: '500 g', price: 649 },
    { weight: '1 kg', price: 849 },
  ],
  'BER-KIW-039': [
    { weight: '250 g', price: 474 },
    { weight: '500 g', price: 729 },
    { weight: '1 kg', price: 949 },
  ],
  'BER-MNG-040': [
    { weight: '250 g', price: 474 },
    { weight: '500 g', price: 729 },
    { weight: '1 kg', price: 949 },
  ],
  'BER-PIN-041': [
    { weight: '250 g', price: 474 },
    { weight: '500 g', price: 729 },
    { weight: '1 kg', price: 949 },
  ],
  'BER-CHR-042': [
    { weight: '250 g', price: 499 },
    { weight: '500 g', price: 749 },
    { weight: '1 kg', price: 999 },
  ],

  // Honey
  'HNY-ACA-043': [
    { weight: '250 g', price: 549 },
    { weight: '500 g', price: 799 },
    { weight: '1 kg', price: 999 },
  ],
  'HNY-MUL-044': [
    { weight: '250 g', price: 449 },
    { weight: '500 g', price: 649 },
    { weight: '1 kg', price: 799 },
  ],
  'HNY-SAF-045': [
    { weight: '250 g', price: 699 },
    { weight: '500 g', price: 899 },
    { weight: '1 kg', price: 1249 },
  ],
  'HNY-BFR-046': [
    { weight: '250 g', price: 499 },
    { weight: '500 g', price: 699 },
    { weight: '1 kg', price: 899 },
  ],
  'HNY-VRA-047': [
    { weight: '250 g', price: 649 },
    { weight: '500 g', price: 849 },
    { weight: '1 kg', price: 1199 },
  ],
  'HNY-VRR-048': [
    { weight: '500 g', price: 999 },
    { weight: '1 kg', price: 2400, salePrice: 1699 },
    { weight: '2 kg', price: 3299 },
  ],

  // Spices & Pantry (Verified rows only; Kashmiri Rajma 1kg excluded due to conflict)
  'SPC-RCH-049': [
    { weight: '200 g', price: 249 },
    { weight: '250 g', price: 299 },
    { weight: '500 g', price: 549 },
    { weight: '1 kg', price: 1100 },
  ],
  'SPC-ZEE-050': [
    { weight: '200 g', price: 699 },
    { weight: '250 g', price: 849 },
    { weight: '500 g', price: 1599 },
    { weight: '1 kg', price: 2499 },
  ],
  'SPC-RAJ-051': [
    { weight: '200 g', price: 149 },
    { weight: '250 g', price: 199 },
    { weight: '500 g', price: 349 },
  ],
  'SPC-MTK-052': [
    { name: '200 g Pack', weight: '200 g', price: 250 },
  ],
  'SPC-GCR-053': [
    { weight: '200 g', price: 1649 },
    { weight: '250 g', price: 1999 },
    { weight: '500 g', price: 3499 },
    { weight: '1 kg', price: 6499 },
  ],
  'SPC-BCR-054': [
    { weight: '200 g', price: 899 },
    { weight: '250 g', price: 1099 },
    { weight: '500 g', price: 1999 },
    { weight: '1 kg', price: 3899 },
  ],
  'SPC-CIN-055': [
    { weight: '200 g', price: 449 },
    { weight: '250 g', price: 549 },
    { weight: '500 g', price: 999 },
    { weight: '1 kg', price: 1799 },
  ],
  'SPC-HNG-056': [
    { weight: '70 g', price: 350 },
    { weight: '150 g', price: 650 },
    { weight: '200 g', price: 750 },
    { weight: '250 g', price: 850 },
  ],

  // Herbal Products (Updated Official Pricing)
  'SPC-MSR-057': [
    { weight: '250 g', price: 500 },
    { weight: '500 g', price: 950 },
    { weight: '1 kg', price: 1800 },
  ],
  'SPC-MSP-058': [
    { weight: '200 g', price: 650 },
    { weight: '250 g', price: 750 },
    { weight: '500 g', price: 1350 },
    { weight: '1 kg', price: 2550 },
  ],
  'HRB-ASH-059': [
    { weight: '250 g', price: 600 },
    { weight: '500 g', price: 1000 },
    { weight: '1 kg', price: 1800 },
  ],
  'HRB-SHA-060': [
    { weight: '200 g', price: 1200 },
    { weight: '250 g', price: 1400 },
    { weight: '500 g', price: 2500 },
    { weight: '1 kg', price: 4800 },
  ],
  'HRB-GUC-061': [
    { weight: '200 g', price: 5200 },
    { weight: '250 g', price: 6000 },
    { weight: '500 g', price: 10500 },
    { weight: '1 kg', price: 19000 },
  ],

  // Oils & Personal Care (Cut-off 500 ml oils excluded and flagged for manual verification)
  'OIL-WAL-069': [
    { weight: '200 ml', price: 249 },
  ],
  'OIL-ALM-070': [
    { weight: '200 ml', price: 249 },
  ],
  'OIL-APR-071': [
    { weight: '200 ml', price: 249 },
  ],
  'OIL-LAV-072': [
    { weight: '25 ml', price: 375 },
    { weight: '50 ml', price: 549 },
  ],
  'OIL-SAF-073': [
    { weight: '20 ml', price: 230 },
    { weight: '50 ml', price: 499 },
  ],
  'OIL-SBO-074': [
    { weight: '50 ml', price: 699 },
  ],

  // Raya Skincare Collection (Updated Official Pricing & MRP)
  'OIL-SFC-077': [
    { weight: '50 g', price: 400 },
  ],
  'OIL-SFS-078': [
    { weight: '50 g', price: 510, salePrice: 400 },
  ],
  'OIL-SFW-079': [
    { weight: '200 ml', price: 545, salePrice: 400 },
  ],
  'OIL-SLB-081': [
    { weight: '10 g', price: 380, salePrice: 220 },
  ],
  'OIL-BLB-082': [
    { weight: '10 g', price: 350, salePrice: 210 },
  ],
  'OIL-SSP-083': [
    { name: '1 Bar', weight: '1 Bar', price: 300, salePrice: 180 },
  ],
};

function buildVariantsForSku(sku: string): ProductVariant[] {
  const verified = VERIFIED_PRICE_MAP[sku];
  if (!verified || verified.length === 0) {
    return [
      {
        id: 'var-default',
        name: 'Standard Pack',
        weight: 'Standard',
        price: null,
        salePrice: null,
        variantSku: `${sku}-STD`,
        inventory: null,
        available: true,
      },
    ];
  }
  return verified.map((v, idx) => {
    const cleanCode = v.weight.toUpperCase().replace(/[^A-Z0-9]+/g, '');
    return {
      id: `var-${idx + 1}-${cleanCode.toLowerCase()}`,
      name: v.name || `${v.weight} Pack`,
      weight: v.weight,
      price: v.price,
      salePrice: v.salePrice ?? null,
      variantSku: `${sku}-${cleanCode}`,
      inventory: null,
      available: true,
    };
  });
}

// Flagged conflicting / truncated price sheet items held for Admin Price Verification
export const INITIAL_PRICE_VERIFICATIONS: Omit<PriceVerificationRecord, 'createdAt' | 'updatedAt'>[] = [
  {
    id: 'pv-conflict-rajma-1kg',
    productId: 'prod-spc-raj-051',
    sku: 'SPC-RAJ-051',
    productName: 'Kashmiri Rajma',
    variantLabel: '1 kg Pack',
    weight: '1 kg',
    existingPrice: null,
    proposedPrice: 299,
    proposedMrp: null,
    sourceName: 'IMG-20261124-WA0087.jpg (Spices Price Sheet)',
    sourceType: 'image',
    sourcePreviewUrl: '/assets/aistudio/IMG-20261124-WA0087_8312217c.jpg',
    extractedRawText: 'Kashmiri Rajma: 200 g ₹149 | 250 g ₹199 | 500 g ₹349 | 1 kg ₹299',
    conflictReason:
      'Price inversion conflict: 1 kg (₹299) is lower than 500 g (₹349). Held from publishing pending owner confirmation.',
    status: 'Conflict Detected',
    confidence: 0.94,
  },
  {
    id: 'pv-manual-walnut-oil-500ml',
    productId: 'prod-oil-wal-069',
    sku: 'OIL-WAL-069',
    productName: 'Walnut Oil',
    variantLabel: '500 ml Bottle',
    weight: '500 ml',
    existingPrice: null,
    proposedPrice: 599,
    proposedMrp: null,
    sourceName: 'IMG-20261124-WA0091.jpg (Oils Price Sheet)',
    sourceType: 'image',
    sourcePreviewUrl: '/assets/aistudio/IMG-20261124-WA0091_9b9f0ce6.jpg',
    extractedRawText: 'Walnut Oil | 500 ml | ₹599 (sug...',
    conflictReason:
      'Truncated source label "(sug..." indicates a suggested/unconfirmed price. Manual verification required before publishing.',
    status: 'Manual Verification Required',
    confidence: 0.72,
  },
  {
    id: 'pv-manual-almond-oil-500ml',
    productId: 'prod-oil-alm-070',
    sku: 'OIL-ALM-070',
    productName: 'Almond Oil',
    variantLabel: '500 ml Bottle',
    weight: '500 ml',
    existingPrice: null,
    proposedPrice: 599,
    proposedMrp: null,
    sourceName: 'IMG-20261124-WA0091.jpg (Oils Price Sheet)',
    sourceType: 'image',
    sourcePreviewUrl: '/assets/aistudio/IMG-20261124-WA0091_9b9f0ce6.jpg',
    extractedRawText: 'Almond Oil | 500 ml | ₹599 (sug...',
    conflictReason:
      'Truncated source label "(sug..." indicates a suggested/unconfirmed price. Manual verification required before publishing.',
    status: 'Manual Verification Required',
    confidence: 0.72,
  },
  {
    id: 'pv-manual-apricot-oil-500ml',
    productId: 'prod-oil-apr-071',
    sku: 'OIL-APR-071',
    productName: 'Apricot Kernel Oil',
    variantLabel: '500 ml Bottle',
    weight: '500 ml',
    existingPrice: null,
    proposedPrice: 599,
    proposedMrp: null,
    sourceName: 'IMG-20261124-WA0091.jpg (Oils Price Sheet)',
    sourceType: 'image',
    sourcePreviewUrl: '/assets/aistudio/IMG-20261124-WA0091_9b9f0ce6.jpg',
    extractedRawText: 'Apricot Kernel Oil | 500 ml | ₹599 (sug...',
    conflictReason:
      'Truncated source label "(sug..." indicates a suggested/unconfirmed price. Manual verification required before publishing.',
    status: 'Manual Verification Required',
    confidence: 0.72,
  },
];

const categoryLookup = new Map(MASTER_CATEGORIES.map((c) => [c.id, c]));

export const MASTER_PRODUCTS: Product[] = RAW_MASTER_PRODUCTS.map((row) => {
  const cat = categoryLookup.get(row.categoryId)!;
  const slug = slugify(`${row.name}-${row.sku.toLowerCase()}`);
  return {
    id: `prod-${row.sku.toLowerCase()}`,
    sku: row.sku,
    serial: row.serial,
    name: row.name,
    slug,
    categoryId: cat.id,
    categoryName: cat.name,
    categorySlug: cat.slug,
    shortDescription: '',
    description: '',
    highlights: [],
    specifications: {},
    ingredients: '',
    origin: row.origin || '',
    images: VERIFIED_PRODUCT_IMAGES[row.sku] ? { ...VERIFIED_PRODUCT_IMAGES[row.sku] } : {},
    videoUrl: VERIFIED_PRODUCT_VIDEOS[row.sku]?.url || '',
    variants: buildVariantsForSku(row.sku),
    status: 'active',
    availability: 'in_stock',
    isBestSeller: Boolean(row.isBestSeller),
    bestSellerBadgeText: row.isBestSeller ? 'Best Seller' : '',
    seoTitle: `${row.name} | DIVINE ORGANICS`,
    seoDescription: `Explore ${row.name} (${row.sku}) from DIVINE ORGANICS under ${cat.name}. Pan India delivery available.`,
  };
});
