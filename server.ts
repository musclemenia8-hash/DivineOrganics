import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const ADMIN_EMAILS = ['divineorganics062@gmail.com', 'musclemenia8@gmail.com'];

interface FirebaseAppletConfig {
  projectId: string;
  apiKey?: string;
  firestoreDatabaseId?: string;
}

let firebaseConfig: FirebaseAppletConfig = { projectId: '' };
try {
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    firebaseConfig = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as FirebaseAppletConfig;
  }
} catch {
  // Fallback safely if config file is unavailable
}

// Server-side Gemini client (API key stays strictly in server process.env)
function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// HMAC signing secret for server-issued Spin & Win coupons & payment verification refs
const COUPON_SECRET =
  process.env.COUPON_SIGNING_SECRET && process.env.COUPON_SIGNING_SECRET.length >= 16
    ? process.env.COUPON_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

const COD_DELIVERY_CHARGE_INR = 100;
const GUEST_SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days independent guest session

interface SpinRewardConfig {
  id: string;
  label: string;
  discountPercent: number;
  probability: number;
  minOrderAmount: number;
}

interface SpinConfig {
  enabled: boolean;
  validityDays: number;
  rewards: SpinRewardConfig[];
}

const DEFAULT_SPIN_CONFIG: SpinConfig = {
  enabled: true,
  validityDays: 7,
  rewards: [
    { id: 'r1', label: '2% OFF', discountPercent: 2, probability: 30, minOrderAmount: 499 },
    { id: 'r2', label: '5% OFF', discountPercent: 5, probability: 16, minOrderAmount: 999 },
    { id: 'r3', label: '3% OFF', discountPercent: 3, probability: 25, minOrderAmount: 599 },
    { id: 'r4', label: '8% OFF', discountPercent: 8, probability: 7, minOrderAmount: 1499 },
    { id: 'r5', label: '4% OFF', discountPercent: 4, probability: 18, minOrderAmount: 799 },
    { id: 'r6', label: '10% OFF', discountPercent: 10, probability: 4, minOrderAmount: 1999 },
  ],
};

interface IssuedCouponRecord {
  couponId: string;
  code: string;
  sessionId: string;
  discountPercent: number;
  minOrderAmount: number;
  createdAt: number;
  expiresAt: number;
  singleUse: boolean;
  redeemed: boolean;
  redeemedAt?: number;
  redeemedOrderNumber?: string;
  redeemedPaymentMethod?: 'prepaid' | 'cod';
  label: string;
  signature: string;
}

interface GuestSpinSessionRecord {
  sessionId: string;
  tokenHash: string;
  createdAt: number;
  expiresAt: number;
  hasSpun: boolean;
  spunAt?: number;
  segmentIndex?: number;
  won?: boolean;
  reward?: {
    id: string;
    label: string;
    discountPercent: number;
    minOrderAmount: number;
  };
  couponCode?: string;
  message?: string;
}

interface VerifiedOrderRecord {
  orderNumber: string;
  sessionId?: string;
  paymentMethod: 'prepaid' | 'cod';
  subtotal: number;
  discountAmount: number;
  couponCode?: string;
  deliveryFee: number;
  total: number;
  verificationRef: string;
  paymentVerified: boolean;
  paymentTransactionRef?: string;
  createdAt: number;
}

const DATA_DIR = path.resolve(__dirname, '.data');
const SPIN_STORE_FILE = path.resolve(DATA_DIR, 'spin-coupons-store.json');

const issuedCoupons = new Map<string, IssuedCouponRecord>();
const guestSessions = new Map<string, GuestSpinSessionRecord>();
const verifiedOrders = new Map<string, VerifiedOrderRecord>();
const inFlightSpins = new Set<string>();

function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function timingSafeHexEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
  } catch {
    return false;
  }
}

function signCouponPayload(
  couponId: string,
  code: string,
  sessionId: string,
  discountPercent: number,
  expiresAt: number
): string {
  return crypto
    .createHmac('sha256', COUPON_SECRET)
    .update(`${couponId}|${code}|${sessionId}|${discountPercent}|${expiresAt}`)
    .digest('hex')
    .slice(0, 24);
}

function signPaymentVerification(
  orderNumber: string,
  paymentMethod: string,
  subtotal: number,
  discountAmount: number,
  deliveryFee: number,
  total: number
): string {
  return crypto
    .createHmac('sha256', COUPON_SECRET)
    .update(`${orderNumber}|${paymentMethod}|${subtotal}|${discountAmount}|${deliveryFee}|${total}`)
    .digest('hex')
    .slice(0, 24);
}

function loadPersistedSpinStore(): void {
  try {
    if (!fs.existsSync(SPIN_STORE_FILE)) return;
    const raw = fs.readFileSync(SPIN_STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as {
      coupons?: IssuedCouponRecord[];
      sessions?: GuestSpinSessionRecord[];
      orders?: VerifiedOrderRecord[];
    };
    const now = Date.now();
    if (Array.isArray(parsed.sessions)) {
      for (const s of parsed.sessions) {
        if (s?.sessionId && s?.tokenHash && now - s.createdAt < 30 * 24 * 60 * 60 * 1000) {
          guestSessions.set(s.sessionId, s);
        }
      }
    }
    if (Array.isArray(parsed.coupons)) {
      for (const c of parsed.coupons) {
        if (c?.code && c?.couponId && now - c.createdAt < 60 * 24 * 60 * 60 * 1000) {
          c.signature = signCouponPayload(
            c.couponId,
            c.code,
            c.sessionId || '',
            c.discountPercent,
            c.expiresAt
          );
          issuedCoupons.set(c.code, c);
        }
      }
    }
    if (Array.isArray(parsed.orders)) {
      for (const o of parsed.orders) {
        if (o?.orderNumber && now - o.createdAt < 30 * 24 * 60 * 60 * 1000) {
          verifiedOrders.set(o.orderNumber, o);
        }
      }
    }
  } catch {
    // Start cleanly if persistence file does not exist or is unreadable
  }
}

let persistTimer: NodeJS.Timeout | null = null;
function schedulePersistSpinStore(): void {
  if (persistTimer) return;
  persistTimer = setTimeout(() => {
    persistTimer = null;
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const payload = JSON.stringify({
        sessions: Array.from(guestSessions.values()).slice(-5000),
        coupons: Array.from(issuedCoupons.values()).slice(-5000),
        orders: Array.from(verifiedOrders.values()).slice(-2000),
      });
      const tmpPath = `${SPIN_STORE_FILE}.tmp`;
      if (tmpPath.startsWith(DATA_DIR + path.sep)) {
        fs.writeFileSync(tmpPath, payload, 'utf-8');
        fs.renameSync(tmpPath, SPIN_STORE_FILE);
      }
    } catch {
      // Non-fatal persistence error; in-memory state stays authoritative
    }
  }, 150);
}

loadPersistedSpinStore();

function createFreshGuestSession(): {
  record: GuestSpinSessionRecord;
  sessionToken: string;
} {
  const now = Date.now();
  const sessionId = `gs_${crypto.randomBytes(12).toString('hex')}`;
  const sessionToken = crypto.randomBytes(32).toString('hex');
  const record: GuestSpinSessionRecord = {
    sessionId,
    tokenHash: hashSessionToken(sessionToken),
    createdAt: now,
    expiresAt: now + GUEST_SESSION_TTL_MS,
    hasSpun: false,
  };
  guestSessions.set(sessionId, record);
  schedulePersistSpinStore();
  return { record, sessionToken };
}

function extractGuestCredentials(req: express.Request): {
  sessionId: string;
  sessionToken: string;
} {
  const headerId = typeof req.headers['x-guest-session-id'] === 'string' ? req.headers['x-guest-session-id'] : '';
  const headerToken =
    typeof req.headers['x-guest-session-token'] === 'string' ? req.headers['x-guest-session-token'] : '';
  const bodyId = typeof req.body?.sessionId === 'string' ? req.body.sessionId : '';
  const bodyToken = typeof req.body?.sessionToken === 'string' ? req.body.sessionToken : '';
  return {
    sessionId: (headerId || bodyId).trim().slice(0, 80),
    sessionToken: (headerToken || bodyToken).trim().slice(0, 128),
  };
}

