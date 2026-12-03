export interface StoredGuestSession {
  sessionId: string;
  sessionToken: string;
  expiresAt: string;
}

export interface WheelRewardItem {
  id: string;
  label: string;
  discountPercent: number;
  minOrderAmount: number;
}

export interface ServerCouponSummary {
  couponId?: string;
  code: string;
  label?: string;
  discountPercent: number;
  minOrderAmount: number;
  expiresAt: string;
  redeemed?: boolean;
  expired?: boolean;
  singleUse?: boolean;
}

export interface ServerSpinResult {
  won: boolean;
  segmentIndex: number;
  reward: WheelRewardItem;
  coupon?: ServerCouponSummary;
  message?: string;
}

export interface GuestSessionResponse {
  sessionId: string;
  sessionToken: string;
  expiresAt: string;
  sessionExpired: boolean;
  hasSpun: boolean;
  spinResult: ServerSpinResult | null;
}

const GUEST_SESSION_KEY = 'divine_organics_guest_spin_session_v2';
const ACTIVE_COUPON_CODE_KEY = 'divine_organics_active_coupon_code_v2';

// In-memory fallback so sandboxed iframes or strict private browsing modes never break
let memorySession: StoredGuestSession | null = null;
let memoryCouponCode: string | null = null;

function safeReadStorage(key: string): string | null {
  try {
    const fromLocal = window.localStorage.getItem(key);
    if (fromLocal) return fromLocal;
  } catch {
    // Ignore restricted localStorage access
  }
  try {
    const fromSession = window.sessionStorage.getItem(key);
    if (fromSession) return fromSession;
  } catch {
    // Ignore restricted sessionStorage access
  }
  return null;
}

function safeWriteStorage(key: string, value: string | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Ignore quota / privacy errors
  }
  try {
    if (value === null) {
      window.sessionStorage.removeItem(key);
    } else {
      window.sessionStorage.setItem(key, value);
    }
  } catch {
    // Ignore quota / privacy errors
  }
}

export function getStoredGuestSession(): StoredGuestSession | null {
  if (memorySession) return memorySession;
  const raw = safeReadStorage(GUEST_SESSION_KEY);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredGuestSession>;
    if (
      typeof parsed?.sessionId === 'string' &&
      typeof parsed?.sessionToken === 'string' &&
      parsed.sessionId.startsWith('gs_') &&
      parsed.sessionToken.length >= 32
    ) {
      memorySession = {
        sessionId: parsed.sessionId,
        sessionToken: parsed.sessionToken,
        expiresAt: typeof parsed.expiresAt === 'string' ? parsed.expiresAt : '',
      };
      return memorySession;
    }
  } catch {
    // Corrupted storage entry; discard safely
  }
  return null;
}

export function saveStoredGuestSession(session: StoredGuestSession): void {
  memorySession = session;
  safeWriteStorage(GUEST_SESSION_KEY, JSON.stringify(session));
}

export function clearStoredGuestSession(): void {
  memorySession = null;
  safeWriteStorage(GUEST_SESSION_KEY, null);
}

export function getSavedCouponCode(): string {
  if (memoryCouponCode !== null) return memoryCouponCode;
  const raw = safeReadStorage(ACTIVE_COUPON_CODE_KEY);
  memoryCouponCode = raw ? raw.trim().toUpperCase() : '';
  return memoryCouponCode;
}

export function saveActiveCouponCode(code: string | null): void {
  const clean = code ? code.trim().toUpperCase() : '';
  memoryCouponCode = clean;
  safeWriteStorage(ACTIVE_COUPON_CODE_KEY, clean || null);
}

export function getGuestSessionHeaders(): Record<string, string> {
  const stored = getStoredGuestSession();
  if (!stored) return {};
  return {
    'x-guest-session-id': stored.sessionId,
    'x-guest-session-token': stored.sessionToken,
  };
}

/**
 * Initializes or restores an independent server-backed guest session.
 * Works with zero login required and never shares state between visitors.
 */
export async function ensureGuestSpinSession(forceNew = false): Promise<GuestSessionResponse> {
  const existing = forceNew ? null : getStoredGuestSession();
  const res = await fetch('/api/spin/session', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(existing
        ? {
            'x-guest-session-id': existing.sessionId,
            'x-guest-session-token': existing.sessionToken,
          }
        : {}),
    },
    body: JSON.stringify({
      forceNew,
      sessionId: existing?.sessionId,
      sessionToken: existing?.sessionToken,
    }),
  });

  if (!res.ok) {
    throw new Error('Unable to initialize guest spin session.');
  }

  const data = (await res.json()) as GuestSessionResponse;
  saveStoredGuestSession({
    sessionId: data.sessionId,
    sessionToken: data.sessionToken,
    expiresAt: data.expiresAt,
  });
  return data;
}
