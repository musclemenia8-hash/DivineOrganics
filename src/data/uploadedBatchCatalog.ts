import { ProductImageMap, ProductImageSlotKey } from '../types';

const ASSET = (file: string) => `/assets/aistudio/${file}`;

/**
 * Official background-removed DIVINE ORGANICS brand logo (derived directly from uploaded
 * IMG-20261120-WA0030_39a2189a.jpg with pure black backdrop removed cleanly and original
 * lettering, proportions, and gold/green artwork preserved intact).
 */
export const OFFICIAL_BRAND_LOGO_URL = '/assets/brand/divine-organics-logo.png';

/**
 * 4 clean, full-bleed Kashmir Heritage photographs extracted from the uploaded screenshots
 * (phone status/navigation bars cropped cleanly; zero brand logo overlays).
 */
export const VERIFIED_KASHMIR_HERITAGE_IMAGES = [
  {
    id: 'KASHMIR-TILE-01',
    heroId: 'HERO-IMG-01',
    title: 'Kashmiri Walnuts, Mamra Almonds & Saffron',
    caption: 'Hand-selected valley treasures in rustic wooden bowls',
    url: '/assets/heritage/kashmir-heritage-01.jpg',
    alt: 'Three wooden bowls of Kashmiri walnuts, Mamra almonds, and saffron strands',
  },
  {
    id: 'KASHMIR-TILE-02',
    heroId: 'HERO-IMG-02',
    title: 'Pampore Saffron Harvest at Sunrise',
    caption: 'Purple crocus meadows beneath the Himalayan peaks',
    url: '/assets/heritage/kashmir-heritage-02.jpg',
    alt: 'Kashmir Pampore saffron fields in bloom with harvesters and mountain sunrise',
  },
  {
    id: 'KASHMIR-TILE-03',
    heroId: 'HERO-IMG-03',
    title: 'Royal Kashmiri Dry Fruits Heritage',
    caption: 'Orchard harvests presented on traditional Jamawar weave',
    url: '/assets/heritage/kashmir-heritage-03.jpg',
    alt: 'Ornate brass bowl of Kashmiri dry fruits, apricots, figs, and pine nuts on Jamawar fabric',
  },
  {
    id: 'KASHMIR-TILE-04',
    heroId: 'HERO-IMG-04',
    title: 'Abundance of the Himalayan Orchards',
    caption: 'Natural berries, dried fruits, nuts, and valley botanicals',
    url: '/assets/heritage/kashmir-heritage-04.jpg',
    alt: 'Overhead mosaic of wooden bowls filled with dried berries, fruits, nuts, and seeds',
  },
] as const;

/**
 * Visually verified product photography mapped strictly to official DIVINE ORGANICS SKUs
 * across Dry Fruits & Nuts, Saffron & Kashmiri Specialities, Seeds & Dates,
 * Dried Fruits & Berries, Spices, and Herbs & Botanics.
 *
 * Integrity Guarantees:
 * - Berry varieties (Cranberries, Blueberries, Blackberries, Goji Berries, Strawberry) and
 *   dried orchard fruits (Peaches, Mango, Kiwi, Pineapple, Cherries) are strictly separated.
 * - Flax Seeds (SED-FLX-026) and Black Seeds / Nigella / Kalonji (SED-BLK-027) are strictly separated.
 * - Each Date variety (Kalmi, Medjool, Ajwa, Mabroom, Sukhri) has its own verified SKU image set.
 * - Third-party branded packaging, stock watermarks (Shutterstock, Jain, Miduty, Kashmirica),
 *   and exact/visual duplicates are excluded from storefront defaults and held for Admin review.
 */