function verifyGuestSession(
  sessionId: string,
  sessionToken: string
):
  | { status: 'valid'; session: GuestSpinSessionRecord }
  | { status: 'expired'; session: GuestSpinSessionRecord }
  | { status: 'invalid' } {
  if (!sessionId || !sessionToken || !/^gs_[a-f0-9]{16,40}$/.test(sessionId)) {
    return { status: 'invalid' };
  }
  const session = guestSessions.get(sessionId);
  if (!session) return { status: 'invalid' };
  const candidateHash = hashSessionToken(sessionToken);
  if (!timingSafeHexEqual(candidateHash, session.tokenHash)) {
    return { status: 'invalid' };
  }
  if (Date.now() > session.expiresAt) {
    return { status: 'expired', session };
  }
  return { status: 'valid', session };
}

function formatCouponSummary(record: IssuedCouponRecord) {
  return {
    couponId: record.couponId,
    code: record.code,
    label: record.label,
    discountPercent: record.discountPercent,
    minOrderAmount: record.minOrderAmount,
    expiresAt: new Date(record.expiresAt).toISOString(),
    redeemed: record.redeemed,
    expired: Date.now() > record.expiresAt,
    singleUse: record.singleUse,
  };
}

function validateCouponServerSide(params: {
  rawCode: string;
  subtotal: number;
  sessionId?: string;
  sessionToken?: string;
}):
  | {
      valid: true;
      record: IssuedCouponRecord;
      discountAmount: number;
    }
  | {
      valid: false;
      statusCode: number;
      error: string;
      errorCode: string;
    } {
  const code = params.rawCode.trim().toUpperCase();
  const subtotal = Math.max(0, Number(params.subtotal) || 0);

  if (!code || !/^[A-Z0-9-]{4,40}$/.test(code)) {
    return {
      valid: false,
      statusCode: 400,
      error: 'Please enter a valid coupon code.',
      errorCode: 'INVALID_FORMAT',
    };
  }

  const record = issuedCoupons.get(code);
  if (!record) {
    return {
      valid: false,
      statusCode: 404,
      error: 'Invalid coupon code. Please verify the code and try again.',
      errorCode: 'NOT_FOUND',
    };
  }

  const expectedSig = signCouponPayload(
    record.couponId,
    record.code,
    record.sessionId,
    record.discountPercent,
    record.expiresAt
  );
  if (record.signature !== expectedSig) {
    return {
      valid: false,
      statusCode: 400,
      error: 'Coupon verification failed. Please spin again in a fresh session.',
      errorCode: 'INTEGRITY_FAILED',
    };
  }

  if (record.redeemed) {
    return {
      valid: false,
      statusCode: 400,
      error: 'This coupon code has already been redeemed and cannot be reused.',
      errorCode: 'ALREADY_USED',
    };
  }

  if (Date.now() > record.expiresAt) {
    return {
      valid: false,
      statusCode: 400,
      error: 'This coupon code has expired.',
      errorCode: 'EXPIRED',
    };
  }

  if (record.sessionId) {
    const auth = verifyGuestSession(params.sessionId || '', params.sessionToken || '');
    if (auth.status === 'expired') {
      return {
        valid: false,
        statusCode: 401,
        error: 'Your guest session has expired. Please spin again for a fresh coupon.',
        errorCode: 'SESSION_EXPIRED',
      };
    }
    if (auth.status !== 'valid' || auth.session.sessionId !== record.sessionId) {
      return {
        valid: false,
        statusCode: 403,
        error: 'This coupon is tied to another guest session. Spin the wheel to unlock your own code.',
        errorCode: 'SESSION_MISMATCH',
      };
    }
  }

  if (subtotal > 0 && record.minOrderAmount > 0 && subtotal < record.minOrderAmount) {
    const remaining = Math.ceil(record.minOrderAmount - subtotal);
    return {
      valid: false,
      statusCode: 400,
      error: `Minimum product subtotal of ₹${record.minOrderAmount} required (add ₹${remaining} more in products).`,
      errorCode: 'MIN_ORDER_NOT_MET',
    };
  }

  // Discount applies STRICTLY to the actual product subtotal only (never delivery fee)
  const discountAmount =
    subtotal > 0 ? Math.min(subtotal, Math.round((subtotal * record.discountPercent) / 100)) : 0;

  return {
    valid: true,
    record,
    discountAmount,
  };
}

// Parse Firestore REST value helper
function parseFirestoreValue(val: unknown): unknown {
  if (!val || typeof val !== 'object') return null;
  const obj = val as Record<string, unknown>;
  if ('nullValue' in obj) return null;
  if ('stringValue' in obj) return obj.stringValue;
  if ('booleanValue' in obj) return obj.booleanValue;
  if ('integerValue' in obj) return Number(obj.integerValue);
  if ('doubleValue' in obj) return Number(obj.doubleValue);
  if ('arrayValue' in obj) {
    const arr = obj.arrayValue as { values?: unknown[] };
    return (arr.values || []).map(parseFirestoreValue);
  }
  if ('mapValue' in obj) {
    const mp = obj.mapValue as { fields?: Record<string, unknown> };
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(mp.fields || {})) {
      out[k] = parseFirestoreValue(v);
    }
    return out;
  }
  return null;
}

function parseFirestoreDocFields(fields?: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  if (!fields) return out;
  for (const [k, v] of Object.entries(fields)) {
    out[k] = parseFirestoreValue(v);
  }
  return out;
}

// Verify Firebase ID token on privileged admin routes using Identity Toolkit lookup
async function verifyFirebaseAdminToken(
  authHeader: string | undefined
): Promise<{ valid: boolean; email?: string; uid?: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { valid: false };
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken || idToken.length > 5000 || !firebaseConfig.apiKey) {
    return { valid: false };
  }
  try {
    const lookupRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(4000),
      }
    );
    if (!lookupRes.ok) return { valid: false };
    const data = (await lookupRes.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user?.email || !user.emailVerified || !user.localId) {
      return { valid: false };
    }
    const emailLower = user.email.toLowerCase();
    if (ADMIN_EMAILS.includes(emailLower)) {
      return { valid: true, email: emailLower, uid: user.localId };
    }
    // Check /admins/{uid} document with the caller's own ID token
    if (firebaseConfig.projectId) {
      const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
      const adminDocUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(dbId)}/documents/admins/${encodeURIComponent(user.localId)}`;
      const adminRes = await fetch(adminDocUrl, {
        headers: { Authorization: `Bearer ${idToken}` },
        signal: AbortSignal.timeout(3500),
      });
      if (adminRes.ok) {
        return { valid: true, email: emailLower, uid: user.localId };
      }
    }
    return { valid: false };
  } catch {
    return { valid: false };
  }
}

async function fetchLiveSpinConfig(): Promise<SpinConfig> {
  if (!firebaseConfig.projectId) return DEFAULT_SPIN_CONFIG;
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(dbId)}/documents/settings/spinWin`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (!res.ok) return DEFAULT_SPIN_CONFIG;
    const json = (await res.json()) as { fields?: Record<string, unknown> };
    if (!json.fields?.data) return DEFAULT_SPIN_CONFIG;
    const data = parseFirestoreValue(json.fields.data) as Partial<SpinConfig> | null;
    if (!data || !Array.isArray(data.rewards) || data.rewards.length < 2) {
      return DEFAULT_SPIN_CONFIG;
    }
    const sanitizedRewards: SpinRewardConfig[] = data.rewards
      .slice(0, 8)
      .map((r, idx) => ({
        id: typeof r.id === 'string' && r.id ? r.id : `r${idx + 1}`,
        label: typeof r.label === 'string' && r.label ? r.label.slice(0, 40) : 'No Prize',
        discountPercent: Math.max(0, Math.min(20, Number(r.discountPercent) || 0)),
        probability: Math.max(0, Math.min(100, Number(r.probability) || 0)),
        minOrderAmount: Math.max(0, Number(r.minOrderAmount) || 0),
      }));
    const totalProb = sanitizedRewards.reduce((acc, r) => acc + r.probability, 0);
    if (totalProb <= 0) return DEFAULT_SPIN_CONFIG;

    const isLegacyDefault =
      sanitizedRewards.length === 4 &&
      sanitizedRewards[0]?.id === 'r1' &&
      sanitizedRewards[1]?.discountPercent === 0 &&
      sanitizedRewards[3]?.discountPercent === 0;
    if (isLegacyDefault) {
      return {
        enabled: data.enabled !== false,
        validityDays: Math.max(1, Math.min(60, Number(data.validityDays) || 7)),
        rewards: DEFAULT_SPIN_CONFIG.rewards,
      };
    }

    return {
      enabled: data.enabled !== false,
      validityDays: Math.max(1, Math.min(60, Number(data.validityDays) || 7)),
      rewards: sanitizedRewards,
    };
  } catch {
    return DEFAULT_SPIN_CONFIG;
  }
}

