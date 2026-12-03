import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';
import {
  ADMIN_EMAILS,
  AUTHORITATIVE_RAYA_IMAGE_SKUS,
  AUTHORITATIVE_UPDATED_SKUS,
  DEFAULT_MEDIA_SETTINGS,
  DEFAULT_POLICIES_SETTINGS,
  DEFAULT_SPIN_WIN_SETTINGS,
  DEFAULT_STOREFRONT_SETTINGS,
  MASTER_CATEGORIES,
  MASTER_PRODUCTS,
  REMOVED_CATEGORY_IDS,
  REMOVED_CATEGORY_SLUGS,
  REMOVED_PRODUCT_SKUS,
  VERIFIED_PRODUCT_VIDEOS,
} from '../data/masterCatalogue';
import {
  fetchCategories,
  fetchProducts,
  fetchReviews,
  fetchSiteSettings,
  loadUserPrivateState,
  saveUserPrivateState,
} from '../lib/storeService';
import {
  CartItem,
  Category,
  MediaSettings,
  PoliciesSettings,
  Product,
  ProductVariant,
  Review,
  SpinWinSettings,
  StorefrontSettings,
} from '../types';

import { saveActiveCouponCode } from '../lib/guestSpinSession';

export interface AppliedCoupon {
  couponId?: string;
  code: string;
  label?: string;
  discountPercent: number;
  minOrderAmount: number;
  expiresAt?: string;
  verifiedDiscountAmount?: number;
}

interface ToastMessage {
  id: string;
  text: string;
  tone?: 'default' | 'error';
}

interface StoreContextValue {
  // Auth
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  logout: () => Promise<void>;

  // Live Catalogue & Settings
  categories: Category[];
  products: Product[];
  reviews: Review[];
  storefront: StorefrontSettings;
  media: MediaSettings;
  spinWin: SpinWinSettings;
  policies: PoliciesSettings;
  loadingData: boolean;
  usingSeedFallback: boolean;
  refreshData: (includeAdminDrafts?: boolean) => Promise<void>;

  // Cart
  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  cartHasPendingPricing: boolean;
  appliedCoupon: AppliedCoupon | null;
  discountAmount: number;
  cartTotal: number;
  addToCart: (product: Product, variant?: ProductVariant, quantity?: number) => void;
  updateCartQuantity: (key: string, quantity: number) => void;
  removeFromCart: (key: string) => void;
  clearCart: () => void;
  setAppliedCoupon: (coupon: AppliedCoupon | null) => void;

  // Buy Now transient state
  buyNowItem: CartItem | null;
  setBuyNowItem: (item: CartItem | null) => void;

  // Wishlist
  wishlistIds: string[];
  isWishlisted: (productId: string) => boolean;
  toggleWishlist: (product: Product) => void;

  // Drawers & Modals
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  menuOpen: boolean;
  setMenuOpen: (open: boolean) => void;