export const VERIFIED_PRODUCT_IMAGES: Record<string, ProductImageMap> = {
  // =========================================================================
  // DRY FRUITS & NUTS (13 Products)
  // =========================================================================
  'DRY-ALM-005': {
    'IMG-RAW-01': ASSET('IMG-20261120-WA0033_1e676694.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261120-WA0034_d81b7c37.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261120-WA0035_d3805577.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261120-WA0038_5583f278.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261120-WA0036_ba54ee8c.jpg'),
  },
  'DRY-WAL-006': {
    'IMG-RAW-01': ASSET('IMG-20261120-WA0039_c4d51216.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261120-WA0040_504fdb9b.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261120-WA0046_325960ed.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261120-WA0045_074a2bbf.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261120-WA0047_a8725241.jpg'),
  },
  'DRY-PIS-007': {
    'IMG-RAW-01': ASSET('IMG-20261120-WA0051_4daff513.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261120-WA0053_78e4479c.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261120-WA0052_b39e7cae.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261120-WA0054_bf47cc01.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261120-WA0050_aec432db.jpg'),
  },
  'DRY-KAJ-008': {
    'IMG-RAW-01': ASSET('IMG-20261120-WA0059_24057e1d.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261120-WA0061_ce5a75d9.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261120-WA0063_8f75520d.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261120-WA0056_732400d7.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261120-WA0060_9c1b5b5d.jpg'),
  },
  'DRY-FIG-009': {
    'IMG-RAW-01': ASSET('IMG-20261120-WA0069_d8b4fc5f.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261120-WA0066_45296f00.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261120-WA0070_a7e64cd3.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261120-WA0067_96773362.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261120-WA0071_262e4db5.jpg'),
  },
  'DRY-KIS-010': {
    'IMG-RAW-01': ASSET('IMG-20261120-WA0074_067f55f3.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261120-WA0079_c98cb3eb.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261120-WA0075_458ac3e2.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261120-WA0080_68581053.jpg'),
  },
  'DRY-MUN-011': {
    'IMG-RAW-01': ASSET('IMG-20261121-WA0007_c0beb0d8.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261121-WA0012_e218fdc7.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261121-WA0013_116b8c73.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261121-WA0005_3125c3b4.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261121-WA0009_bb5f2efe.jpg'),
  },
  'DRY-WAP-012': {
    'IMG-RAW-01': ASSET('IMG-20261121-WA0014_51323d56.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261121-WA0024_74ec473c.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261121-WA0022_ace486cd.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261121-WA0020_4d8b082b.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261121-WA0023_1a6e7876.jpg'),
  },
  'DRY-LAP-013': {
    'IMG-RAW-01': ASSET('IMG-20261121-WA0026_2aa1ded9.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261121-WA0027_3523cae0.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261121-WA0031_64b92a70.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261121-WA0030_93b0d612.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261121-WA0028_b22b5f60.jpg'),
  },
  'DRY-MAC-014': {
    'IMG-RAW-01': ASSET('IMG-20261121-WA0040_fcb797fe.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261121-WA0034_c020fc2a.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261121-WA0037_5c0bf8f9.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261121-WA0038_70b4e466.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261121-WA0039_a58b5828.jpg'),
  },
  'DRY-PEC-015': {
    'IMG-RAW-01': ASSET('IMG-20261121-WA0046_807113c5.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261121-WA0045_6df27e35.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261121-WA0042_ba867d3a.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261121-WA0049_af00d3b7.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261121-WA0047_25897915.jpg'),
  },
  'DRY-CHI-016': {
    'IMG-RAW-01': ASSET('IMG-20261121-WA0051_a26ffb5d.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261121-WA0059_fcc0d5f5.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261121-WA0056_fc562934.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261121-WA0058_9e549e78.jpg'),
  },
  'DRY-MAK-017': {
    'IMG-RAW-01': ASSET('IMG-20261121-WA0060_4da8efb7.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261121-WA0066_f6fdf99b.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261121-WA0067_3a635905.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261121-WA0065_b5b22772.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261121-WA0063_db22dfbc.jpg'),
  },

  // =========================================================================
  // SAFFRON & KASHMIRI SPECIALITIES (5 Visually Verified Products)
  // =========================================================================
  'SAF-KES-018': {
    // Lower-res duplicate 1796116411386_016a6ae2.jpg excluded and held in flagged audit queue
    'IMG-RAW-01': ASSET('1796116411460_8fe4bea2.jpg'),
    'IMG-RAW-02': ASSET('1796116411354_3b1df9b5.jpg'),
    'IMG-JAR-01': ASSET('1796116411409_c87931f8.jpg'),
    'IMG-PACK-01': ASSET('1796116411432_b2fd24f2.jpg'),
  },
  'SAF-SHI-019': {
    'IMG-RAW-01': ASSET('1796116411289_3601a84c.jpg'),
    'IMG-RAW-02': ASSET('1796116411311_d8454fb3.jpg'),
    'IMG-RAW-03': ASSET('1796116411333_4d7a123a.jpg'),
    'IMG-JAR-01': ASSET('1796116411245_101c965e.jpg'),
    'IMG-PACK-01': ASSET('1796116411267_02a8912a.jpg'),
  },
  'SAF-KEH-020': {
    'IMG-RAW-01': ASSET('1796116411221_41eaee6b.jpg'),
    'IMG-RAW-02': ASSET('1796116411196_c16e1e2b.jpg'),
    'IMG-RAW-03': ASSET('1796116411159_856c9ea7.jpg'),
    'IMG-JAR-01': ASSET('1796116411177_9739201f.jpg'),
    'IMG-PACK-01': ASSET('1796116411136_28fefa05.jpg'),
  },
  'SAF-SBJ-021': {
    // Watermarked "Miduty" duplicates (1796116757036 & 1796116757058) excluded and flagged
    'IMG-RAW-01': ASSET('1796116757015_66b2b99a.jpg'),
    'IMG-JAR-01': ASSET('1796116756991_863b1006.png'),
  },
  'SAF-MBJ-022': {
    'IMG-RAW-01': ASSET('1796116756894_31fc3c90.jpg'),
    'IMG-RAW-02': ASSET('1796116756917_575e51bd.jpg'),
    'IMG-RAW-03': ASSET('1796116756942_7969d771.png'),
    'IMG-JAR-01': ASSET('1796116756967_b49774cd.png'),
  },

  // =========================================================================
  // SEEDS (6 Products — Flax Seeds & Nigella Seeds strictly separated)
  // =========================================================================
  'SED-PUM-023': {
    'IMG-RAW-01': ASSET('IMG_03de3901-6097-4270-8be6-13309873d6fb_b3e163cc.jpg'),
    'IMG-RAW-02': ASSET('IMG_d06b1bf1-8400-4fe1-ac05-fcb725313af2_be566229.jpg'),
    'IMG-RAW-03': ASSET('IMG_34ad160e-45bb-4304-aaee-117e22fa56dc_854174eb.jpg'),
    'IMG-JAR-01': ASSET('file_0000000004f082089f6409039cf06c54_72d8c76a.png'),
    'IMG-PACK-01': ASSET('file_000000002290820893338d8d70ea83b5_4f4ff898.png'),
  },
  'SED-SUN-024': {
    'IMG-RAW-01': ASSET('IMG-20261122-WA0038_06f73300.jpg'),
    'IMG-RAW-02': ASSET('IMG-20261122-WA0039_a342552e.jpg'),
    'IMG-RAW-03': ASSET('IMG-20261122-WA0040_0f0ed847.jpg'),
    'IMG-JAR-01': ASSET('IMG-20261122-WA0043_50cdd9d7.jpg'),
    'IMG-PACK-01': ASSET('IMG-20261122-WA0042_fa550bd5.jpg'),
  },
  'SED-CHI-025': {
    'IMG-RAW-01': ASSET('IMG_9778aae6-a9e6-4d46-bddc-1552bffaff2e_d30f705e.jpg'),
    'IMG-RAW-02': ASSET('IMG_b2d4f3d1-0f8e-4cce-9c11-1ac21a9eaa41_06e8d9d1.jpg'),
    'IMG-RAW-03': ASSET('IMG_c0173650-c438-411d-9495-50fc8dc87c95_6ea73fce.jpg'),
    'IMG-JAR-01': ASSET('file_000000008864821180ac3c3b09e2a199_19506605.png'),
    'IMG-PACK-01': ASSET('file_00000000baec8208b9b20b8df7dd2e48_40a3d38d.png'),
  },
  'SED-FLX-026': {
    // Glossy brown teardrop flax seeds only (never confused with black Nigella/Kalonji seeds)
    'IMG-RAW-01': ASSET('IMG_3e0b2151-864c-41fd-9baf-09351cb45822_98491808.jpg'),
    'IMG-RAW-02': ASSET('IMG_8ce402ab-4a08-41bd-83d2-b5ed616097e3_bc463d74.jpg'),
    'IMG-RAW-03': ASSET('IMG_e0890fae-ce8a-453f-a2ba-70702cc168be_8cdcd9bf.jpg'),
  },
  'SED-BLK-027': {
    // Matte jet-black angular Nigella / Kalonji seeds only
    'IMG-RAW-01': ASSET('IMG_07bc8dcf-13cd-4aec-95b7-4a921800489e_02a37fdf.jpg'),
    'IMG-RAW-02': ASSET('IMG_6226bd17-d984-4cac-b87b-47d89d5f8a09_94616fd3.jpg'),
    'IMG-RAW-03': ASSET('IMG_bc439b36-d1d6-4db7-a53b-70cdaa2e1adb_cb5af127.jpg'),
    'IMG-PACK-01': ASSET('file_000000000af081f4ba8847272822b7d6_00981fe2.png'),
  },
  'SED-MEL-028': {
    'IMG-RAW-01': ASSET('IMG_749177e6-22d2-4794-b78a-699713568af1_227f1b8f.jpg'),
    'IMG-RAW-02': ASSET('IMG_7bdeae39-422a-4d96-b932-a0beffdb896c_b1f02319.jpg'),
    'IMG-RAW-03': ASSET('IMG_ff49fbcd-3c41-4f38-878f-80c64b865339_3a3496dd.jpg'),
    'IMG-JAR-01': ASSET('file_000000007a7c81f480ecde79eb67a222_34c1a1bc.png'),
    'IMG-PACK-01': ASSET('file_00000000e88c81f49c5b3d6fc9ced487_06223799.png'),
  },

  // =========================================================================
  // DATES (5 Separate Varieties)
  // =========================================================================
  'SED-KAL-029': {
    'IMG-RAW-01': ASSET('IMG_02466300-bf30-4d51-a404-7e37ff4adf22_6051cdc2.jpg'),
    'IMG-RAW-02': ASSET('IMG_43dd7f62-9395-4dca-b4e7-877b9a1b7cdb_9dcbb227.jpg'),
    'IMG-RAW-03': ASSET('IMG_d512286f-dd95-4a9d-bab5-7531a528e715_d81eaa48.jpg'),
    'IMG-JAR-01': ASSET('file_0000000018688210b6e1c0cd296811ee_3b9a351f.png'),
    'IMG-PACK-01': ASSET('file_000000008cfc8210bc8b4af695e70060_4f700bd3.png'),
  },
  'SED-MED-030': {
    'IMG-RAW-01': ASSET('IMG_f3c3c564-3148-4094-add6-a3e573683bc6_4dc057e0.jpg'),
    'IMG-RAW-02': ASSET('IMG_92523203-e1dc-45ea-aaeb-c920837c3220_dcf6795e.jpg'),
    'IMG-RAW-03': ASSET('IMG_b02cfa82-d472-4df4-a9c7-3679d240d6ec_a189c555.jpg'),
    'IMG-JAR-01': ASSET('file_000000008e9081f48daabec2c034255d_540f82be.png'),
  },
  'SED-AJW-031': {
    'IMG-RAW-01': ASSET('IMG_88f75069-7bd4-4f6e-8f06-a46845001120_21109001.jpg'),
    'IMG-RAW-02': ASSET('IMG_87e6fc20-bde6-45ed-bc6b-8f1dcd24c5a3_290503a0.jpg'),
    'IMG-RAW-03': ASSET('IMG_ee6cf66c-cc1f-440c-b42c-1dc78cd018c9_ed6a8442.jpg'),
  },
  'SED-MAB-032': {
    'IMG-RAW-01': ASSET('IMG_528fe379-c78c-4d45-9213-564aa15adfa1_2d58ce67.jpg'),
    'IMG-RAW-02': ASSET('IMG_4feeb5b1-9f31-4eaa-ad47-253d6dbaf489_5f9dde0a.jpg'),
    'IMG-RAW-03': ASSET('IMG_52485d65-f25e-4f11-b541-86cc28a553f6_abc3f28f.jpg'),
  },
  'SED-SUK-033': {
    'IMG-RAW-01': ASSET('IMG_62e11c79-2b49-4e3a-ae58-5044059f83a6_abbbcd77.jpg'),
    'IMG-RAW-02': ASSET('IMG_800763fe-d3f0-403f-a19c-2ea0b8c84b4d_f2e59c5a.jpg'),
    'IMG-RAW-03': ASSET('IMG_f6d0fadf-dce8-4202-818b-a2fa1e6de483_169c7741.jpg'),
  },

  // =========================================================================
  // DRIED FRUITS & BERRIES (9 Visually Verified Products; Strawberry Awaiting Upload)
  // Cranberries, Blueberries, Blackberries, Goji Berries, Strawberry, Peaches,
  // Kiwi, Mango, Pineapple, and Cherries strictly separated with zero cross-mixing.
  // =========================================================================
  'BER-CRN-034': {
    // Exact byte-identical duplicate 1796112537340_6d679663.jpg excluded and flagged
    'IMG-RAW-01': ASSET('1796112537275_de1e3f29.jpg'),
    'IMG-RAW-02': ASSET('1796112537312_6d679663.jpg'),
    'IMG-JAR-01': ASSET('1796112537248_a2eee297.png'),
    'IMG-PACK-01': ASSET('1796112537221_49b5a55f.png'),
  },
  'BER-BLU-035': {
    // Distinct small dusty-blue round blueberries with 5-point calyx dimples only
    'IMG-RAW-01': ASSET('1796114685910_6c1c6e57.jpg'),
    'IMG-RAW-02': ASSET('1796114685762_9e54e478.jpg'),
    'IMG-RAW-03': ASSET('1796114685863_ac06dd1b.jpg'),
    'IMG-JAR-01': ASSET('1796114685663_9e63aa5a.png'),
    'IMG-PACK-01': ASSET('1796114685599_2104a189.png'),
  },
  'BER-BLK-036': {
    // Distinct jet-black wrinkled dried blackberries only; Jain-watermarked sack excluded
    'IMG-RAW-01': ASSET('1796114686059_86b73eda.jpg'),
    'IMG-RAW-02': ASSET('1796114686014_c3575e6f.jpg'),
    'IMG-JAR-01': ASSET('1796114685717_2b9d0bc2.png'),
  },
  'BER-GOJ-037': {
    // Elongated orange-red Goji berries strictly separate from Cranberries & Strawberries
    'IMG-RAW-01': ASSET('1796114686230_55063202.jpg'),
    'IMG-RAW-02': ASSET('1796114686285_bbff719b.jpg'),
    'IMG-RAW-03': ASSET('1796114686335_c7175d63.jpg'),
    'IMG-JAR-01': ASSET('1796114686107_84966eb3.png'),
    'IMG-PACK-01': ASSET('1796114686150_34481e67.png'),
  },
  'BER-PCH-038': {
    // Features all three varieties: Yellow, Red, and Green Dried Peaches + official Jar & Pouch
    'IMG-RAW-01': ASSET('1796115927740_543dbe8c.jpg'),
    'IMG-RAW-02': ASSET('1796115927764_89f6cc94.jpg'),
    'IMG-RAW-03': ASSET('1796115927715_608b5c15.jpg'),
    'IMG-JAR-01': ASSET('1796115927666_c166a6a1.png'),
    'IMG-PACK-01': ASSET('1796115927693_02f388cf.png'),
  },
  'BER-KIW-039': {
    // Jain-watermarked kiwi bowl (1796114685414_9e0a0fd7.jpg) excluded and flagged
    'IMG-RAW-01': ASSET('1796114685538_808bf3c0.jpg'),
    'IMG-RAW-02': ASSET('1796114685348_93fe0db4.jpg'),
    'IMG-JAR-01': ASSET('1796114685227_8399950e.png'),
    'IMG-PACK-01': ASSET('1796114685281_0aada0a2.png'),
  },
  'BER-MNG-040': {
    'IMG-RAW-01': ASSET('1796114685168_41f68fc1.jpg'),
    'IMG-RAW-02': ASSET('1796114685057_683b1ecd.jpg'),
    'IMG-RAW-03': ASSET('1796114685113_99da8d2d.jpg'),
    'IMG-JAR-01': ASSET('1796114684944_21acba8a.png'),
    'IMG-PACK-01': ASSET('1796114684998_40b4f616.png'),
  },
  'BER-PIN-041': {
    // Shutterstock-watermarked photo & visual duplicate excluded and held in audit queue
    'IMG-RAW-01': ASSET('1796115927810_f7a7ac1d.jpg'),
    'IMG-JAR-01': ASSET('1796115927642_c903335e.png'),
  },
  'BER-CHR-042': {
    'IMG-RAW-01': ASSET('1796114684749_b07c7d7e.png'),
    'IMG-RAW-02': ASSET('1796114684868_abf0698f.jpg'),
    'IMG-RAW-03': ASSET('1796114684811_0debcdba.jpg'),
    'IMG-JAR-01': ASSET('1796114684697_6634508c.png'),
    'IMG-PACK-01': ASSET('1796115927857_db325130.png'),
  },

  // =========================================================================
  // HONEY (6 Visually Verified Products — Strictly Separated)
  // Acacia, Multiflora, Saffron, Black Forest, HoneyVora & HoneyVora Royal Blend
  // =========================================================================
  'HNY-ACA-043': {
    'IMG-RAW-01': ASSET('1796181511674_27980306.jpg'),
    'IMG-RAW-02': ASSET('1796181511707_578abb3e.jpg'),
    'IMG-RAW-03': ASSET('1796181511747_a3c2131f.jpg'),
    'IMG-JAR-01': ASSET('1796181511644_0463802e.png'),
  },
  'HNY-MUL-044': {
    // Promotional infographic ("Forests of Bihar & Uttarakhand") excluded and flagged
    'IMG-JAR-01': ASSET('1796181511573_07c907e9.png'),
  },
  'HNY-SAF-045': {
    // Ambiguous dark-amber dipper photo without distinct saffron strands held for manual review
    'IMG-RAW-01': ASSET('1796181511509_f939c9f8.jpg'),
    'IMG-RAW-02': ASSET('1796181511534_66b864ea.jpg'),
    'IMG-RAW-03': ASSET('1796181511462_29e662cd.jpg'),
    'IMG-JAR-01': ASSET('1796181511388_9118adb5.png'),
    'IMG-PACK-01': ASSET('1796181511434_ffcda7f9.jpg'),
  },
  'HNY-BFR-046': {
    'IMG-RAW-01': ASSET('1796181511301_0ba8aa32.jpg'),
    'IMG-RAW-02': ASSET('1796181511233_4d0a1f0a.jpg'),
    'IMG-RAW-03': ASSET('1796181511341_e38664f7.jpg'),
    'IMG-JAR-01': ASSET('1796181511200_8d3bdb66.png'),
    'IMG-PACK-01': ASSET('1796181511268_77c8950f.jpg'),
  },
  'HNY-VRA-047': {
    // Visual duplicate 1796181511170_72b23a5b.jpg excluded and flagged
    'IMG-RAW-01': ASSET('1796181511097_ce11ef12.jpg'),
    'IMG-RAW-02': ASSET('1796181511118_ed919b2c.jpg'),
    'IMG-RAW-03': ASSET('1796181511144_21a812a5.jpg'),
    'IMG-JAR-01': ASSET('1796181511078_c20885b3.png'),
  },
  'HNY-VRR-048': {
    // Strictly separate from regular HoneyVora (HNY-VRA-047)
    'IMG-JAR-01': ASSET('1796182024740_844a0ae1.png'),
  },

  // =========================================================================
  // SPICES (10 Visually Verified Products — All Complete)
  // Green Cardamom, Black Cardamom & Cinnamon strictly separated.
  // Musli Raw (SPC-MSR-057) & Musli Powder (SPC-MSP-058) strictly separated.
  // =========================================================================
  'SPC-RCH-049': {
    'IMG-RAW-01': ASSET('1796097245501_ee779d18.jpg'),
    'IMG-RAW-02': ASSET('1796097245533_e4d858da.jpg'),
    'IMG-RAW-03': ASSET('1796097245557_a7877882.jpg'),
    'IMG-JAR-01': ASSET('1796097245427_25ebcbd7.png'),
    'IMG-PACK-01': ASSET('1796097245469_00dc78ac.png'),
  },
  'SPC-ZEE-050': {
    'IMG-RAW-01': ASSET('1796097245341_dcbe0535.jpg'),
    'IMG-RAW-02': ASSET('1796097245379_67ec6b8c.jpeg'),
    'IMG-JAR-01': ASSET('1796097245273_745e24ae.png'),
    'IMG-PACK-01': ASSET('1796097245301_0e250e6e.png'),
  },
  'SPC-RAJ-051': {
    'IMG-RAW-01': ASSET('1796097245190_e300c5e3.png'),
    'IMG-RAW-02': ASSET('1796097245213_71c4648a.jpg'),
    'IMG-RAW-03': ASSET('1796097245240_5356dcf3.jpg'),
    'IMG-JAR-01': ASSET('1796097245153_95bc3b8f.png'),
    'IMG-PACK-01': ASSET('1796097245123_1b435972.png'),
  },
  'SPC-MTK-052': {
    'IMG-RAW-01': ASSET('1796097245068_57831ab7.jpg'),
    'IMG-RAW-02': ASSET('1796097245088_91b3f8e4.jpg'),
    'IMG-RAW-03': ASSET('1796097245104_1f647aeb.jpg'),
    'IMG-JAR-01': ASSET('1796097245617_045f169f.jpg'),
    'IMG-PACK-01': ASSET('1796097245650_ce8a6771.jpg'),
  },
  'SPC-GCR-053': {
    // Watermarked "KASHMIRICA" photo excluded and held in flagged review queue
    'IMG-RAW-01': ASSET('1796097245006_2dd93585.jpg'),
    'IMG-RAW-02': ASSET('1796097245038_488ba896.jpg'),
    'IMG-JAR-01': ASSET('1796097244938_f94717d2.png'),
    'IMG-PACK-01': ASSET('1796097244898_0a81dc6b.png'),
  },
  'SPC-BCR-054': {
    'IMG-RAW-01': ASSET('1796097244812_3c812678.jpg'),
    'IMG-RAW-02': ASSET('1796097244835_941b2ff9.jpg'),
    'IMG-RAW-03': ASSET('1796097244864_d2775d03.jpg'),
    'IMG-JAR-01': ASSET('1796097244766_f7bb2de0.png'),
    'IMG-PACK-01': ASSET('1796097244789_5b70f8eb.png'),
  },
  'SPC-CIN-055': {
    // Third-party "Keralam Royal Cinnamon" pouch excluded and held in flagged review queue
    'IMG-RAW-01': ASSET('1796097244696_0e96571f.jpg'),
    'IMG-RAW-02': ASSET('1796097244715_d6ea3eb8.jpg'),
    'IMG-RAW-03': ASSET('1796097244736_25fb7739.jpg'),
    'IMG-JAR-01': ASSET('1796097244656_eec848e0.png'),
  },
  'SPC-HNG-056': {
    // Asafoetida (Hing) — Existing Spices & Pantry SKU verified cleanly from batch
    'IMG-RAW-01': ASSET('1796182024842_db7c6428.jpg'),
    'IMG-RAW-02': ASSET('1796182024863_74a5fe42.jpg'),
    'IMG-RAW-03': ASSET('1796182024818_06e49c7c.jpg'),
    'IMG-JAR-01': ASSET('1796182024769_912c1f48.png'),
    'IMG-PACK-01': ASSET('1796182024794_faffe69f.png'),
  },
  'SPC-MSR-057': {
    // Third-party "bionest HERBALS" pouch (1796177865759_5461d6b4.jpg) excluded and flagged
    'IMG-RAW-01': ASSET('1796177865821_49418532.jpg'),
    'IMG-RAW-02': ASSET('1796177865794_45d4d350.jpg'),
    'IMG-RAW-03': ASSET('1796177865852_303dd9cc.jpg'),
    'IMG-JAR-01': ASSET('1796177865589_20db8639.png'),
    'IMG-PACK-01': ASSET('1796177865610_f86e20f9.png'),
  },
  'SPC-MSP-058': {
    // Bold black text-banner raw image (1796177865675_266d3dfe.jpg) held for manual review
    'IMG-RAW-01': ASSET('1796177865692_5c14d68d.jpg'),
    'IMG-RAW-02': ASSET('1796177865713_478e5bda.jpg'),
    'IMG-RAW-03': ASSET('1796177865737_e84e0ee2.jpg'),
    'IMG-JAR-01': ASSET('1796177865630_14554a46.png'),
    'IMG-PACK-01': ASSET('1796177865657_eb0d3dd6.png'),
  },

  // =========================================================================
  // HERBS & BOTANICS (7 Visually Verified Products)
  // Dried Rose Petal and Rose Gulkand strictly separated.
  // =========================================================================
  'HRB-ASH-059': {
    'IMG-RAW-01': ASSET('1796097105387_3e28eab9.jpg'),
    'IMG-RAW-02': ASSET('1796097105428_bb2c9012.jpg'),
    'IMG-RAW-03': ASSET('1796097105469_6938e80a.png'),
    'IMG-JAR-01': ASSET('1796097105299_7c183373.jpg'),
    'IMG-PACK-01': ASSET('1796097105344_c0d91c77.jpg'),
  },
  'HRB-SHA-060': {
    'IMG-RAW-01': ASSET('1796097105204_1380b266.jpg'),
    'IMG-RAW-02': ASSET('1796097105247_c396956a.jpg'),
    'IMG-JAR-01': ASSET('1796097105170_0c4c6ce6.jpg'),
    'IMG-PACK-01': ASSET('1796097105131_a60464ef.jpg'),
  },
  'HRB-GUC-061': {
    // Byte-identical duplicate 1796097105023_a258b3d1.jpg excluded and flagged
    'IMG-RAW-01': ASSET('1796097104972_c43997b0.jpg'),
    'IMG-RAW-02': ASSET('1796097104997_a258b3d1.jpg'),
    'IMG-JAR-01': ASSET('1796097105081_dcbee027.png'),
    'IMG-PACK-01': ASSET('1796097105048_7b5fc849.png'),
  },
  'HRB-KDJ-062': {
    'IMG-RAW-01': ASSET('1796097104895_de8292da.jpg'),
    'IMG-RAW-02': ASSET('1796097104922_13eaf0da.jpg'),
    'IMG-RAW-03': ASSET('1796097104952_c6ab62e2.jpg'),
    'IMG-JAR-01': ASSET('1796097104835_7f6ff766.png'),
    'IMG-PACK-01': ASSET('1796097104868_a4424ecd.png'),
  },
  'HRB-GAR-063': {
    'IMG-RAW-01': ASSET('1796097104750_434667e5.jpg'),
    'IMG-RAW-02': ASSET('1796097104773_cf4e433d.jpg'),
    'IMG-RAW-03': ASSET('1796097104802_76329449.jpg'),
    'IMG-JAR-01': ASSET('1796097104683_5b1bd7cd.png'),
    'IMG-PACK-01': ASSET('1796097104723_69856046.png'),
  },
  'HRB-ROS-066': {
    'IMG-RAW-01': ASSET('1796097104569_f0a60f45.jpg'),
    'IMG-RAW-02': ASSET('1796097104602_11e069ab.jpg'),
    'IMG-RAW-03': ASSET('1796097104639_08181e6d.jpg'),
    'IMG-JAR-01': ASSET('1796097104532_61c1f019.png'),
    'IMG-PACK-01': ASSET('1796097104492_11442043.png'),
  },
  'HRB-GUL-068': {
    'IMG-RAW-01': ASSET('1796097104263_fe054728.jpeg'),
    'IMG-RAW-02': ASSET('1796097104285_697eeb62.jpg'),
    'IMG-RAW-03': ASSET('1796097104302_d7b87014.webp'),
    'IMG-JAR-01': ASSET('1796097104245_7e1feda4.png'),
  },

  // =========================================================================
  // OILS & PERSONAL CARE (8 Visually Verified Oils — Strictly Separated)
  // Walnut, Almond, Apricot Kernel, Lavender, Saffron, Sea Buckthorn,
  // Olive (Zaitoon), and Black Seed (Kalonji) Oils.
  // =========================================================================
  'OIL-WAL-069': {
    'IMG-RAW-01': ASSET('1796152613355_f6483636.jpg'),
    'IMG-RAW-02': ASSET('1796152613324_d23b6860.jpg'),
    'IMG-RAW-03': ASSET('1796152613300_315a89dc.jpg'),
    'IMG-PACK-01': ASSET('1796152613175_6c97787f.jpg'),
  },
  'OIL-ALM-070': {
    'IMG-RAW-01': ASSET('1796152469633_96aae0d6.jpg'),
    'IMG-RAW-02': ASSET('1796152469595_c845e24c.jpg'),
    'IMG-RAW-03': ASSET('1796152469650_0ccd9c27.jpg'),
    'IMG-JAR-01': ASSET('1796152469613_39f11eef.jpg'),
    'IMG-PACK-01': ASSET('1796152469580_77489221.jpg'),
  },
  'OIL-APR-071': {
    // Physical bottle with small-print "Almond Oil" typo (1796152613152_39b404cb.jpg) held for review
    'IMG-RAW-01': ASSET('1796152613255_6862af09.jpg'),
    'IMG-RAW-02': ASSET('1796152613226_f6cf91e2.jpg'),
    'IMG-RAW-03': ASSET('1796152613276_1d6c51c2.jpg'),
    'IMG-PACK-01': ASSET('1796152613203_40ca89f2.png'),
  },
  'OIL-LAV-072': {
    // Vecteezy-watermarked photo (1796152676981_75e96d4e.jpg) excluded and flagged
    'IMG-RAW-01': ASSET('1796152677041_50a57ab6.jpg'),
    'IMG-RAW-02': ASSET('1796152677016_99effb80.jpg'),
    'IMG-PACK-01': ASSET('1796152677064_c95ae00e.jpg'),
  },
  'OIL-SAF-073': {
    // Off-list Saffron Face Cream & Scrub skincare photos strictly isolated from Saffron Oil
    'IMG-RAW-01': ASSET('1796152895330_bc41fe2f.jpg'),
    'IMG-RAW-02': ASSET('1796152895357_d5646089.jpg'),
    'IMG-RAW-03': ASSET('1796152895380_2ae7b3bf.jpg'),
    'IMG-JAR-01': ASSET('1796152895304_3904c2a0.jpg'),
    'IMG-PACK-01': ASSET('1796152981923_4ae0af3f.jpg'),
  },
  'OIL-SBO-074': {
    'IMG-RAW-01': ASSET('1796152613105_d9285ff4.jpg'),
    'IMG-RAW-02': ASSET('1796152613063_2d78371f.webp'),
    'IMG-RAW-03': ASSET('1796152613083_7bc49a75.jpg'),
    'IMG-JAR-01': ASSET('1796152613124_20ea6660.jpg'),
    'IMG-PACK-01': ASSET('1796152613025_4a4674bb.png'),
  },
  'OIL-OLV-075': {
    'IMG-RAW-01': ASSET('1796152612959_66ff64f1.jpg'),
    'IMG-RAW-02': ASSET('1796152612886_47b3c14d.jpg'),
    'IMG-RAW-03': ASSET('1796152612921_aae81135.jpg'),
    'IMG-JAR-01': ASSET('1796152612994_963802d6.jpg'),
    'IMG-PACK-01': ASSET('1796152612856_69798fd4.png'),
  },
  'OIL-KLJ-076': {
    'IMG-RAW-01': ASSET('1796152612822_818edc84.jpg'),
    'IMG-RAW-02': ASSET('1796152612776_3a3f8a0d.jpg'),
    'IMG-RAW-03': ASSET('1796152612756_4ad602c1.jpg'),
    'IMG-JAR-01': ASSET('1796152612796_293d13f5.jpg'),
    'IMG-PACK-01': ASSET('1796152612734_061cbcd9.png'),
  },

  // =========================================================================
  // RAYA SKINCARE COLLECTION (6 Visually Verified Products — Exact Uploaded Photos)
  // =========================================================================
  'OIL-SFC-077': {
    'IMG-RAW-01': ASSET('1796192912127_b96d6392.jpg'),
    'IMG-RAW-02': ASSET('1796192912149_195e24c4.jpg'),
    'IMG-RAW-03': ASSET('1796192912171_ce38337b.jpg'),
    'IMG-JAR-01': ASSET('1796192912106_0caf3f30.jpg'),
  },
  'OIL-SFS-078': {
    'IMG-RAW-01': ASSET('1796192912082_f1181311.jpg'),
    'IMG-RAW-02': ASSET('1796192912056_25d2511c.jpg'),
    'IMG-RAW-03': ASSET('1796192912006_dd1d68da.jpg'),
    'IMG-JAR-01': ASSET('1796192912032_37239970.jpg'),
    'IMG-PACK-01': ASSET('1796192911981_28bd2740.jpg'),
  },
  'OIL-SFW-079': {
    // Watermarked bottle graphic (1796192911879_6af6b2b3.jpg) excluded
    'IMG-RAW-01': ASSET('1796192911953_d229e417.jpg'),
    'IMG-RAW-02': ASSET('1796192911849_3c281127.jpg'),
    'IMG-PACK-01': ASSET('1796192911928_2e092c66.jpg'),
  },
  'OIL-SLB-081': {
    'IMG-RAW-01': ASSET('1796192911740_0dece020.jpg'),
    'IMG-RAW-02': ASSET('1796192911674_f697bb22.jpg'),
    'IMG-JAR-01': ASSET('1796192911718_b06c0129.jpg'),
  },
  'OIL-BLB-082': {
    // Exact byte-identical duplicate (1796192911610_0ac6196e.jpg) excluded
    'IMG-RAW-01': ASSET('1796192911653_05cb6c2b.jpg'),
    'IMG-RAW-02': ASSET('1796192911590_2710d3c7.jpg'),
    'IMG-RAW-03': ASSET('1796192911631_c71740bb.jpg'),
    'IMG-JAR-01': ASSET('1796192911567_b1fdaf1e.jpg'),
    'IMG-PACK-01': ASSET('1796192911695_0ac6196e.jpg'),
  },
  'OIL-SSP-083': {
    // Exact byte-identical duplicate (1796192911809_4f690e5d.jpg) excluded
    'IMG-RAW-01': ASSET('1796192911829_296257bd.jpg'),
    'IMG-RAW-02': ASSET('1796192911760_5b4a8ea6.jpg'),
    'IMG-PACK-01': ASSET('1796192911781_4f690e5d.jpg'),
  },
};