async function fetchLiveProductFromFirestore(productId: string): Promise<Record<string, unknown> | null> {
  if (!firebaseConfig.projectId || !/^[a-zA-Z0-9_-]{1,128}$/.test(productId)) {
    return null;
  }
  const dbId = firebaseConfig.firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(dbId)}/documents/products/${encodeURIComponent(productId)}`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
    if (!res.ok) return null;
    const json = (await res.json()) as { fields?: Record<string, unknown> };
    return json.fields ? parseFirestoreDocFields(json.fields) : null;
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  // Basic security headers (iframe-compatible)
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', brand: 'DIVINE ORGANICS' });
  });

  async function verifyCheckoutItemsServerSide(rawItems: unknown[]) {
    const validatedItems: Array<{
      productId: string;
      sku: string;
      variantId: string;
      weight: string;
      quantity: number;
      clientPrice: number | null;
      verifiedPrice: number | null;
      priceChanged: boolean;
      available: boolean;
      source: 'firestore_live' | 'catalogue_fallback';
    }> = [];

    let anyPriceChanged = false;
    let subtotal = 0;
    let hasPendingPricing = false;

    for (const raw of rawItems) {
      const item = raw as Record<string, unknown> | null;
      const productId = typeof item?.productId === 'string' ? item.productId.trim() : '';
      const sku = typeof item?.sku === 'string' ? item.sku.trim().slice(0, 40) : '';
      const variantId = typeof item?.variantId === 'string' ? item.variantId.trim().slice(0, 80) : '';
      const weight = typeof item?.weight === 'string' ? item.weight.trim().slice(0, 80) : '';
      const quantity = Math.max(1, Math.min(99, Math.round(Number(item?.quantity) || 1)));
      const clientPrice =
        item?.unitPrice === null || item?.unitPrice === undefined ? null : Number(item.unitPrice);

      if (!/^[a-zA-Z0-9_-]{1,128}$/.test(productId)) {
        return { error: 'Invalid product identifier in checkout payload.' as const };
      }

      const liveProduct = await fetchLiveProductFromFirestore(productId);
      let verifiedPrice: number | null = clientPrice;
      let available = true;
      let source: 'firestore_live' | 'catalogue_fallback' = 'catalogue_fallback';

      if (liveProduct) {
        source = 'firestore_live';
        if (liveProduct.status === 'draft' || liveProduct.availability === 'out_of_stock') {
          available = false;
        }
        const variants = Array.isArray(liveProduct.variants)
          ? (liveProduct.variants as Array<Record<string, unknown>>)
          : [];
        const matched =
          variants.find((v) => v.id === variantId) ||
          variants.find(
            (v) =>
              typeof v.weight === 'string' &&
              v.weight.trim().toLowerCase() === weight.toLowerCase()
          ) ||
          variants[0];

        if (matched) {
          if (matched.available === false) available = false;
          const sale = typeof matched.salePrice === 'number' && matched.salePrice > 0 ? matched.salePrice : null;
          const base = typeof matched.price === 'number' && matched.price >= 0 ? matched.price : null;
          verifiedPrice = sale ?? base;
        }
      }

      const priceChanged = source === 'firestore_live' && verifiedPrice !== clientPrice;
      if (priceChanged) anyPriceChanged = true;

      if (verifiedPrice === null) {
        hasPendingPricing = true;
      } else {
        subtotal += verifiedPrice * quantity;
      }

      validatedItems.push({
        productId,
        sku,
        variantId,
        weight,
        quantity,
        clientPrice,
        verifiedPrice,
        priceChanged,
        available,
        source,
      });
    }

    return {
      validatedItems,
      anyPriceChanged,
      subtotal,
      hasPendingPricing,
    };
  }

  // Server-Side Checkout Price, Coupon & Delivery Fee Validation
  app.post('/api/checkout/validate-prices', async (req, res) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
    const paymentMethod: 'prepaid' | 'cod' = req.body?.paymentMethod === 'cod' ? 'cod' : 'prepaid';
    const deliveryFee = paymentMethod === 'cod' ? COD_DELIVERY_CHARGE_INR : 0;
    const rawCouponCode = typeof req.body?.couponCode === 'string' ? req.body.couponCode.trim() : '';
    const { sessionId, sessionToken } = extractGuestCredentials(req);

    if (rawItems.length === 0) {
      res.status(400).json({ valid: false, error: 'No items provided for checkout validation.' });
      return;
    }

    const itemResult = await verifyCheckoutItemsServerSide(rawItems);
    if ('error' in itemResult) {
      res.status(400).json({ valid: false, error: itemResult.error });
      return;
    }

    const { validatedItems, anyPriceChanged, subtotal, hasPendingPricing } = itemResult;

    let discountAmount = 0;
    let couponValid = false;
    let couponDiscountPercent = 0;
    let appliedCouponCode: string | undefined;
    let couponError: string | undefined;

    if (rawCouponCode) {
      const couponCheck = validateCouponServerSide({
        rawCode: rawCouponCode,
        subtotal,
        sessionId,
        sessionToken,
      });
      if (couponCheck.valid) {
        couponValid = true;
        discountAmount = couponCheck.discountAmount;
        couponDiscountPercent = couponCheck.record.discountPercent;
        appliedCouponCode = couponCheck.record.code;
      } else {
        couponError = couponCheck.error;
      }
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const finalPayable = discountedSubtotal + deliveryFee;

    res.json({
      valid: validatedItems.every((i) => i.available),
      priceChanged: anyPriceChanged,
      subtotal,
      discountAmount,
      discountedSubtotal,
      couponValid,
      couponCode: appliedCouponCode,
      couponDiscountPercent,
      couponError,
      paymentMethod,
      deliveryFee,
      codFee: deliveryFee,
      total: finalPayable,
      hasPendingPricing,
      items: validatedItems,
    });
  });

  // Atomic Server-Side Checkout Confirmation & Single-Use Coupon Redemption
  app.post('/api/checkout/confirm', async (req, res) => {
    const rawItems = Array.isArray(req.body?.items) ? req.body.items.slice(0, 50) : [];
    const paymentMethod: 'prepaid' | 'cod' = req.body?.paymentMethod === 'cod' ? 'cod' : 'prepaid';
    const deliveryFee = paymentMethod === 'cod' ? COD_DELIVERY_CHARGE_INR : 0;
    const rawCouponCode = typeof req.body?.couponCode === 'string' ? req.body.couponCode.trim() : '';
    const { sessionId, sessionToken } = extractGuestCredentials(req);

    if (rawItems.length === 0) {
      res.status(400).json({ confirmed: false, error: 'Your checkout bag is empty.' });
      return;
    }

    const itemResult = await verifyCheckoutItemsServerSide(rawItems);
    if ('error' in itemResult) {
      res.status(400).json({ confirmed: false, error: itemResult.error });
      return;
    }

    const { validatedItems, anyPriceChanged, subtotal, hasPendingPricing } = itemResult;

    if (!validatedItems.every((i) => i.available)) {
      res.status(400).json({
        confirmed: false,
        error: 'One or more items in your bag are currently unavailable.',
        items: validatedItems,
      });
      return;
    }

    if (anyPriceChanged) {
      res.status(409).json({
        confirmed: false,
        priceChanged: true,
        error: 'Live store pricing was updated for one or more items. Please review the refreshed summary.',
        items: validatedItems,
      });
      return;
    }

    let discountAmount = 0;
    let appliedCouponRecord: IssuedCouponRecord | null = null;

    if (rawCouponCode) {
      const couponCheck = validateCouponServerSide({
        rawCode: rawCouponCode,
        subtotal,
        sessionId,
        sessionToken,
      });
      if (!couponCheck.valid) {
        res.status(couponCheck.statusCode).json({
          confirmed: false,
          couponError: couponCheck.error,
          error: couponCheck.error,
        });
        return;
      }
      appliedCouponRecord = couponCheck.record;
      discountAmount = couponCheck.discountAmount;
    }

    const discountedSubtotal = Math.max(0, subtotal - discountAmount);
    const finalPayable = discountedSubtotal + deliveryFee;
    const orderNumber = `DO-${Date.now().toString().slice(-6)}-${crypto.randomInt(100, 999)}`;

    if (appliedCouponRecord) {
      if (appliedCouponRecord.redeemed) {
        res.status(400).json({
          confirmed: false,
          couponError: 'This coupon code has already been redeemed.',
          error: 'This coupon code has already been redeemed.',
        });
        return;
      }
      appliedCouponRecord.redeemed = true;
      appliedCouponRecord.redeemedAt = Date.now();
      appliedCouponRecord.redeemedOrderNumber = orderNumber;
      appliedCouponRecord.redeemedPaymentMethod = paymentMethod;
      issuedCoupons.set(appliedCouponRecord.code, appliedCouponRecord);
    }

    const verificationRef = signPaymentVerification(
      orderNumber,
      paymentMethod,
      subtotal,
      discountAmount,
      deliveryFee,
      finalPayable
    );

    verifiedOrders.set(orderNumber, {
      orderNumber,
      sessionId: sessionId || undefined,
      paymentMethod,
      subtotal,
      discountAmount,
      couponCode: appliedCouponRecord?.code,
      deliveryFee,
      total: finalPayable,
      verificationRef,
      paymentVerified: paymentMethod === 'cod',
      createdAt: Date.now(),
    });
    schedulePersistSpinStore();

    res.json({
      confirmed: true,
      orderNumber,
      paymentMethod,
      paymentVerificationRef: verificationRef,
      subtotal,
      discountAmount,
      discountedSubtotal,
      couponCode: appliedCouponRecord?.code,
      couponDiscountPercent: appliedCouponRecord?.discountPercent || 0,
      deliveryFee,
      codFee: deliveryFee,
      total: finalPayable,
      hasPendingPricing,
      items: validatedItems,
    });
  });

  // Server-side Online Payment / Pay Now verification
  app.post('/api/payments/verify', (req, res) => {
    const orderNumber = typeof req.body?.orderNumber === 'string' ? req.body.orderNumber.trim().slice(0, 40) : '';
    const verificationRef =
      typeof req.body?.paymentVerificationRef === 'string' ? req.body.paymentVerificationRef.trim().slice(0, 64) : '';
    const transactionRef =
      typeof req.body?.transactionRef === 'string' ? req.body.transactionRef.trim().slice(0, 80) : '';
    const claimedAmount = Number(req.body?.amount);

    const order = verifiedOrders.get(orderNumber);
    if (!order) {
      res.status(404).json({ verified: false, error: 'Order payment record not found.' });
      return;
    }

    const expectedRef = signPaymentVerification(
      order.orderNumber,
      order.paymentMethod,
      order.subtotal,
      order.discountAmount,
      order.deliveryFee,
      order.total
    );

    if (!verificationRef || verificationRef !== expectedRef) {
      res.status(403).json({ verified: false, error: 'Payment verification signature mismatch.' });
      return;
    }

    if (Number.isFinite(claimedAmount) && Math.round(claimedAmount) !== Math.round(order.total)) {
      res.status(400).json({
        verified: false,
        error: 'Submitted payment amount does not match the server-verified discounted total.',
        expectedAmount: order.total,
      });
      return;
    }

    order.paymentVerified = true;
    order.paymentTransactionRef = transactionRef || `UPI-${order.orderNumber}`;
    verifiedOrders.set(orderNumber, order);
    schedulePersistSpinStore();

    res.json({
      verified: true,
      orderNumber: order.orderNumber,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      discountAmount: order.discountAmount,
      deliveryFee: order.deliveryFee,
      totalPaid: order.total,
      couponCode: order.couponCode,
      transactionRef: order.paymentTransactionRef,
    });
  });

  // ===========================================================================
  // Admin AI-Assisted Price Source Analyzer (Section 6)
  // Extracts product names, matched SKUs, variant weights, INR prices, and
  // potential conflicts from uploaded images, PDFs, CSVs, or text lists using
  // server-side @google/genai (gemini-4-hydrogen). NEVER auto-publishes.
  // ===========================================================================
  app.post(
    '/api/admin/analyze-price-source',
    express.json({ limit: '8mb' }),
    async (req, res) => {
      const authCheck = await verifyFirebaseAdminToken(req.headers.authorization);
      if (!authCheck.valid) {
        res.status(401).json({ error: 'Verified admin authentication is required.' });
        return;
      }

      const sourceName =
        typeof req.body?.sourceName === 'string' && req.body.sourceName.trim()
          ? req.body.sourceName.trim().slice(0, 180)
          : 'Uploaded Price Source';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'text/plain';
      const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';
      const rawText = typeof req.body?.rawText === 'string' ? req.body.rawText.slice(0, 40000) : '';
      const catalogueSummary = Array.isArray(req.body?.catalogue)
        ? (req.body.catalogue as Array<{ sku?: string; name?: string; productId?: string }>)
            .slice(0, 120)
            .map((p) => `${p.sku || ''} | ${p.name || ''} | ${p.productId || ''}`)
            .join('\n')
        : '';

      const ALLOWED_MIMES = new Set([
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf',
        'text/csv',
        'text/plain',
      ]);

      if (!ALLOWED_MIMES.has(mimeType)) {
        res.status(400).json({ error: 'Unsupported file type. Upload JPG, PNG, WebP, PDF, CSV, or text.' });
        return;
      }

      if (!base64Data && !rawText) {
        res.status(400).json({ error: 'Provide either a price source file or pasted price text.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI analysis service is not configured on the server. Add entries manually in the verification queue.',
        });
        return;
      }

      const systemPrompt = `You are a strict price-sheet extraction auditor for DIVINE ORGANICS (an Indian natural products brand selling in INR ₹).