  // Toast
  toast: ToastMessage | null;
  showToast: (text: string, tone?: 'default' | 'error') => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'divine_organics_cart_v1';
const WISHLIST_STORAGE_KEY = 'divine_organics_wishlist_v1';

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function getPrimaryProductImage(product: Product): string | undefined {
  if (!product.images) return undefined;
  return (
    product.images['IMG-RAW-01'] ||
    product.images['IMG-RAW-02'] ||
    product.images['IMG-RAW-03'] ||
    product.images['IMG-JAR-01'] ||
    product.images['IMG-PACK-01'] ||
    undefined
  );
}

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  const [categories, setCategories] = useState<Category[]>(MASTER_CATEGORIES);
  const [products, setProducts] = useState<Product[]>(MASTER_PRODUCTS);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [storefront, setStorefront] = useState<StorefrontSettings>(DEFAULT_STOREFRONT_SETTINGS);
  const [media, setMedia] = useState<MediaSettings>(DEFAULT_MEDIA_SETTINGS);
  const [spinWin, setSpinWin] = useState<SpinWinSettings>(DEFAULT_SPIN_WIN_SETTINGS);
  const [policies, setPolicies] = useState<PoliciesSettings>(DEFAULT_POLICIES_SETTINGS);
  const [loadingData, setLoadingData] = useState(true);
  const [usingSeedFallback, setUsingSeedFallback] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => readLocalJson<CartItem[]>(CART_STORAGE_KEY, []));
  const [wishlistIds, setWishlistIds] = useState<string[]>(() =>
    readLocalJson<string[]>(WISHLIST_STORAGE_KEY, [])
  );
  const [appliedCoupon, setAppliedCouponState] = useState<AppliedCoupon | null>(null);
  const [buyNowItem, setBuyNowItem] = useState<CartItem | null>(null);

  const setAppliedCoupon = useCallback((coupon: AppliedCoupon | null) => {
    setAppliedCouponState(coupon);
    saveActiveCouponCode(coupon ? coupon.code : null);
  }, []);

  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = useCallback((text: string, tone: 'default' | 'error' = 'default') => {
    const id = `${Date.now()}`;
    setToast({ id, text, tone });
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev));
    }, 3200);
  }, []);

  // Verify admin authorization cleanly
  const checkAdminAuthorization = useCallback(async (firebaseUser: User | null): Promise<boolean> => {
    if (!firebaseUser || !firebaseUser.emailVerified) return false;
    const email = (firebaseUser.email || '').toLowerCase();
    if (ADMIN_EMAILS.includes(email)) return true;
    try {
      const adminSnap = await getDoc(doc(db, 'admins', firebaseUser.uid));
      return adminSnap.exists();
    } catch {
      return false;
    }
  }, []);

  // Load Firestore data with graceful fallback to official PDF Master Catalogue when DB is not yet seeded
  const refreshData = useCallback(async (includeAdminDrafts = false) => {
    setLoadingData(true);
    try {
      const [settingsRes, catsRes, prodsRes, revsRes] = await Promise.allSettled([
        fetchSiteSettings(),
        fetchCategories(includeAdminDrafts),
        fetchProducts(includeAdminDrafts),
        fetchReviews(includeAdminDrafts),
      ]);

      if (settingsRes.status === 'fulfilled') {
        setStorefront(settingsRes.value.storefront);
        setMedia(settingsRes.value.media);
        setSpinWin(settingsRes.value.spinWin);
        setPolicies(settingsRes.value.policies);
      }

      if (catsRes.status === 'fulfilled' && catsRes.value.length > 0) {
        const mergedCats = catsRes.value
          .filter(
            (cat) => !REMOVED_CATEGORY_IDS.has(cat.id) && !REMOVED_CATEGORY_SLUGS.has(cat.slug)
          )
          .map((cat) => {
            const fallbackCat = MASTER_CATEGORIES.find(
              (m) => m.id === cat.id || m.slug === cat.slug
            );
            return {
              ...cat,
              description: fallbackCat?.description || cat.description || '',
              imageUrl: cat.imageUrl?.trim() ? cat.imageUrl : fallbackCat?.imageUrl || '',
              iconUrl: cat.iconUrl?.trim() ? cat.iconUrl : fallbackCat?.iconUrl || '',
            };
          });
        setCategories(mergedCats.length > 0 ? mergedCats : MASTER_CATEGORIES);
      } else {
        setCategories(MASTER_CATEGORIES);
      }

      if (prodsRes.status === 'fulfilled' && prodsRes.value.length > 0) {
        const masterBySku = new Map(MASTER_PRODUCTS.map((m) => [m.sku.toUpperCase(), m]));
        const seenSkus = new Set<string>();
        const mergedProds: Product[] = prodsRes.value
          .filter(
            (prod) =>
              !REMOVED_PRODUCT_SKUS.has(prod.sku.toUpperCase()) &&
              !REMOVED_CATEGORY_IDS.has(prod.categoryId) &&
              !REMOVED_CATEGORY_SLUGS.has(prod.categorySlug)
          )
          .map((prod) => {
            const upperSku = prod.sku.toUpperCase();
            seenSkus.add(upperSku);
            const masterProd = masterBySku.get(upperSku);

            // Normalize legacy spellings defensively across any stored Firestore documents
            let resolvedName = prod.name
              .replace(/Kesaran Honey Face Wash/gi, 'Kesaran Face Wash')
              .replace(/Satawari/gi, 'Shatavari');
            let resolvedSlug = prod.slug;
            let resolvedVariants = prod.variants;

            if (masterProd && AUTHORITATIVE_UPDATED_SKUS.has(upperSku)) {
              resolvedName = masterProd.name;
              resolvedSlug = masterProd.slug;
              resolvedVariants = masterProd.variants;
            }

            let mergedImages: NonNullable<Product['images']> = { ...(prod.images || {}) };
            if (masterProd && AUTHORITATIVE_RAYA_IMAGE_SKUS.has(upperSku)) {
              // Strictly replace outdated images with the verified newly uploaded Raya photographs
              mergedImages = { ...(masterProd.images || {}) };
            } else if (masterProd?.images && Object.keys(masterProd.images).length > 0) {
              mergedImages = { ...masterProd.images };
              if (prod.images) {
                for (const [slotKey, url] of Object.entries(prod.images)) {
                  if (typeof url === 'string' && url.trim()) {
                    mergedImages[slotKey as keyof NonNullable<Product['images']>] = url;
                  }
                }
              }
            }

            const verifiedVideo = VERIFIED_PRODUCT_VIDEOS[upperSku]?.url;
            const isLegacyProductVideo = Boolean(
              prod.videoUrl &&
                (prod.videoUrl.includes('VN20261130_') ||
                  prod.videoUrl.includes('VN20261202_215206_feb4ee9c') ||
                  prod.videoUrl.includes('VN20261202_214446_04264fd3') ||
                  prod.videoUrl.includes('gemini_generated_video_'))
            );
            const resolvedVideoUrl =
              prod.videoUrl?.trim() && !isLegacyProductVideo
                ? prod.videoUrl
                : verifiedVideo || '';

            return {
              ...prod,
              name: resolvedName,
              slug: resolvedSlug,
              variants: resolvedVariants,
              images: mergedImages,
              videoUrl: resolvedVideoUrl,
            };
          });

        for (const masterProd of MASTER_PRODUCTS) {
          if (!seenSkus.has(masterProd.sku.toUpperCase())) {
            mergedProds.push(masterProd);
          }
        }
        setProducts(mergedProds);
        setUsingSeedFallback(false);
      } else {
        setProducts(MASTER_PRODUCTS);
        setUsingSeedFallback(true);
      }

      if (revsRes.status === 'fulfilled') {
        setReviews(revsRes.value);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      const adminStatus = await checkAdminAuthorization(firebaseUser);
      setIsAdmin(adminStatus);
      setAuthReady(true);

      // Hydrate private wishlist/cart if authenticated
      if (firebaseUser && firebaseUser.emailVerified) {
        const remoteState = await loadUserPrivateState(firebaseUser.uid);
        if (remoteState) {
          if (remoteState.wishlistIds.length > 0) {
            setWishlistIds((prev) => Array.from(new Set([...prev, ...remoteState.wishlistIds])));
          }
          if (remoteState.cartItems.length > 0) {
            setCart((prev) => (prev.length > 0 ? prev : (remoteState.cartItems as CartItem[])));
          }
        }
      }
    });
    return () => unsub();
  }, [checkAdminAuthorization]);

  useEffect(() => {
    void refreshData(false);
  }, [refreshData]);

  // Persist cart & wishlist locally and to Firestore for signed-in users
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
    if (user && user.emailVerified) {
      void saveUserPrivateState(user.uid, wishlistIds, cart).catch(() => {});
    }
  }, [cart, wishlistIds, user]);

  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlistIds]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const logout = useCallback(async () => {
    await signOut(auth);
    setIsAdmin(false);
    showToast('Signed out successfully');
  }, [showToast]);

  const addToCart = useCallback(
    (product: Product, variant?: ProductVariant, quantity = 1) => {
      const selectedVariant: ProductVariant = variant ||
        product.variants?.[0] || {
          id: 'var-default',
          name: 'Standard Pack',
          weight: 'Standard',
          price: null,
          salePrice: null,
          variantSku: `${product.sku}-STD`,
          inventory: null,
          available: true,
        };

      const effectivePrice =
        selectedVariant.salePrice && selectedVariant.salePrice > 0
          ? selectedVariant.salePrice
          : selectedVariant.price;

      const key = `${product.id}::${selectedVariant.id}`;
      const imageUrl = getPrimaryProductImage(product);

      setCart((prev) => {
        const idx = prev.findIndex((i) => i.key === key);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], quantity: next[idx].quantity + quantity };
          return next;
        }
        return [
          ...prev,
          {
            key,
            productId: product.id,
            productName: product.name,
            productSlug: product.slug,
            sku: product.sku,
            variantId: selectedVariant.id,
            variantName: selectedVariant.name,
            weight: selectedVariant.weight,
            variantSku: selectedVariant.variantSku,
            unitPrice: effectivePrice ?? null,
            quantity,
            imageUrl,
          },
        ];
      });

      showToast(`Added ${product.name} (${selectedVariant.weight}) to your bag`);
    },
    [showToast]
  );

  const updateCartQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setCart((prev) => prev.filter((item) => item.key !== key));
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.key === key ? { ...item, quantity: Math.min(99, quantity) } : item))
    );
  }, []);

  const removeFromCart = useCallback(
    (key: string) => {
      setCart((prev) => prev.filter((item) => item.key !== key));
      showToast('Item removed from your bag');
    },
    [showToast]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, [setAppliedCoupon]);

  const isWishlisted = useCallback(
    (productId: string) => wishlistIds.includes(productId),
    [wishlistIds]
  );

  const toggleWishlist = useCallback(
    (product: Product) => {
      setWishlistIds((prev) => {
        if (prev.includes(product.id)) {
          showToast(`Removed ${product.name} from wishlist`);
          return prev.filter((id) => id !== product.id);
        }
        showToast(`Saved ${product.name} to wishlist`);
        return [...prev, product.id];
      });
    },
    [showToast]
  );

  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  const cartSubtotal = useMemo(
    () =>
      cart.reduce((sum, item) => {
        if (item.unitPrice === null) return sum;
        return sum + item.unitPrice * item.quantity;
      }, 0),
    [cart]
  );

  const cartHasPendingPricing = useMemo(
    () => cart.some((item) => item.unitPrice === null),
    [cart]
  );

  const discountAmount = useMemo(() => {
    if (!appliedCoupon || cartSubtotal <= 0) return 0;
    if (appliedCoupon.minOrderAmount > 0 && cartSubtotal < appliedCoupon.minOrderAmount) {
      return 0;
    }
    return Math.round((cartSubtotal * appliedCoupon.discountPercent) / 100);
  }, [appliedCoupon, cartSubtotal]);

  const cartTotal = Math.max(0, cartSubtotal - discountAmount);

  const value: StoreContextValue = {
    user,
    authReady,
    isAdmin,
    signInWithGoogle,
    logout,
    categories,
    products,
    reviews,
    storefront,
    media,
    spinWin,
    policies,
    loadingData,
    usingSeedFallback,
    refreshData,
    cart,
    cartCount,
    cartSubtotal,
    cartHasPendingPricing,
    appliedCoupon,
    discountAmount,
    cartTotal,
    addToCart,
    updateCartQuantity,
    removeFromCart,
    clearCart,
    setAppliedCoupon,
    buyNowItem,
    setBuyNowItem,
    wishlistIds,
    isWishlisted,
    toggleWishlist,
    cartOpen,
    setCartOpen,
    searchOpen,
    setSearchOpen,
    menuOpen,
    setMenuOpen,
    toast,
    showToast,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