export type AuditCategoryGroup =
  | 'Dry Fruits & Nuts'
  | 'Seeds'
  | 'Dates'
  | 'Dried Fruits & Berries'
  | 'Saffron & Kashmiri Speciality'
  | 'Honey'
  | 'Spices'
  | 'Herbs & Botanics'
  | 'Oils & Personal Care';

export interface BatchAuditSeedItem {
  id: string;
  fileName: string;
  url: string;
  detectedProductName: string;
  matchedSku: string;
  categoryGroup: AuditCategoryGroup;
  suggestedSlot: ProductImageSlotKey;
  confidence: number;
  needsReview: boolean;
  reviewFlagReason?: string;
  visualNotes: string;
}

/**
 * Flagged / alternate items from the Dry Fruits, Seeds, and Dates batch held for Admin Review.
 */
export const FLAGGED_UPLOAD_REVIEW_ITEMS: BatchAuditSeedItem[] = [
  {
    id: 'flag-medjool-brand',
    fileName: 'IMG_8a34c1eb-2847-44b2-a3cb-601f1e224e25_72c375cd.jpg',
    url: ASSET('IMG_8a34c1eb-2847-44b2-a3cb-601f1e224e25_72c375cd.jpg'),
    detectedProductName: 'Medjool Dates',
    matchedSku: 'SED-MED-030',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.96,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand packaging ("Khari Foods") detected on pouch. Excluded from storefront until official DIVINE ORGANICS pouch is uploaded.',
    visualNotes: 'Dark brown pouch labeled "Khari Foods Medjool Dates".',
  },
  {
    id: 'flag-sukkari-rutab-spelling',
    fileName: 'IMG_c30552bd-d14e-456d-8302-37dac100231c_575fbf8e.jpg',
    url: ASSET('IMG_c30552bd-d14e-456d-8302-37dac100231c_575fbf8e.jpg'),
    detectedProductName: 'Sukhri Dates (Label: Sukkari Rutab Dates)',
    matchedSku: 'SED-SUK-033',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-JAR-01',
    confidence: 0.93,
    needsReview: true,
    reviewFlagReason:
      'Spelling & brand variance flagged: Jar label reads "Sukkari Rutab Dates" with non-Divine Organics crown emblem (Master Catalogue SKU SED-SUK-033 is "Sukhri Dates"). Review before publishing.',
    visualNotes: 'Glass jar of golden-amber Sukkari Rutab dates with gold lid.',
  },
  {
    id: 'flag-flax-jar-brand',
    fileName: 'IMG_9a0c5914-815f-4963-8fd0-65930687a726_6c8deac3.jpg',
    url: ASSET('IMG_9a0c5914-815f-4963-8fd0-65930687a726_6c8deac3.jpg'),
    detectedProductName: 'Flax Seeds',
    matchedSku: 'SED-FLX-026',
    categoryGroup: 'Seeds',
    suggestedSlot: 'IMG-JAR-01',
    confidence: 0.95,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand label ("NEW... Raw Flax Seeds") detected on jar. Held back so only DIVINE ORGANICS branded packaging appears live.',
    visualNotes: 'Tall clear plastic jar of brown flax seeds with yellow/green third-party label.',
  },
  {
    id: 'flag-flax-pouch-brand',
    fileName: 'IMG_a927f9e8-2e14-4704-9afb-f94d3b35f755_ea3096e3.jpg',
    url: ASSET('IMG_a927f9e8-2e14-4704-9afb-f94d3b35f755_ea3096e3.jpg'),
    detectedProductName: 'Flax Seeds',
    matchedSku: 'SED-FLX-026',
    categoryGroup: 'Seeds',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.97,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand packaging ("Peepal Farm Organic Flax Seeds") detected. Held for replacement with official DIVINE ORGANICS pouch.',
    visualNotes: 'Kraft stand-up pouch labeled "Peepal Farm Organic Flax Seeds".',
  },
  {
    id: 'flag-nigella-jar-brand',
    fileName: 'IMG_1e2d74ee-75f1-47de-bf84-28c493acd46a_dc37b020.jpg',
    url: ASSET('IMG_1e2d74ee-75f1-47de-bf84-28c493acd46a_dc37b020.jpg'),
    detectedProductName: 'Black Seeds (Nigella Seeds / Kalonji)',
    matchedSku: 'SED-BLK-027',
    categoryGroup: 'Seeds',
    suggestedSlot: 'IMG-JAR-01',
    confidence: 0.94,
    needsReview: true,
    reviewFlagReason:
      'Generic / third-party jar label ("Organic Black Seed") detected rather than DIVINE ORGANICS branding. Review before assigning to IMG-JAR-01.',
    visualNotes: 'Glass spice jar of matte-black Nigella/Kalonji seeds beside flatbread.',
  },
  {
    id: 'alt-raisins-golden-extra',
    fileName: 'IMG-20261120-WA0076_dd8b3a3d.jpg',
    url: ASSET('IMG-20261120-WA0076_dd8b3a3d.jpg'),
    detectedProductName: 'Golden Raisins (Kishmish — Black & Golden)',
    matchedSku: 'DRY-KIS-010',
    categoryGroup: 'Dry Fruits & Nuts',
    suggestedSlot: 'IMG-RAW-01',
    confidence: 0.96,
    needsReview: true,
    reviewFlagReason:
      'Additional raw angle for Golden Raisins (DRY-KIS-010 already has Black & Golden shots assigned). Confirm if you want to split Black & Golden Raisins into separate SKUs or swap slot.',
    visualNotes: 'Glass bowl overflowing with plump golden-green raisins.',
  },
  {
    id: 'alt-raisins-black-extra',
    fileName: 'IMG-20261120-WA0078_3a01b066.jpg',
    url: ASSET('IMG-20261120-WA0078_3a01b066.jpg'),
    detectedProductName: 'Black Raisins (Kishmish — Black & Golden)',
    matchedSku: 'DRY-KIS-010',
    categoryGroup: 'Dry Fruits & Nuts',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.96,
    needsReview: true,
    reviewFlagReason:
      'Additional close-up raw angle for Black Raisins (DRY-KIS-010). Select to swap into IMG-RAW-02 if preferred.',
    visualNotes: 'Macro texture view of dark blue-black dried raisins.',
  },
  {
    id: 'alt-pecan-gold-pouch',
    fileName: 'IMG-20261121-WA0044_889056cb.jpg',
    url: ASSET('IMG-20261121-WA0044_889056cb.jpg'),
    detectedProductName: 'Pecan Nuts (Shahi Akhrot)',
    matchedSku: 'DRY-PEC-015',
    categoryGroup: 'Dry Fruits & Nuts',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.95,
    needsReview: true,
    reviewFlagReason:
      'Alternate DIVINE ORGANICS golden pouch (note label spelling "In Shell Peccan Nut"). Primary Kashmir mountain pouch is already mapped to IMG-PACK-01.',
    visualNotes: 'Gold stand-up DIVINE ORGANICS pouch of in-shell pecans.',
  },
  {
    id: 'alt-pecan-white-pouch',
    fileName: 'IMG-20261121-WA0048_d846b445.jpg',
    url: ASSET('IMG-20261121-WA0048_d846b445.jpg'),
    detectedProductName: 'Pecan Nuts (Shahi Akhrot)',
    matchedSku: 'DRY-PEC-015',
    categoryGroup: 'Dry Fruits & Nuts',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.95,
    needsReview: true,
    reviewFlagReason:
      'Alternate DIVINE ORGANICS white pouch for Pecan Nuts (With Shell). Primary pouch already mapped.',
    visualNotes: 'White stand-up DIVINE ORGANICS pouch with pecan nuts in glass bowl.',
  },
  {
    id: 'alt-mabroom-bowl-extra',
    fileName: 'IMG_3d61d8a3-3180-43db-b7d2-de85df5e13e4_3601f8a2.jpg',
    url: ASSET('IMG_3d61d8a3-3180-43db-b7d2-de85df5e13e4_3601f8a2.jpg'),
    detectedProductName: 'Mabroom Dates',
    matchedSku: 'SED-MAB-032',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.91,
    needsReview: true,
    reviewFlagReason:
      'Additional raw angle for Mabroom Dates (3 raw slots already filled). Choose to swap if preferred.',
    visualNotes: 'Amber-brown chewy dates in blue-rimmed ceramic bowl.',
  },
];