Extract every product, variant/pack weight, MRP (if shown), and selling price from the provided source.
RULES:
1. NEVER invent, guess, or fabricate any price, weight, or product that is not explicitly shown in the source.
2. Match each extracted item to the closest official DIVINE ORGANICS SKU from the catalogue reference below when clear; otherwise set matchedSku to "UNMATCHED".
3. Flag conflicts or uncertainties in conflictReason (e.g., if a larger weight is priced lower than a smaller weight, if text is cut off like "(sug...", if two prices exist for the same weight, or if a number is blurry/unclear).
4. Set status to:
   - "Conflict Detected" when there is a numerical contradiction or duplicate conflicting price
   - "Manual Verification Required" when text is truncated, unclear, suggested, or product SKU is unmatched
   - "Price Extracted" when clean, unambiguous, and ready for admin cross-verification.

OFFICIAL CATALOGUE REFERENCE (SKU | Name | ProductId):
${catalogueSummary}`;

      try {
        const parts: Array<Record<string, unknown>> = [{ text: systemPrompt }];

        if (base64Data && (mimeType.startsWith('image/') || mimeType === 'application/pdf')) {
          const cleanBase64 = base64Data.includes(',') ? base64Data.split(',')[1] : base64Data;
          parts.push({
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          });
          parts.push({
            text: `Analyze this uploaded Divine Organics price source ("${sourceName}") and return all extracted rows as structured JSON.`,
          });
        } else {
          parts.push({
            text: `Analyze this uploaded price text/CSV ("${sourceName}"):\n\n${rawText}`,
          });
        }

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [{ role: 'user', parts }],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                items: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      productName: { type: Type.STRING },
                      matchedSku: { type: Type.STRING },
                      variantLabel: { type: Type.STRING },
                      weight: { type: Type.STRING },
                      proposedPrice: { type: Type.NUMBER, nullable: true },
                      proposedMrp: { type: Type.NUMBER, nullable: true },
                      extractedRawText: { type: Type.STRING },
                      conflictReason: { type: Type.STRING },
                      status: { type: Type.STRING },
                      confidence: { type: Type.NUMBER },
                    },
                    required: ['productName', 'matchedSku', 'weight', 'status'],
                  },
                },
              },
              required: ['items'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{"items":[]}') as {
          items?: Array<Record<string, unknown>>;
        };
        const items = Array.isArray(parsed.items) ? parsed.items.slice(0, 120) : [];
        res.json({
          sourceName,
          analyzedBy: authCheck.email,
          items,
        });
      } catch (err) {
        console.error('Price source AI analysis error:', err);
        res.status(500).json({ error: 'Unable to analyze price source right now. Please try again or enter manually.' });
      }
    }
  );

  // ===========================================================================
  // Admin AI Product Image Identification (Simultaneous Multi-Category Batch)
  // Analyzes uploaded product photos across Dry Fruits & Nuts, Seeds, and Dates
  // using server-side @google/genai (gemini-4-hydrogen). Flags third-party
  // packaging, spelling/variety differences, and ambiguous matches for review.
  // ===========================================================================
  app.post(
    '/api/admin/identify-product-images',
    express.json({ limit: '20mb' }),
    async (req, res) => {
      const authCheck = await verifyFirebaseAdminToken(req.headers.authorization);
      if (!authCheck.valid) {
        res.status(401).json({ error: 'Verified admin authentication is required.' });
        return;
      }

      const rawImages = Array.isArray(req.body?.images) ? req.body.images.slice(0, 8) : [];
      if (rawImages.length === 0) {
        res.status(400).json({ error: 'Upload at least one product image to identify.' });
        return;
      }

      const catalogueSummary = Array.isArray(req.body?.catalogue)
        ? (
            req.body.catalogue as Array<{
              sku?: string;
              name?: string;
              categoryName?: string;
              productId?: string;
            }>
          )
            .slice(0, 120)
            .map((p) => `${p.sku || ''} | ${p.name || ''} | ${p.categoryName || ''}`)
            .join('\n')
        : '';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'AI identification service is not configured on the server. Assign products manually in the review board.',
        });
        return;
      }

      const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
      const assetsRoot = path.resolve(__dirname, 'public', 'assets', 'aistudio');

      const preparedImages: Array<{
        clientId: string;
        fileName: string;
        mimeType: string;
        base64: string;
      }> = [];

      for (let i = 0; i < rawImages.length; i++) {
        const entry = rawImages[i] as {
          clientId?: string;
          fileName?: string;
          mimeType?: string;
          base64Data?: string;
          localAssetPath?: string;
        };
        const clientId =
          typeof entry?.clientId === 'string' && entry.clientId.trim()
            ? entry.clientId.trim().slice(0, 100)
            : `img-${i + 1}`;
        const fileName =
          typeof entry?.fileName === 'string' && entry.fileName.trim()
            ? entry.fileName.trim().slice(0, 180)
            : `image-${i + 1}.jpg`;

        if (typeof entry?.base64Data === 'string' && entry.base64Data.trim()) {
          const mimeType =
            typeof entry?.mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(entry.mimeType.trim())
              ? entry.mimeType.trim()
              : 'image/jpeg';
          const cleanBase64 = entry.base64Data.includes(',')
            ? entry.base64Data.split(',')[1]
            : entry.base64Data;
          preparedImages.push({ clientId, fileName, mimeType, base64: cleanBase64 });
        } else if (
          typeof entry?.localAssetPath === 'string' &&
          entry.localAssetPath.startsWith('/assets/aistudio/')
        ) {
          const baseName = path.basename(entry.localAssetPath);
          if (!/^[a-zA-Z0-9._-]+$/.test(baseName)) continue;
          const resolved = path.resolve(assetsRoot, baseName);
          if (!resolved.startsWith(assetsRoot + path.sep) || !fs.existsSync(resolved)) continue;
          const ext = path.extname(baseName).toLowerCase();
          const mimeType =
            ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
          const buf = fs.readFileSync(resolved);
          preparedImages.push({
            clientId,
            fileName,
            mimeType,
            base64: buf.toString('base64'),
          });
        }
      }

      if (preparedImages.length === 0) {
        res.status(400).json({ error: 'No valid JPG, PNG, or WebP images were provided.' });
        return;
      }

      const systemPrompt = `You are a strict visual product catalogue auditor for DIVINE ORGANICS (a premium Kashmir-inspired natural foods brand).
Analyze EVERY image provided in this simultaneous multi-category batch and return one structured result per image matching its exact clientId.

CRITICAL IDENTIFICATION RULES:
1. CATEGORY GROUPS: Classify each image into one of: "Dry Fruits & Nuts", "Seeds", "Dates", "Dried Fruits & Berries", "Saffron & Kashmiri Speciality", "Honey", "Spices", "Herbs & Botanics", "Oils & Personal Care", or "Other".
2. STRICT SEEDS DISTINCTION (NEVER CONFUSE THESE):
   - Flax Seeds (SED-FLX-026): Glossy, flat, smooth reddish-brown or golden-brown teardrop seeds.
   - Black Seeds / Nigella Seeds / Kalonji (SED-BLK-027): Matte jet-black, angular/triangular small seeds.
   - Chia Seeds (SED-CHI-025): Very tiny speckled grey/black/white oval seeds.
   - Pumpkin Seeds (SED-PUM-023): Flat green pepita kernels.
   - Sunflower Seeds (SED-SUN-024): Elongated grey-white/beige teardrop kernels.
   - Melon Seeds (SED-MEL-028): Flat creamy-white oval kernels.
3. STRICT DATES DISTINCTION (TREAT EVERY VARIETY AS A SEPARATE PRODUCT):
   - Kalmi Dates (SED-KAL-029), Medjool Dates (SED-MED-030), Ajwa Dates (SED-AJW-031), Mabroom Dates (SED-MAB-032), Sukhri Dates (SED-SUK-033).
   - If packaging text indicates a different variety or spelling, set needsReview=true and explain clearly in reviewFlagReason.
4. SPECIAL AI CROSS-VERIFICATION FOR BERRIES & DRIED FRUITS (NEVER CLASSIFY BY COLOR OR FILENAME ALONE):
   - Cranberry (BER-CRN-034): Glossy ruby-crimson elongated/flattened halved dried cranberries. Never confuse with Dried Cherries or Goji Berries.
   - Blueberry (BER-BLU-035): Small round dusty-indigo/dark-blue berries with a tiny 5-point calyx dimple. Never confuse with Blackberry or Black Raisins.
   - Blackberry (BER-BLK-036): Larger jet-black wrinkled/drupelet-textured berries. Never confuse with Blueberry, Black Raisins, or Munakka.
   - Goji Berries (BER-GOJ-037): Bright orange-red slender oblong berries. Never confuse with Cranberry or Cherries.
   - Dried Cherries (BER-CHR-042): Plump round glossy pitted red cherries (larger and rounder than cranberries).
   - Dried Peaches (BER-PCH-038), Dried Mango (BER-MNG-040), Dried Kiwi (BER-KIW-039), Dried Pineapple (BER-PIN-041).
   - Cross-verify morphology + any visible pouch/jar label text + catalogue records. If two dark berries look ambiguous, set needsReview=true and explain why.
5. STRICT OILS & PERSONAL CARE CROSS-VERIFICATION (NEVER IDENTIFY BY BOTTLE COLOR OR SHAPE ALONE):
   - Walnut Oil (OIL-WAL-069) vs Almond Oil (OIL-ALM-070) vs Apricot Kernel Oil (OIL-APR-071): Read EVERY line of bottle label text including small print! If a bottle header says "Apricot Oil" but fine print contradicts it (e.g., "Almond Oil"), set needsReview=true and report the exact contradiction.
   - Lavender Oil (OIL-LAV-072) vs Saffron Oil (OIL-SAF-073) vs Sea Buckthorn Oil (OIL-SBO-074): Strictly separate by visible botanicals (purple lavender vs crimson saffron strands vs orange sea buckthorn berries) and label text.
   - Olive Oil / Zaitoon Oil (OIL-OLV-075) vs Black Seed Oil / Kalonji Oil (OIL-KLJ-076): Strictly separate golden-green olives/oil from black Nigella/Kalonji seeds/oil.
   - RAYA SKINCARE COLLECTION: Raya Saffron Face Cream (OIL-SFC-077), Raya Saffron Face Scrub (OIL-SFS-078), Raya Saffron Face Wash (OIL-SFW-079), Raya Saffron Lip Butter (OIL-SLB-081), Raya Beetroot Lip Butter (OIL-BLB-082), Raya Saffron Soap (OIL-SSP-083) are official catalogue SKUs — NEVER mix them with Saffron Oil (OIL-SAF-073) or with each other.
6. STRICT HONEY CROSS-VERIFICATION (6 SEPARATE VARIETIES — NEVER MERGE OR GUESS BY JAR SHAPE):
   - Acacia Honey (HNY-ACA-043) vs Multiflora Honey (HNY-MUL-044): Pale golden translucent Acacia vs warm-amber Multiflora.
   - Saffron Honey (HNY-SAF-045) vs Black Forest Honey (HNY-BFR-046): Saffron Honey MUST show visible crimson saffron strands or explicit Saffron Honey labeling. If a dark honey dipper/jar lacks clear saffron strands, set needsReview=true so varieties are never mixed.
   - HoneyVora (HNY-VRA-047) vs HoneyVora Royal Blend (HNY-VRR-048): NEVER merge regular Dry Fruits with Honey and Royal Blend (with Saffron & Shilajit).