/**
 * Flagged, duplicate, third-party-branded, watermarked, or cross-category items detected
 * in the Spices & Herbs upload batch — held strictly out of auto-publishing for admin review.
 */
export const SPICES_HERBS_FLAGGED_ITEMS: BatchAuditSeedItem[] = [
  {
    id: 'flag-cinnamon-keralam-brand',
    fileName: '1796097244675_867d7d84.jpg',
    url: ASSET('1796097244675_867d7d84.jpg'),
    detectedProductName: 'Cinnamon',
    matchedSku: 'SPC-CIN-055',
    categoryGroup: 'Spices',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.97,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand packaging ("Keralam Royal Cinnamon") detected on pouch. Excluded from Cinnamon (SPC-CIN-055) until an official DIVINE ORGANICS pouch is uploaded.',
    visualNotes: 'Gold stand-up pouch labeled "Keralam Royal Cinnamon" with whole cinnamon quills.',
  },
  {
    id: 'flag-green-cardamom-kashmirica-watermark',
    fileName: '1796097244971_6f7e57ec.webp',
    url: ASSET('1796097244971_6f7e57ec.webp'),
    detectedProductName: 'Green Cardamom',
    matchedSku: 'SPC-GCR-053',
    categoryGroup: 'Spices',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.95,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand watermark ("KASHMIRICA") detected in top-left corner. Excluded from Green Cardamom (SPC-GCR-053) storefront gallery.',
    visualNotes: 'Stone bowl & wooden spoon with green cardamom pods carrying "KASHMIRICA" corner watermark.',
  },
  {
    id: 'flag-guchi-exact-duplicate',
    fileName: '1796097105023_a258b3d1.jpg',
    url: ASSET('1796097105023_a258b3d1.jpg'),
    detectedProductName: 'Guchi Mushroom',
    matchedSku: 'HRB-GUC-061',
    categoryGroup: 'Herbs & Botanics',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Exact duplicate of 1796097104997_a258b3d1.jpg already assigned to IMG-RAW-02 for Guchi Mushroom (HRB-GUC-061). Skipped automatically.',
    visualNotes: 'Duplicate close-up of dried Himalayan wild morel (Guchi) mushrooms.',
  },
  {
    id: 'flag-chili-extra-raw-angle',
    fileName: '1796097245585_893b5c2e.jpg',
    url: ASSET('1796097245585_893b5c2e.jpg'),
    detectedProductName: 'Kashmiri Red Chili',
    matchedSku: 'SPC-RCH-049',
    categoryGroup: 'Spices',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.96,
    needsReview: true,
    reviewFlagReason:
      'Additional 4th raw angle for Kashmiri Red Chili (SPC-RCH-049 already has 3 clean raw angles + jar + pouch mapped). Swap into a slot if preferred.',
    visualNotes: 'Whole dried Kashmiri red chilies arranged on a round wooden board.',
  },
  {
    id: 'flag-cross-cat-kalmi-pouch',
    fileName: '1796098657935_4f700bd3.png',
    url: ASSET('1796098657935_4f700bd3.png'),
    detectedProductName: 'Kalmi Dates (Cross-Category Duplicate)',
    matchedSku: 'SED-KAL-029',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Cross-category protection: This DIVINE ORGANICS Kalmi Dates pouch belongs to Seeds & Dates (SED-KAL-029), not Saffron/Spices/Herbs. Already mapped to SED-KAL-029.',
    visualNotes: 'Purple DIVINE ORGANICS pouch labeled "KALMI DATES" (duplicate of existing verified asset).',
  },
  {
    id: 'flag-cross-cat-kalmi-jar',
    fileName: '1796098657954_3b9a351f.png',
    url: ASSET('1796098657954_3b9a351f.png'),
    detectedProductName: 'Kalmi Dates (Cross-Category Duplicate)',
    matchedSku: 'SED-KAL-029',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-JAR-01',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Cross-category protection: DIVINE ORGANICS Kalmi Dates jar belongs to Seeds & Dates (SED-KAL-029) and is already mapped.',
    visualNotes: 'Clear DIVINE ORGANICS jar labeled "KALMI DATES".',
  },
  {
    id: 'flag-cross-cat-kalmi-raw-1',
    fileName: '1796098657969_6051cdc2.jpg',
    url: ASSET('1796098657969_6051cdc2.jpg'),
    detectedProductName: 'Kalmi Dates (Cross-Category Duplicate)',
    matchedSku: 'SED-KAL-029',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-RAW-01',
    confidence: 0.98,
    needsReview: true,
    reviewFlagReason:
      'Cross-category protection: Kalmi Dates raw shot belongs to Seeds & Dates (SED-KAL-029) and is already mapped.',
    visualNotes: 'Cluster of dark elongated Kalmi Dates isolated on white background.',
  },
  {
    id: 'flag-cross-cat-kalmi-raw-2',
    fileName: '1796098657987_9dcbb227.jpg',
    url: ASSET('1796098657987_9dcbb227.jpg'),
    detectedProductName: 'Kalmi Dates (Cross-Category Duplicate)',
    matchedSku: 'SED-KAL-029',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.98,
    needsReview: true,
    reviewFlagReason:
      'Cross-category protection: Kalmi Dates wooden bowl shot belongs to Seeds & Dates (SED-KAL-029) and is already mapped.',
    visualNotes: 'Overhead view of dark Kalmi Dates in a wooden bowl.',
  },
  {
    id: 'flag-cross-cat-medjool-raw-1',
    fileName: '1796098658004_4dc057e0.jpg',
    url: ASSET('1796098658004_4dc057e0.jpg'),
    detectedProductName: 'Medjool Dates (Cross-Category Duplicate)',
    matchedSku: 'SED-MED-030',
    categoryGroup: 'Dates',
    suggestedSlot: 'IMG-RAW-01',
    confidence: 0.98,
    needsReview: true,
    reviewFlagReason:
      'Cross-category protection: Medjool Dates raw shot belongs to Seeds & Dates (SED-MED-030) and is already mapped.',
    visualNotes: 'Glossy plump Medjool Dates in a ceramic bowl.',
  },
  // =========================================================================
  // BATCH #10 FLAGGED AUDIT ITEMS — WATERMARKS & DUPLICATES (BERRIES & SAFFRON)
  // =========================================================================
  {
    id: 'flag-cranberry-exact-duplicate',
    fileName: '1796112537340_6d679663.jpg',
    url: ASSET('1796112537340_6d679663.jpg'),
    detectedProductName: 'Cranberries (Exact Duplicate)',
    matchedSku: 'BER-CRN-034',
    categoryGroup: 'Dried Fruits & Berries',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Exact byte-identical duplicate of 1796112537312_6d679663.jpg already mapped to IMG-RAW-02 for Cranberries (BER-CRN-034). Excluded automatically.',
    visualNotes: 'Duplicate overhead wooden bowl of dried ruby cranberries.',
  },
  {
    id: 'flag-kiwi-jain-watermark',
    fileName: '1796114685414_9e0a0fd7.jpg',
    url: ASSET('1796114685414_9e0a0fd7.jpg'),
    detectedProductName: 'Dried Kiwi (Third-Party Watermark)',
    matchedSku: 'BER-KIW-039',
    categoryGroup: 'Dried Fruits & Berries',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.97,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand watermark ("Jain · Quality · Purity · Heritage") detected in bottom-right corner. Excluded from Dried Kiwi (BER-KIW-039) storefront gallery.',
    visualNotes: 'Wooden bowl of dehydrated green kiwi slices carrying "Jain" diamond watermark.',
  },
  {
    id: 'flag-blackberry-jain-watermark',
    fileName: '1796114685819_fa130364.jpg',
    url: ASSET('1796114685819_fa130364.jpg'),
    detectedProductName: 'Blackberries / Dark Berries (Third-Party Watermark)',
    matchedSku: 'BER-BLK-036',
    categoryGroup: 'Dried Fruits & Berries',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.96,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand watermark ("Jain · Quality · Purity · Heritage") detected in bottom-right corner. Excluded from Blackberries (BER-BLK-036) storefront gallery.',
    visualNotes: 'Burlap sack spilling dark dried berries with "Jain" diamond watermark.',
  },
  {
    id: 'flag-pineapple-shutterstock-watermark',
    fileName: '1796115927786_82d3de7f.jpg',
    url: ASSET('1796115927786_82d3de7f.jpg'),
    detectedProductName: 'Dried Pineapple (Stock Watermark)',
    matchedSku: 'BER-PIN-041',
    categoryGroup: 'Dried Fruits & Berries',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Stock photo watermark bar ("shutterstock.com · 2355602829") detected at bottom edge. Excluded from Dried Pineapple (BER-PIN-041).',
    visualNotes: 'Wooden bowl of dried pineapple rings with bottom Shutterstock attribution strip.',
  },
  {
    id: 'flag-pineapple-visual-duplicate',
    fileName: '1796115927832_8dae5b78.jpg',
    url: ASSET('1796115927832_8dae5b78.jpg'),
    detectedProductName: 'Dried Pineapple (Visual Duplicate)',
    matchedSku: 'BER-PIN-041',
    categoryGroup: 'Dried Fruits & Berries',
    suggestedSlot: 'IMG-RAW-01',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Visual duplicate of 1796115927810_f7a7ac1d.jpg already mapped to IMG-RAW-01 for Dried Pineapple (BER-PIN-041). Skipped automatically.',
    visualNotes: 'Identical full-frame close-up of dried yellow pineapple rings.',
  },
  {
    id: 'flag-saffron-lowres-duplicate',
    fileName: '1796116411386_016a6ae2.jpg',
    url: ASSET('1796116411386_016a6ae2.jpg'),
    detectedProductName: 'Kashmiri Saffron (Lower-Res Duplicate)',
    matchedSku: 'SAF-KES-018',
    categoryGroup: 'Saffron & Kashmiri Speciality',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Lower-resolution duplicate (80 KB) of 1796116411432_b2fd24f2.jpg (317 KB) already assigned to IMG-PACK-01 for Kashmiri Saffron (SAF-KES-018).',
    visualNotes: 'Three DIVINE ORGANICS Kashmiri Saffron jars beside crocus flowers (duplicate).',
  },
  {
    id: 'flag-seabuckthorn-miduty-watermark-1',
    fileName: '1796116757036_827b01f5.jpg',
    url: ASSET('1796116757036_827b01f5.jpg'),
    detectedProductName: 'Sea Buckthorn Juice (Third-Party Watermark)',
    matchedSku: 'SAF-SBJ-021',
    categoryGroup: 'Saffron & Kashmiri Speciality',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.98,
    needsReview: true,
    reviewFlagReason:
      'Third-party brand watermark ("Miduty") detected in top-right corner. Excluded from Sea Buckthorn Juice (SAF-SBJ-021) storefront gallery.',
    visualNotes: 'Glass and cork bottle of orange sea buckthorn juice carrying "Miduty" corner logo.',
  },
  {
    id: 'flag-seabuckthorn-miduty-watermark-2',
    fileName: '1796116757058_827b01f5.jpg',
    url: ASSET('1796116757058_827b01f5.jpg'),
    detectedProductName: 'Sea Buckthorn Juice (Duplicate + Third-Party Watermark)',
    matchedSku: 'SAF-SBJ-021',
    categoryGroup: 'Saffron & Kashmiri Speciality',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Exact byte-identical duplicate of 1796116757036_827b01f5.jpg AND carries third-party "Miduty" watermark. Excluded automatically.',
    visualNotes: 'Duplicate Miduty-watermarked sea buckthorn juice photograph.',
  },
  // =========================================================================
  // BATCH #11 FLAGGED AUDIT ITEMS — OILS, HONEY, MUSLI & OFF-LIST SKINCARE (13 FILES)
  // =========================================================================
  {
    id: 'flag-apricot-oil-label-conflict',
    fileName: '1796152613152_39b404cb.jpg',
    url: ASSET('1796152613152_39b404cb.jpg'),
    detectedProductName: 'Apricot Kernel Oil (Small-Print Label Conflict)',
    matchedSku: 'OIL-APR-071',
    categoryGroup: 'Oils & Personal Care',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.96,
    needsReview: true,
    reviewFlagReason:
      'Label text contradiction detected: Physical DIVINE ORGANICS "Apricot Oil" bottles contain a small-print typo reading "100% Pure Cold Pressed Almond Oil". Held for manual review; clean Apricot Kernel Oil bottle (1796152613203_40ca89f2.png) is published instead.',
    visualNotes: 'Two amber DIVINE ORGANICS Apricot Oil bottles on wood with conflicting Almond Oil fine print.',
  },
  {
    id: 'flag-lavender-oil-vecteezy-watermark',
    fileName: '1796152676981_75e96d4e.jpg',
    url: ASSET('1796152676981_75e96d4e.jpg'),
    detectedProductName: 'Lavender Oil (Stock Watermark)',
    matchedSku: 'OIL-LAV-072',
    categoryGroup: 'Oils & Personal Care',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Repeated "Vecteezy" stock watermark detected across the image. Excluded from Lavender Oil (OIL-LAV-072) storefront gallery.',
    visualNotes: 'Essential oil bottle with lavender sprigs carrying diagonal Vecteezy watermarks.',
  },
  {
    id: 'flag-multiflora-honey-promo-infographic',
    fileName: '1796181511606_186bacc4.png',
    url: ASSET('1796181511606_186bacc4.png'),
    detectedProductName: 'Multiflora Honey (Regional Promotional Infographic)',
    matchedSku: 'HNY-MUL-044',
    categoryGroup: 'Honey',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.95,
    needsReview: true,
    reviewFlagReason:
      'Promotional text-overlay infographic claiming "Forests of Bihar & Uttarakhand" detected. Held for manual admin review so unverified regional claims are not auto-published.',
    visualNotes: 'Multiflora Honey graphic banner with regional sourcing text overlay.',
  },
  {
    id: 'flag-saffron-honey-ambiguous-dark-dipper',
    fileName: '1796181511485_c940f18c.jpg',
    url: ASSET('1796181511485_c940f18c.jpg'),
    detectedProductName: 'Dark Amber Honey (Ambiguous Variety — No Distinct Saffron Strands)',
    matchedSku: 'HNY-SAF-045',
    categoryGroup: 'Honey',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.82,
    needsReview: true,
    reviewFlagReason:
      'Honey cross-verification hold: Dark amber honey dipper shot lacks clearly visible saffron strands and visually resembles Black Forest or dark Multiflora honey. Held to prevent honey variety mixing.',
    visualNotes: 'Dark honey dripping from wooden dipper without visible saffron stigma strands.',
  },
  {
    id: 'flag-honeyvora-visual-duplicate',
    fileName: '1796181511170_72b23a5b.jpg',
    url: ASSET('1796181511170_72b23a5b.jpg'),
    detectedProductName: 'HoneyVora (Visual Duplicate)',
    matchedSku: 'HNY-VRA-047',
    categoryGroup: 'Honey',
    suggestedSlot: 'IMG-RAW-02',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Visual duplicate (tight crop) of 1796181511118_ed919b2c.jpg already assigned to IMG-RAW-02 for HoneyVora (HNY-VRA-047). Skipped automatically.',
    visualNotes: 'Duplicate dry-fruits-in-honey jar photograph.',
  },
  {
    id: 'flag-musli-raw-bionest-brand',
    fileName: '1796177865759_5461d6b4.jpg',
    url: ASSET('1796177865759_5461d6b4.jpg'),
    detectedProductName: 'Musli Raw (Third-Party Competitor Brand)',
    matchedSku: 'SPC-MSR-057',
    categoryGroup: 'Spices',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.98,
    needsReview: true,
    reviewFlagReason:
      'Third-party competitor brand packaging ("bionest HERBALS") detected on pouch. Excluded from Musli Raw (SPC-MSR-057) storefront gallery.',
    visualNotes: 'Competitor pouch labeled "bionest HERBALS" with raw Safed Musli roots.',
  },
  {
    id: 'flag-musli-powder-text-banner',
    fileName: '1796177865675_266d3dfe.jpg',
    url: ASSET('1796177865675_266d3dfe.jpg'),
    detectedProductName: 'Musli Powder (Promotional Text Banner Overlay)',
    matchedSku: 'SPC-MSP-058',
    categoryGroup: 'Spices',
    suggestedSlot: 'IMG-RAW-03',
    confidence: 0.94,
    needsReview: true,
    reviewFlagReason:
      'Bold black top text banner ("Safed Musli Powder") overlaid on raw photograph. Held for manual review; 3 clean text-free raw shots + official jar & pouch are already mapped.',
    visualNotes: 'Bowl of white Musli Powder with black promotional top header bar.',
  },
  // =========================================================================
  // RAYA SKINCARE BATCH AUDIT HOLDS (4 FILES: 2 DUPLICATES, 1 WATERMARK, 1 COMBO)
  // =========================================================================
  {
    id: 'flag-raya-facewash-kashmircart-watermark',
    fileName: '1796192911879_6af6b2b3.jpg',
    url: ASSET('1796192911879_6af6b2b3.jpg'),
    detectedProductName: 'Raya Saffron Face Wash (Third-Party URL Watermark)',
    matchedSku: 'OIL-SFW-079',
    categoryGroup: 'Oils & Personal Care',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Third-party retailer URL watermark ("WWW.KASHMIRCART.IN") printed across bottle label. Excluded; 3 clean watermark-free Raya Saffron Face Wash photographs are published.',
    visualNotes: 'Raya Kashmiri Saffron Face Wash 200ml ingredients graphic with retailer URL watermark.',
  },
  {
    id: 'flag-raya-cream-multi-product-combo',
    fileName: '1796192911904_85b63f0f.jpg',
    url: ASSET('1796192911904_85b63f0f.jpg'),
    detectedProductName: 'Raya Multi-Product Bundle Graphic (Lip Butter + Face Wash + Cream)',
    matchedSku: 'OIL-SFC-077',
    categoryGroup: 'Oils & Personal Care',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.98,
    needsReview: true,
    reviewFlagReason:
      'Multi-product collage showing Lip Butter, Face Wash, and Face Cream together. Held to prevent mixing multiple products inside a single-product gallery.',
    visualNotes: 'Raya skincare graphic featuring three separate products side by side.',
  },
  {
    id: 'flag-raya-soap-duplicate',
    fileName: '1796192911809_4f690e5d.jpg',
    url: ASSET('1796192911809_4f690e5d.jpg'),
    detectedProductName: 'Raya Saffron Soap (Exact Duplicate)',
    matchedSku: 'OIL-SSP-083',
    categoryGroup: 'Oils & Personal Care',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Exact byte-identical duplicate of 1796192911781_4f690e5d.jpg already mapped to Raya Saffron Soap (OIL-SSP-083). Skipped automatically.',
    visualNotes: 'Duplicate yellow Raya Kashmiri Saffron Hand Crafted Soap carton.',
  },
  {
    id: 'flag-raya-beetroot-lip-butter-duplicate',
    fileName: '1796192911610_0ac6196e.jpg',
    url: ASSET('1796192911610_0ac6196e.jpg'),
    detectedProductName: 'Raya Beetroot Lip Butter (Exact Duplicate)',
    matchedSku: 'OIL-BLB-082',
    categoryGroup: 'Oils & Personal Care',
    suggestedSlot: 'IMG-PACK-01',
    confidence: 0.99,
    needsReview: true,
    reviewFlagReason:
      'Exact byte-identical duplicate of 1796192911695_0ac6196e.jpg already mapped to Raya Beetroot Lip Butter (OIL-BLB-082). Skipped automatically.',
    visualNotes: 'Duplicate Raya Beetroot Lip Butter benefits card.',
  },
];