7. STRICT SAFFRON, SPICES & HERBS DISTINCTION (NEVER MERGE OR MIX THESE):
   - Saffron & Kashmiri Speciality: Kashmiri Saffron (SAF-KES-018), Himalayan Shilajit (SAF-SHI-019), Kashmiri Kahwa (SAF-KEH-020), Sea Buckthorn Juice (SAF-SBJ-021), Mixed Berries Juice (SAF-MBJ-022).
   - Spices: Kashmiri Red Chili (SPC-RCH-049), Shahi Jeera (SPC-ZEE-050), Kashmiri Rajma (SPC-RAJ-051), Masala Tiki (SPC-MTK-052), Green Cardamom (SPC-GCR-053), Black Cardamom (SPC-BCR-054), Cinnamon (SPC-CIN-055), Asafoetida / Hing (SPC-HNG-056), Musli Raw (SPC-MSR-057), Musli Powder (SPC-MSP-058).
     * CRITICAL: NEVER merge Musli Raw (whole dried roots) and Musli Powder (finely milled powder), and NEVER map either to Ashwagandha Powder (HRB-ASH-059).
     * NEVER mix Green Cardamom, Black Cardamom, and Cinnamon.
   - Herbs & Botanics: Ashwagandha Powder (HRB-ASH-059), Shatavari (HRB-SHA-060), Gucchi Mushroom (HRB-GUC-061), Keeda Jadi (HRB-KDJ-062), Himalayan Garlic (HRB-GAR-063), Dried Rose Petal (HRB-ROS-066), Rose Gulkand (HRB-GUL-068).
     * NEVER merge Dried Rose Petal and Rose Gulkand.
8. BRAND, WATERMARK, PROMOTIONAL OVERLAY & LABEL INTEGRITY:
   - Official permitted brands are "DIVINE ORGANICS" and (for the 6 Raya Skincare SKUs only) "Raya Ayurveda". If an image shows ANY competitor brand (e.g., "bionest HERBALS", "Keralam", "Khari Foods", "Peepal Farm"), OR a stock/retailer watermark (e.g., "Vecteezy", "shutterstock.com", "KASHMIRICA", "WWW.KASHMIRCART.IN", "Jain", "Miduty"), OR a promotional text-banner/regional infographic/garbled AI poster/multi-product combo, OR contradictory label text, set needsReview=true and state the exact issue in reviewFlagReason.
9. IMAGE SLOT ASSIGNMENT (suggestedSlot):
   - "IMG-JAR-01": Product presented in a jar, canister, bottle, tub, or rigid container box.
   - "IMG-PACK-01": Product presented in a stand-up pouch, packet, bottle packshot, or bag.
   - "IMG-RAW-01", "IMG-RAW-02", or "IMG-RAW-03": Loose/raw product photography in a bowl, scoop, tray, or close-up texture.
10. NEVER force a wrong SKU. If unsure or product is not in the catalogue, set matchedSku="UNMATCHED" and needsReview=true.

OFFICIAL DIVINE ORGANICS CATALOGUE (SKU | Name | Category):
${catalogueSummary}`;

      try {
        const parts: Array<Record<string, unknown>> = [{ text: systemPrompt }];
        for (const img of preparedImages) {
          parts.push({ text: `Image clientId="${img.clientId}", fileName="${img.fileName}":` });
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64,
            },
          });
        }
        parts.push({
          text: `Identify all ${preparedImages.length} image(s) above and return the structured JSON results array.`,
        });

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [{ role: 'user', parts }],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                results: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      clientId: { type: Type.STRING },
                      detectedProductName: { type: Type.STRING },
                      matchedSku: { type: Type.STRING },
                      categoryGroup: { type: Type.STRING },
                      suggestedSlot: { type: Type.STRING },
                      confidence: { type: Type.NUMBER },
                      needsReview: { type: Type.BOOLEAN },
                      reviewFlagReason: { type: Type.STRING },
                      visualNotes: { type: Type.STRING },
                    },
                    required: [
                      'clientId',
                      'detectedProductName',
                      'matchedSku',
                      'categoryGroup',
                      'suggestedSlot',
                      'confidence',
                      'needsReview',
                      'visualNotes',
                    ],
                  },
                },
              },
              required: ['results'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{"results":[]}') as {
          results?: Array<Record<string, unknown>>;
        };
        const results = Array.isArray(parsed.results) ? parsed.results : [];
        res.json({
          analyzedBy: authCheck.email,
          count: results.length,
          results,
        });
      } catch (err) {
        console.error('Product image AI identification error:', err);
        res.status(500).json({
          error: 'Unable to identify uploaded product images right now. Please try again or map manually.',
        });
      }
    }
  );

  // ===========================================================================
  // Admin AI-Assisted Product-by-Product Addition Verification
  // Strictly verifies uploaded images against a SINGLE selected target product
  // (e.g. Kashmiri Saffron, Musli Raw, Dried Rose Petal) to prevent cross-product
  // mixing, third-party packaging leaks, or incorrect category mapping.
  // NEVER auto-publishes; returns structured verification audit for admin review.
  // ===========================================================================
  app.post(
    '/api/admin/verify-product-addition',
    express.json({ limit: '20mb' }),
    async (req, res) => {
      const authCheck = await verifyFirebaseAdminToken(req.headers.authorization);
      if (!authCheck.valid) {
        res.status(401).json({ error: 'Verified admin authentication is required.' });
        return;
      }

      const target = req.body?.targetProduct as
        | {
            sku?: string;
            name?: string;
            categoryId?: string;
            categoryName?: string;
            separationRule?: string;
          }
        | undefined;

      if (!target?.sku || !target?.name) {
        res.status(400).json({ error: 'A specific target product (SKU and name) must be selected first.' });
        return;
      }

      const rawImages = Array.isArray(req.body?.images) ? req.body.images.slice(0, 6) : [];
      if (rawImages.length === 0) {
        res.status(400).json({ error: 'Upload at least one image for this product to verify.' });
        return;
      }

      const catalogueSummary = Array.isArray(req.body?.catalogue)
        ? (
            req.body.catalogue as Array<{
              sku?: string;
              name?: string;
              categoryName?: string;
            }>
          )
            .slice(0, 120)
            .map((p) => `${p.sku || ''} | ${p.name || ''} | ${p.categoryName || ''}`)
            .join('\n')
        : '';

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'AI verification service is not configured on the server. Review and map images manually.',
        });
        return;
      }

      const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
      const assetsRoot = path.resolve(__dirname, 'public', 'assets', 'aistudio');

      const preparedImages: Array<{
        clientId: string;
        fileName: string;
        mimeType: string;
        base64: string;
      }> = [];

      for (let i = 0; i < rawImages.length; i++) {
        const entry = rawImages[i] as {
          clientId?: string;
          fileName?: string;
          mimeType?: string;
          base64Data?: string;
          localAssetPath?: string;
        };
        const clientId =
          typeof entry?.clientId === 'string' && entry.clientId.trim()
            ? entry.clientId.trim().slice(0, 100)
            : `img-${i + 1}`;
        const fileName =
          typeof entry?.fileName === 'string' && entry.fileName.trim()
            ? entry.fileName.trim().slice(0, 180)
            : `image-${i + 1}.jpg`;

        if (typeof entry?.base64Data === 'string' && entry.base64Data.trim()) {
          const mimeType =
            typeof entry?.mimeType === 'string' && ALLOWED_IMAGE_MIMES.has(entry.mimeType.trim())
              ? entry.mimeType.trim()
              : 'image/jpeg';
          const cleanBase64 = entry.base64Data.includes(',')
            ? entry.base64Data.split(',')[1]
            : entry.base64Data;
          preparedImages.push({ clientId, fileName, mimeType, base64: cleanBase64 });
        } else if (
          typeof entry?.localAssetPath === 'string' &&
          entry.localAssetPath.startsWith('/assets/aistudio/')
        ) {
          const baseName = path.basename(entry.localAssetPath);
          if (!/^[a-zA-Z0-9._-]+$/.test(baseName)) continue;
          const resolved = path.resolve(assetsRoot, baseName);
          if (!resolved.startsWith(assetsRoot + path.sep) || !fs.existsSync(resolved)) continue;
          const ext = path.extname(baseName).toLowerCase();
          const mimeType =
            ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
          const buf = fs.readFileSync(resolved);
          preparedImages.push({
            clientId,
            fileName,
            mimeType,
            base64: buf.toString('base64'),
          });
        }
      }

      if (preparedImages.length === 0) {
        res.status(400).json({ error: 'No valid JPG, PNG, or WebP images were provided.' });
        return;
      }

      const systemPrompt = `You are a strict single-product verification gatekeeper for the DIVINE ORGANICS Admin Dashboard.
The administrator has LOCKED this upload session exclusively to ONE target product:
- Target Product Name: "${target.name.slice(0, 120)}"
- Official Target SKU: "${target.sku.slice(0, 40)}"
- Target Category: "${(target.categoryName || '').slice(0, 120)}"
- Strict Separation Rule: "${(target.separationRule || 'Must match target product strictly without mixing with other products.').slice(0, 350)}"

YOUR JOB FOR EACH IMAGE:
1. Visually inspect the image independently first using botanical/product morphology AND EVERY readable line of packaging text including fine print (NEVER rely on bottle/jar color, shape, or filename alone) to determine what product it ACTUALLY shows (detectedProductName) and what category it belongs to (detectedCategoryName).
2. SPECIAL OILS, HONEY, MUSLI & BERRY CROSS-VERIFICATION:
   - Oils & Raya Skincare: Strictly distinguish Walnut Oil (OIL-WAL-069) vs Almond Oil (OIL-ALM-070) vs Apricot Kernel Oil (OIL-APR-071); Lavender Oil (OIL-LAV-072) vs Saffron Oil (OIL-SAF-073) vs Sea Buckthorn Oil (OIL-SBO-074); Olive Oil (OIL-OLV-075) vs Black Seed / Kalonji Oil (OIL-KLJ-076); and keep each of the 6 Raya Skincare SKUs (OIL-SFC-077, OIL-SFS-078, OIL-SFW-079, OIL-SLB-081, OIL-BLB-082, OIL-SSP-083) strictly separate from each other and from Saffron Oil. Flag any small-print label contradiction (e.g., Apricot Oil bottle whose fine print says Almond Oil).
   - Honey (6 separate SKUs): Strictly distinguish Acacia Honey (HNY-ACA-043) vs Multiflora Honey (HNY-MUL-044); Saffron Honey (HNY-SAF-045) vs Black Forest Honey (HNY-BFR-046); HoneyVora (HNY-VRA-047) vs HoneyVora Royal Blend (HNY-VRR-048). Reject ambiguous dark honey shots lacking saffron strands for Saffron Honey.
   - Musli & Herbs: Strictly separate Musli Raw (SPC-MSR-057: whole roots) vs Musli Powder (SPC-MSP-058: fine powder) vs Ashwagandha Powder (HRB-ASH-059) vs Asafoetida (SPC-HNG-056).
   - Berries & Dried Fruits: Strictly distinguish Cranberry (BER-CRN-034), Blueberry (BER-BLU-035), Blackberry (BER-BLK-036), Goji Berries (BER-GOJ-037), Dried Cherries (BER-CHR-042), Dried Peaches (BER-PCH-038), Dried Mango (BER-MNG-040), Dried Kiwi (BER-KIW-039), and Dried Pineapple (BER-PIN-041).
3. Compare your independent visual identification against the Target Product "${target.name}" (${target.sku}).
   - Set matchesTargetProduct=true ONLY IF the image genuinely depicts "${target.name}" with zero ambiguity.
   - Set matchesTargetProduct=false IMMEDIATELY if the image shows ANY different product (e.g., Almond Oil for Apricot Oil, Raya Saffron Face Cream for Saffron Oil, Raya Beetroot Lip Butter for Raya Saffron Lip Butter, HoneyVora for HoneyVora Royal Blend, Musli Powder for Musli Raw, Ashwagandha Powder for Musli, Cranberry for Dried Cherries, Blueberry for Blackberry, Black Cardamom for Green Cardamom, etc.).
4. Check for THIRD-PARTY BRAND PACKAGING, WATERMARKS, PROMOTIONAL OVERLAYS, OR LABEL CONTRADICTIONS:
   - Official permitted brands are "DIVINE ORGANICS" and (for the 6 Raya Skincare SKUs only) "Raya Ayurveda". If packaging shows a competitor brand (e.g., "bionest HERBALS", "Keralam", "Khari Foods", "Peepal Farm", non-Divine logos), a stock/retailer watermark (e.g., "Vecteezy", "shutterstock.com", "KASHMIRICA", "WWW.KASHMIRCART.IN", "Jain", "Miduty"), a promotional text banner/infographic/garbled AI text/multi-product combo, OR contradictory fine print on the bottle label, set hasThirdPartyBranding=true, record thirdPartyBrandName, and explain clearly in mismatchWarning.
5. Assign suggestedSlot:
   - "IMG-JAR-01" for jar, canister, bottle, or tub
   - "IMG-PACK-01" for stand-up pouch, packet, bottle packshot, or bag
   - "IMG-RAW-01", "IMG-RAW-02", or "IMG-RAW-03" for loose/raw product photography
6. Suggest the actual matched SKU in suggestedSku (must be "${target.sku}" if matchesTargetProduct=true, or the actual SKU from the catalogue below if mismatched, or "UNMATCHED").
7. Write concise factual visualNotes and a clear mismatchWarning whenever matchesTargetProduct=false OR hasThirdPartyBranding=true OR there is any label spelling anomaly or visual ambiguity.