export interface TargetProductBlueprint {
  sku: string;
  name: string;
  categoryId: string;
  categoryLabel:
    | 'Saffron & Kashmiri Speciality'
    | 'Dried Fruits & Berries'
    | 'Honey'
    | 'Spices'
    | 'Herbs & Botanics'
    | 'Oils & Personal Care';
  separationRule: string;
  defaultOrigin?: string;
}

/**
 * Exact 33-product blueprint for the Admin AI-Assisted Product-by-Product Addition Workflow.
 * Enforces category & berry boundaries and prevents accidental merging or mixing.
 */
export const TARGET_PRODUCT_ADDITION_BLUEPRINTS: TargetProductBlueprint[] = [
  // CATEGORY 1: SAFFRON & KASHMIRI SPECIALITY (5 Products)
  {
    sku: 'SAF-KES-018',
    name: 'Kashmiri Saffron',
    categoryId: 'cat-saffron-kashmiri-specialities',
    categoryLabel: 'Saffron & Kashmiri Speciality',
    separationRule: 'Exclusive to Kashmiri Saffron crimson stigmas/jars. Never mix with Kashmiri Kahwa or Kashmiri Red Chili.',
    defaultOrigin: 'Pampore, Kashmir',
  },
  {
    sku: 'SAF-SHI-019',
    name: 'Himalayan Shilajit',
    categoryId: 'cat-saffron-kashmiri-specialities',
    categoryLabel: 'Saffron & Kashmiri Speciality',
    separationRule: 'Exclusive to Himalayan Shilajit resin jars/packs. Never mix with Ashwagandha or Keeda Jadi.',
    defaultOrigin: 'Himalayas',
  },
  {
    sku: 'SAF-KEH-020',
    name: 'Kashmiri Kahwa',
    categoryId: 'cat-saffron-kashmiri-specialities',
    categoryLabel: 'Saffron & Kashmiri Speciality',
    separationRule: 'Exclusive to Kashmiri Kahwa green tea & spice infusion blend. Never mix with Kashmiri Saffron or Green Cardamom.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'SAF-SBJ-021',
    name: 'Sea Buckthorn Juice',
    categoryId: 'cat-saffron-kashmiri-specialities',
    categoryLabel: 'Saffron & Kashmiri Speciality',
    separationRule: 'Exclusive to Sea Buckthorn Juice bottles. Keep strictly separate from Mixed Berries Juice.',
    defaultOrigin: 'Ladakh & Himalayas',
  },
  {
    sku: 'SAF-MBJ-022',
    name: 'Mixed Berries Juice',
    categoryId: 'cat-saffron-kashmiri-specialities',
    categoryLabel: 'Saffron & Kashmiri Speciality',
    separationRule: 'Exclusive to Mixed Berries Juice bottles. Keep strictly separate from Sea Buckthorn Juice.',
    defaultOrigin: 'Himalayas',
  },

  // CATEGORY 2: SPICES (10 Products)
  {
    sku: 'SPC-RCH-049',
    name: 'Kashmiri Red Chili',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Exclusive to Kashmiri Red Chili whole pods/jars/packs. Never mix with Kashmiri Saffron or Masala Tiki.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'SPC-ZEE-050',
    name: 'Shahi Jeera',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Exclusive to Shahi Jeera (Black Cumin) slender aromatic seeds. Never confuse with Nigella/Kalonji or Flax Seeds.',
    defaultOrigin: 'Kashmir & Himalayas',
  },
  {
    sku: 'SPC-RAJ-051',
    name: 'Kashmiri Rajma',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Exclusive to small deep-red Kashmiri Rajma kidney beans.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'SPC-MTK-052',
    name: 'Masala Tiki',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Exclusive to traditional Kashmiri Ver (Masala Tiki) spice cakes & tubs.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'SPC-GCR-053',
    name: 'Green Cardamom',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Must remain strictly separate from Black Cardamom and Cinnamon.',
  },
  {
    sku: 'SPC-BCR-054',
    name: 'Black Cardamom',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Must remain strictly separate from Green Cardamom and Cinnamon.',
  },
  {
    sku: 'SPC-CIN-055',
    name: 'Cinnamon',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Must remain strictly separate from Green Cardamom and Black Cardamom.',
  },
  {
    sku: 'SPC-HNG-056',
    name: 'Asafoetida',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'Exclusive to Asafoetida (Hing) resin/powder containers.',
  },
  {
    sku: 'SPC-MSR-057',
    name: 'Musli Raw',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'CRITICAL: Do NOT merge with Musli Powder. Must contain whole/raw dried Musli roots only.',
  },
  {
    sku: 'SPC-MSP-058',
    name: 'Musli Powder',
    categoryId: 'cat-spices-pantry',
    categoryLabel: 'Spices',
    separationRule: 'CRITICAL: Do NOT merge with Musli Raw. Must contain finely milled Musli powder only.',
  },

  // CATEGORY 3: HERBS & BOTANICS (7 Products)
  {
    sku: 'HRB-ASH-059',
    name: 'Ashwagandha Powder',
    categoryId: 'cat-herbs-botanicals',
    categoryLabel: 'Herbs & Botanics',
    separationRule: 'Exclusive to Ashwagandha Powder. Never confuse with Shatavari or Musli Powder.',
  },
  {
    sku: 'HRB-SHA-060',
    name: 'Shatavari',
    categoryId: 'cat-herbs-botanicals',
    categoryLabel: 'Herbs & Botanics',
    separationRule: 'Exclusive to Shatavari root/powder. Never confuse with Ashwagandha Powder or Musli.',
  },
  {
    sku: 'HRB-GUC-061',
    name: 'Gucchi Mushroom',
    categoryId: 'cat-herbs-botanicals',
    categoryLabel: 'Herbs & Botanics',
    separationRule: 'Exclusive to wild Himalayan Gucchi (Morel) mushrooms.',
    defaultOrigin: 'Himalayas',
  },
  {
    sku: 'HRB-KDJ-062',
    name: 'Keeda Jadi',
    categoryId: 'cat-herbs-botanicals',
    categoryLabel: 'Herbs & Botanics',
    separationRule: 'Exclusive to Himalayan Cordyceps (Keeda Jadi). Never mix with Gucchi Mushroom or Shilajit.',
    defaultOrigin: 'Himalayas',
  },
  {
    sku: 'HRB-GAR-063',
    name: 'Himalayan Garlic',
    categoryId: 'cat-herbs-botanicals',
    categoryLabel: 'Herbs & Botanics',
    separationRule: 'Exclusive to single-clove Himalayan Garlic (Kashmiri Lehsun).',
    defaultOrigin: 'Kashmir & Himalayas',
  },
  {
    sku: 'HRB-ROS-066',
    name: 'Dried Rose Petal',
    categoryId: 'cat-herbs-botanicals',
    categoryLabel: 'Herbs & Botanics',
    separationRule: 'CRITICAL: Do NOT merge with Rose Gulkand. Sun-dried pink/magenta rose petals only.',
  },
  {
    sku: 'HRB-GUL-068',
    name: 'Rose Gulkand',
    categoryId: 'cat-herbs-botanicals',
    categoryLabel: 'Herbs & Botanics',
    separationRule: 'CRITICAL: Do NOT merge with Dried Rose Petal. Sweet rose petal preserve (Gulkand) only.',
  },

  // CATEGORY 4: DRIED FRUITS & BERRIES (9 Products — Strict Berry & Fruit Separation)
  {
    sku: 'BER-CRN-034',
    name: 'Cranberries',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'CRITICAL BERRY CHECK: Ruby-crimson elongated/flattened dried cranberries only. Never confuse with Dried Cherries or Goji Berries.',
  },
  {
    sku: 'BER-BLU-035',
    name: 'Blueberries',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'CRITICAL BERRY CHECK: Small round dusty-indigo/blue dried blueberries with 5-point calyx dimple only. Never confuse with Blackberries or Black Raisins.',
  },
  {
    sku: 'BER-BLK-036',
    name: 'Blackberries',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'CRITICAL BERRY CHECK: Larger jet-black wrinkled dried blackberries only. Never mix with Blueberries, Black Raisins, or Munakka.',
  },
  {
    sku: 'BER-GOJ-037',
    name: 'Goji Berries',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'CRITICAL BERRY CHECK: Elongated bright orange-red oblong Himalayan Goji berries only. Never confuse with Cranberries or Cherries.',
    defaultOrigin: 'Himalayas',
  },
  {
    sku: 'BER-PCH-038',
    name: 'Dried Peaches (Red, Yellow & Green)',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'Exclusive to Red, Yellow & Green Dried Peaches. Never mix with Dried Mango or Apricots.',
  },
  {
    sku: 'BER-KIW-039',
    name: 'Dried Kiwi',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'Exclusive to dehydrated emerald-green kiwi slices with radial black seeds. Reject watermarked images.',
  },
  {
    sku: 'BER-MNG-040',
    name: 'Dried Mango',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'Exclusive to golden elongated dried mango slices/strips. Never mix with Dried Pineapple or Dried Peaches.',
  },
  {
    sku: 'BER-PIN-041',
    name: 'Dried Pineapple',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'Exclusive to circular cored dehydrated yellow pineapple rings. Reject Shutterstock/stock-watermarked images.',
  },
  {
    sku: 'BER-CHR-042',
    name: 'Dried Cherries',
    categoryId: 'cat-dried-fruits-berries',
    categoryLabel: 'Dried Fruits & Berries',
    separationRule: 'CRITICAL BERRY CHECK: Glossy round pitted red dried cherries only. Never mix with Cranberries, Goji Berries, or Strawberries.',
  },

  // CATEGORY 5: HONEY (6 Products — Strict Variety & Blend Separation)
  {
    sku: 'HNY-ACA-043',
    name: 'Acacia Honey',
    categoryId: 'cat-honey',
    categoryLabel: 'Honey',
    separationRule: 'CRITICAL HONEY CHECK: Pale golden translucent Kashmiri Acacia Honey only. Never mix with Multiflora Honey or Saffron Honey.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'HNY-MUL-044',
    name: 'Multiflora Honey',
    categoryId: 'cat-honey',
    categoryLabel: 'Honey',
    separationRule: 'CRITICAL HONEY CHECK: Natural warm-amber Multiflora Honey only. Never confuse with pale Acacia Honey or dark Black Forest Honey. Reject regional promo infographics.',
  },
  {
    sku: 'HNY-SAF-045',
    name: 'Saffron Honey',
    categoryId: 'cat-honey',
    categoryLabel: 'Honey',
    separationRule: 'CRITICAL HONEY CHECK: Must clearly display crimson saffron strands or official Saffron Honey labeling. Never mix with plain Acacia, Multiflora, or Black Forest Honey.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'HNY-BFR-046',
    name: 'Black Forest Honey',
    categoryId: 'cat-honey',
    categoryLabel: 'Honey',
    separationRule: 'CRITICAL HONEY CHECK: Deep dark-brown forest honey only. Never mix with Saffron Honey, Multiflora Honey, or Acacia Honey.',
  },
  {
    sku: 'HNY-VRA-047',
    name: 'HoneyVora (Dry Fruits with Honey)',
    categoryId: 'cat-honey',
    categoryLabel: 'Honey',
    separationRule: 'CRITICAL BLEND CHECK: Standard Dry Fruits with Honey (HoneyVora) only. Do NOT merge with HoneyVora Royal Blend (HNY-VRR-048).',
  },
  {
    sku: 'HNY-VRR-048',
    name: 'HoneyVora Royal Blend (Dry Fruits with Honey, Saffron & Shilajit)',
    categoryId: 'cat-honey',
    categoryLabel: 'Honey',
    separationRule: 'CRITICAL BLEND CHECK: Premium Royal Blend with Saffron & Shilajit only. Do NOT merge with regular HoneyVora (HNY-VRA-047).',
  },

  // CATEGORY 6: OILS & PERSONAL CARE (8 Cold-Pressed & Botanical Oils — Strictly Separated)
  {
    sku: 'OIL-WAL-069',
    name: 'Walnut Oil',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Cold-pressed Walnut Oil with walnut kernels/shells or Walnut Oil label only. Never confuse with Almond Oil or Apricot Kernel Oil.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'OIL-ALM-070',
    name: 'Almond Oil',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Cold-pressed Almond Oil with almonds or Almond Oil label only. Never mix with Walnut Oil or Apricot Kernel Oil.',
  },
  {
    sku: 'OIL-APR-071',
    name: 'Apricot Kernel Oil',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Apricot Kernel Oil only. Inspect fine print carefully to reject misprinted "Almond Oil" labels. Never mix with Almond or Walnut Oil.',
    defaultOrigin: 'Ladakh & Kashmir',
  },
  {
    sku: 'OIL-LAV-072',
    name: 'Lavender Oil',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Kashmiri Lavender essential oil with lavender blooms/label only. Never confuse with Saffron Oil. Reject Vecteezy/stock watermarks.',
    defaultOrigin: 'Kashmir',
  },
  {
    sku: 'OIL-SAF-073',
    name: 'Saffron Oil',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Saffron Oil dropper bottles/strands only. Never mix with Lavender Oil, Sea Buckthorn Oil, Saffron Face Cream (OIL-SFC-077), or Saffron Face Scrub (OIL-SFS-078).',
    defaultOrigin: 'Pampore, Kashmir',
  },
  {
    sku: 'OIL-SBO-074',
    name: 'Sea Buckthorn Oil',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Vibrant orange Sea Buckthorn Oil with orange berries/label only. Never mix with Saffron Oil or Sea Buckthorn Juice.',
    defaultOrigin: 'Ladakh & Himalayas',
  },
  {
    sku: 'OIL-OLV-075',
    name: 'Olive Oil (Zaitoon Oil)',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Golden-green Olive / Zaitoon Oil with olives/leaves or Olive Oil label only. Never mix with Black Seed Oil (Kalonji Oil).',
  },
  {
    sku: 'OIL-KLJ-076',
    name: 'Black Seed Oil (Kalonji Oil)',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'CRITICAL OIL CHECK: Black Seed / Nigella / Kalonji Oil with matte-black angular kalonji seeds or Black Seed Oil label only. Never mix with Olive Oil.',
  },

  // RAYA SKINCARE COLLECTION (6 Products under Oils & Personal Care)
  {
    sku: 'OIL-SFC-077',
    name: 'Raya Saffron Face Cream',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'Exclusive to Raya Kashmiri Saffron Anti Wrinkle Brightening Face Cream (50 g). Never mix with Face Scrub, Face Wash, or Saffron Oil.',
  },
  {
    sku: 'OIL-SFS-078',
    name: 'Raya Saffron Face Scrub',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'Exclusive to Raya Apricot, Walnut & Kashmiri Saffron Face Scrub (50 g). Never mix with Face Cream or Face Wash.',
  },
  {
    sku: 'OIL-SFW-079',
    name: 'Raya Saffron Face Wash',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'Exclusive to Raya Kashmiri Saffron Face Wash (200 ml). Reject third-party watermarked graphics.',
  },
  {
    sku: 'OIL-SLB-081',
    name: 'Raya Saffron Lip Butter',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'Exclusive to Raya Kashmiri Saffron Lip Butter (10 g). Never mix with Raya Beetroot Lip Butter.',
  },
  {
    sku: 'OIL-BLB-082',
    name: 'Raya Beetroot Lip Butter',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'Exclusive to Raya Beetroot Lip Butter (10 g). Never mix with Raya Saffron Lip Butter.',
  },
  {
    sku: 'OIL-SSP-083',
    name: 'Raya Saffron Soap',
    categoryId: 'cat-oils-personal-care',
    categoryLabel: 'Oils & Personal Care',
    separationRule: 'Exclusive to Raya Kashmiri Saffron Hand Crafted Soap. Never mix with Face Cream or Face Wash.',
  },
];

export const VERIFIED_CATEGORY_COVERS: Record<string, { imageUrl: string; iconUrl: string }> = {
  'cat-dry-fruits-nuts': {
    imageUrl: ASSET('IMG-20261120-WA0033_1e676694.jpg'),
    iconUrl: ASSET('IMG-20261120-WA0033_1e676694.jpg'),
  },
  'cat-saffron-kashmiri-specialities': {
    imageUrl: ASSET('1796116411460_8fe4bea2.jpg'),
    iconUrl: ASSET('1796116411460_8fe4bea2.jpg'),
  },
  'cat-seeds-dates': {
    imageUrl: ASSET('IMG_03de3901-6097-4270-8be6-13309873d6fb_b3e163cc.jpg'),
    iconUrl: ASSET('IMG_03de3901-6097-4270-8be6-13309873d6fb_b3e163cc.jpg'),
  },
  'cat-dried-fruits-berries': {
    imageUrl: ASSET('1796112537275_de1e3f29.jpg'),
    iconUrl: ASSET('1796112537275_de1e3f29.jpg'),
  },
  'cat-honey': {
    imageUrl: ASSET('1796181511078_c20885b3.png'),
    iconUrl: ASSET('1796181511078_c20885b3.png'),
  },
  'cat-spices-pantry': {
    imageUrl: ASSET('1796097245557_a7877882.jpg'),
    iconUrl: ASSET('1796097245557_a7877882.jpg'),
  },
  'cat-herbs-botanicals': {
    imageUrl: ASSET('1796097104569_f0a60f45.jpg'),
    iconUrl: ASSET('1796097104569_f0a60f45.jpg'),
  },
  'cat-oils-personal-care': {
    imageUrl: ASSET('1796152613203_40ca89f2.png'),
    iconUrl: ASSET('1796152613203_40ca89f2.png'),
  },
};