OFFICIAL DIVINE ORGANICS CATALOGUE (SKU | Name | Category):
${catalogueSummary}`;

      try {
        const parts: Array<Record<string, unknown>> = [{ text: systemPrompt }];
        for (const img of preparedImages) {
          parts.push({ text: `Image clientId="${img.clientId}", fileName="${img.fileName}":` });
          parts.push({
            inlineData: {
              mimeType: img.mimeType,
              data: img.base64,
            },
          });
        }
        parts.push({
          text: `Verify all ${preparedImages.length} image(s) against target product "${target.name}" (${target.sku}) and return structured JSON.`,
        });

        const response = await ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: [{ role: 'user', parts }],
          config: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                results: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      clientId: { type: Type.STRING },
                      detectedProductName: { type: Type.STRING },
                      detectedCategoryName: { type: Type.STRING },
                      matchesTargetProduct: { type: Type.BOOLEAN },
                      suggestedSku: { type: Type.STRING },
                      suggestedSlot: { type: Type.STRING },
                      hasThirdPartyBranding: { type: Type.BOOLEAN },
                      thirdPartyBrandName: { type: Type.STRING },
                      confidence: { type: Type.NUMBER },
                      mismatchWarning: { type: Type.STRING },
                      visualNotes: { type: Type.STRING },
                    },
                    required: [
                      'clientId',
                      'detectedProductName',
                      'detectedCategoryName',
                      'matchesTargetProduct',
                      'suggestedSku',
                      'suggestedSlot',
                      'hasThirdPartyBranding',
                      'confidence',
                      'visualNotes',
                    ],
                  },
                },
              },
              required: ['results'],
            },
          },
        });

        const parsed = JSON.parse(response.text || '{"results":[]}') as {
          results?: Array<Record<string, unknown>>;
        };
        const results = Array.isArray(parsed.results) ? parsed.results : [];
        res.json({
          targetSku: target.sku,
          targetName: target.name,
          analyzedBy: authCheck.email,
          count: results.length,
          results,
        });
      } catch (err) {
        console.error('Product-targeted AI verification error:', err);
        res.status(500).json({
          error: 'Unable to verify uploaded images right now. Please try again or review manually.',
        });
      }
    }
  );

  // Public Spin & Win config (no login required)
  app.get('/api/spin/config', async (_req, res) => {
    const config = await fetchLiveSpinConfig();
    res.json({
      enabled: config.enabled,
      validityDays: config.validityDays,
      rewards: config.rewards.map(({ id, label, discountPercent, minOrderAmount }) => ({
        id,
        label,
        discountPercent,
        minOrderAmount,
      })),
    });
  });

  // Independent Guest Session Initialization & Restoration (Zero Login Required)
  app.post('/api/spin/session', (req, res) => {
    const { sessionId, sessionToken } = extractGuestCredentials(req);
    const forceNew = req.body?.forceNew === true;

    if (!forceNew && sessionId && sessionToken) {
      const check = verifyGuestSession(sessionId, sessionToken);
      if (check.status === 'valid') {
        const s = check.session;
        const couponRecord = s.couponCode ? issuedCoupons.get(s.couponCode) : undefined;
        res.json({
          sessionId: s.sessionId,
          sessionToken,
          expiresAt: new Date(s.expiresAt).toISOString(),
          sessionExpired: false,
          hasSpun: s.hasSpun,
          spinResult: s.hasSpun
            ? {
                won: Boolean(s.won),
                segmentIndex: s.segmentIndex ?? 0,
                reward: s.reward,
                coupon: couponRecord ? formatCouponSummary(couponRecord) : undefined,
                message: s.message,
              }
            : null,
        });
        return;
      }

      if (check.status === 'expired') {
        const fresh = createFreshGuestSession();
        res.json({
          sessionId: fresh.record.sessionId,
          sessionToken: fresh.sessionToken,
          expiresAt: new Date(fresh.record.expiresAt).toISOString(),
          sessionExpired: true,
          hasSpun: false,
          spinResult: null,
        });
        return;
      }
    }

    const fresh = createFreshGuestSession();
    res.json({
      sessionId: fresh.record.sessionId,
      sessionToken: fresh.sessionToken,
      expiresAt: new Date(fresh.record.expiresAt).toISOString(),
      sessionExpired: false,
      hasSpun: false,
      spinResult: null,
    });
  });

  // Cryptographically Weighted Server-Side Spin & Win Draw (Independent per Guest)
  app.post('/api/spin', async (req, res) => {
    const { sessionId, sessionToken } = extractGuestCredentials(req);
    const auth = verifyGuestSession(sessionId, sessionToken);

    if (auth.status === 'expired') {
      res.status(401).json({
        error: 'Your guest session expired. Starting a fresh session so you can spin.',
        code: 'SESSION_EXPIRED',
      });
      return;
    }

    if (auth.status !== 'valid') {
      res.status(401).json({
        error: 'Unable to verify guest session. Please refresh to initialize your spin session.',
        code: 'SESSION_INVALID',
      });
      return;
    }

    const session = auth.session;

    if (inFlightSpins.has(session.sessionId)) {
      res.status(409).json({
        error: 'Your wheel spin is already in progress.',
        code: 'SPIN_IN_PROGRESS',
      });
      return;
    }

    if (session.hasSpun) {
      const existingCoupon = session.couponCode ? issuedCoupons.get(session.couponCode) : undefined;
      res.status(409).json({
        alreadySpun: true,
        code: 'ALREADY_SPUN',
        error: 'You have already unlocked your Spin & Win privilege for this guest session.',
        existingResult: {
          won: Boolean(session.won),
          segmentIndex: session.segmentIndex ?? 0,
          reward: session.reward,
          coupon: existingCoupon ? formatCouponSummary(existingCoupon) : undefined,
          message: session.message,
        },
      });
      return;
    }

    const config = await fetchLiveSpinConfig();
    if (!config.enabled) {
      res.status(403).json({ error: 'Spin & Win is currently paused by Divine Organics.' });
      return;
    }

    inFlightSpins.add(session.sessionId);
    try {
      const now = Date.now();
      const totalWeight = config.rewards.reduce((sum, r) => sum + Math.round(r.probability * 100), 0);
      const roll = crypto.randomInt(0, Math.max(1, totalWeight));
      let cumulative = 0;
      let selectedIndex = 0;
      for (let i = 0; i < config.rewards.length; i++) {
        cumulative += Math.round(config.rewards[i].probability * 100);
        if (roll < cumulative) {
          selectedIndex = i;
          break;
        }
      }

      const winner = config.rewards[selectedIndex];
      if (!winner || winner.discountPercent <= 0) {
        const noPrizeReward = {
          id: winner?.id || 'none',
          label: winner?.label || 'No Prize',
          discountPercent: 0,
          minOrderAmount: 0,
        };
        const msg = 'Thank you for spinning with Divine Organics. Explore our pure Kashmir collection.';
        session.hasSpun = true;
        session.spunAt = now;
        session.segmentIndex = selectedIndex;
        session.won = false;
        session.reward = noPrizeReward;
        session.message = msg;
        guestSessions.set(session.sessionId, session);
        schedulePersistSpinStore();

        res.json({
          won: false,
          segmentIndex: selectedIndex,
          reward: noPrizeReward,
          message: msg,
        });
        return;
      }

      let code = '';
      for (let attempt = 0; attempt < 8; attempt++) {
        const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
        const candidate = `DIVINE-${winner.discountPercent}P-${suffix}`;
        if (!issuedCoupons.has(candidate)) {
          code = candidate;
          break;
        }
      }
      if (!code) {
        code = `DIVINE-${winner.discountPercent}P-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
      }

      const couponId = `cpn_${crypto.randomBytes(8).toString('hex')}`;
      const expiresAt = now + config.validityDays * 24 * 60 * 60 * 1000;
      const signature = signCouponPayload(
        couponId,
        code,
        session.sessionId,
        winner.discountPercent,
        expiresAt
      );

      const couponRecord: IssuedCouponRecord = {
        couponId,
        code,
        sessionId: session.sessionId,
        discountPercent: winner.discountPercent,
        minOrderAmount: winner.minOrderAmount,
        createdAt: now,
        expiresAt,
        singleUse: true,
        redeemed: false,
        label: winner.label,
        signature,
      };
      issuedCoupons.set(code, couponRecord);

      const wonReward = {
        id: winner.id,
        label: winner.label,
        discountPercent: winner.discountPercent,
        minOrderAmount: winner.minOrderAmount,
      };
      const congratsMsg = "Congratulations! You've unlocked a special reward from Divine Organics.";

      session.hasSpun = true;
      session.spunAt = now;
      session.segmentIndex = selectedIndex;
      session.won = true;
      session.reward = wonReward;
      session.couponCode = code;
      session.message = congratsMsg;
      guestSessions.set(session.sessionId, session);
      schedulePersistSpinStore();

      res.json({
        won: true,
        segmentIndex: selectedIndex,
        reward: wonReward,
        coupon: formatCouponSummary(couponRecord),
        message: congratsMsg,
      });
    } finally {
      inFlightSpins.delete(session.sessionId);
    }
  });

  // Server-side coupon validation (never trusts browser discount values)
  app.post('/api/coupons/validate', (req, res) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code : '';
    const subtotal = Number(req.body?.subtotal) || 0;
    const { sessionId, sessionToken } = extractGuestCredentials(req);

    const check = validateCouponServerSide({
      rawCode,
      subtotal,
      sessionId,
      sessionToken,
    });

    if (!check.valid) {
      res.status(check.statusCode).json({
        valid: false,
        error: check.error,
        errorCode: check.errorCode,
      });
      return;
    }

    res.json({
      valid: true,
      couponId: check.record.couponId,
      code: check.record.code,
      label: check.record.label,
      discountPercent: check.record.discountPercent,
      minOrderAmount: check.record.minOrderAmount,
      discountAmount: check.discountAmount,
      singleUse: check.record.singleUse,
      expiresAt: new Date(check.record.expiresAt).toISOString(),
    });
  });

  // Session-authenticated coupon redemption endpoint
  app.post('/api/coupons/redeem', (req, res) => {
    const rawCode = typeof req.body?.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    const { sessionId, sessionToken } = extractGuestCredentials(req);
    const check = validateCouponServerSide({
      rawCode,
      subtotal: 0,
      sessionId,
      sessionToken,
    });
    if (!check.valid) {
      res.status(check.statusCode).json({ redeemed: false, error: check.error });
      return;
    }
    check.record.redeemed = true;
    check.record.redeemedAt = Date.now();
    issuedCoupons.set(check.record.code, check.record);
    schedulePersistSpinStore();
    res.json({ redeemed: true, code: check.record.code });
  });

  // SEO robots.txt & sitemap.xml
  app.get('/robots.txt', (req, res) => {
    const baseUrl = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const staticRoutes = [
      '/',
      '/products',
      '/best-sellers',
      '/my-orders',
      '/about',
      '/contact',
      '/faq',
      '/spin-and-win',
      '/policies/privacy-policy',
      '/policies/shipping-policy',
      '/policies/returns-refunds',
      '/terms-and-conditions',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticRoutes.map((route) => `  <url><loc>${baseUrl}${route}</loc><changefreq>weekly</changefreq></url>`).join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  // Efficient HTTP caching for optimized videos, posters, and brand/product images
  const publicAssetsDir = path.resolve(__dirname, 'public', 'assets');
  if (fs.existsSync(publicAssetsDir)) {
    app.use(
      '/assets',
      express.static(publicAssetsDir, {
        maxAge: '7d',
        etag: true,
        lastModified: true,
      })
    );
  }

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '1d',
        setHeaders: (res, filePath) => {
          if (/\.(mp4|webm|jpg|jpeg|png|webp|avif|woff2)$/i.test(filePath)) {
            res.setHeader('Cache-Control', 'public, max-age=604800');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DIVINE ORGANICS server running at http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
