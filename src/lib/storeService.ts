import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { db, handleFirestoreError, OperationType, storage } from './firebase';
import {
  Category,
  Coupon,
  MediaSettings,
  Order,
  OrderStatus,
  PoliciesSettings,
  Product,
  Review,
  SpinWinSettings,
  StorefrontSettings,
} from '../types';
import {
  DEFAULT_MEDIA_SETTINGS,
  DEFAULT_POLICIES_SETTINGS,
  DEFAULT_SPIN_WIN_SETTINGS,
  DEFAULT_STOREFRONT_SETTINGS,
  MASTER_CATEGORIES,
  MASTER_PRODUCTS,
  REMOVED_CATEGORY_IDS,
  REMOVED_PRODUCT_SKUS,
} from '../data/masterCatalogue';
import { sanitizeSku, slugify } from './validation';

// =============================================================================
// Client-Side Image Compression & Firebase Storage Upload
// =============================================================================

async function compressImageIfNeeded(file: File): Promise<Blob> {
  if (!file.type.startsWith('image/') || file.type === 'image/svg+xml' || file.size < 220 * 1024) {
    return file;
  }
  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const ratio = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob || file),
        file.type === 'image/png' ? 'image/png' : 'image/jpeg',
        0.84
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

export async function uploadMediaFile(file: File, storagePath: string): Promise<string> {
  const payload = file.type.startsWith('image/') ? await compressImageIfNeeded(file) : file;
  const storageRef = ref(storage, storagePath);
  const snapshot = await uploadBytes(storageRef, payload, {
    contentType: file.type || 'application/octet-stream',
  });
  return getDownloadURL(snapshot.ref);
}

// =============================================================================
// Settings (storefront, media, spinWin, policies)
// =============================================================================

export async function fetchSiteSettings(): Promise<{
  storefront: StorefrontSettings;
  media: MediaSettings;
  spinWin: SpinWinSettings;
  policies: PoliciesSettings;
}> {
  const safeGet = async <T,>(id: string, fallback: T): Promise<T> => {
    try {
      const snap = await getDoc(doc(db, 'settings', id));
      if (snap.exists() && snap.data()?.data) {
        return { ...fallback, ...(snap.data().data as Partial<T>) };
      }
      return fallback;
    } catch {
      return fallback;
    }
  };

  const [rawStorefront, rawMedia, spinWin, policies] = await Promise.all([
    safeGet<StorefrontSettings>('storefront', DEFAULT_STOREFRONT_SETTINGS),
    safeGet<MediaSettings>('media', DEFAULT_MEDIA_SETTINGS),
    safeGet<SpinWinSettings>('spinWin', DEFAULT_SPIN_WIN_SETTINGS),
    safeGet<PoliciesSettings>('policies', DEFAULT_POLICIES_SETTINGS),
  ]);

  const isLegacyVideoUrl = (url?: string) =>
    Boolean(
      url &&
        (url.includes('VN20261130_') ||
          url.includes('VN20261202_215206_feb4ee9c') ||
          url.includes('VN20261202_214446_04264fd3') ||
          url.includes('VN20261202_220802_063730a8') ||
          url.includes('gemini_generated_video_67b656c9') ||
          url.includes('gemini_generated_video_e4c493c8'))
    );

  // Ensure strict 4 videos + 4 images hero sequence even if an older Firestore document had 5 slots
  const normalizedHeroVideos = DEFAULT_MEDIA_SETTINGS.heroVideos.map((defSlot, idx) => {
    const existing = rawMedia.heroVideos?.[idx];
    const hasCustomUrl = Boolean(existing?.url?.trim()) && !isLegacyVideoUrl(existing?.url);
    return {
      ...defSlot,
      ...(existing || {}),
      slotIndex: idx,
      productLabel: hasCustomUrl && existing?.productLabel?.trim() ? existing.productLabel : defSlot.productLabel,
      title: hasCustomUrl && existing?.title?.trim() ? existing.title : defSlot.title,
      url: hasCustomUrl ? existing!.url : defSlot.url,
      posterUrl:
        hasCustomUrl && existing?.posterUrl?.trim() ? existing.posterUrl : defSlot.posterUrl,
    };
  });

  const isLegacyHeritageUrl = (url?: string) =>
    Boolean(url && (url.includes('Screenshot_2026-11-28') || url.includes('com.openai.chatgpt')));
  const isLegacyLogoUrl = (url?: string) =>
    Boolean(url && url.includes('IMG-20261120-WA0030_39a2189a'));

  const normalizedHeroImages = DEFAULT_MEDIA_SETTINGS.heroImages.map((defSlot, idx) => {
    const existing = rawMedia.heroImages?.[idx];
    const hasCustomUrl = Boolean(existing?.url?.trim()) && !isLegacyHeritageUrl(existing?.url);
    return {
      ...defSlot,
      ...(existing || {}),
      slotIndex: idx,
      url: hasCustomUrl ? existing!.url : defSlot.url,
      title: hasCustomUrl && existing?.title?.trim() ? existing.title : defSlot.title,
      alt: hasCustomUrl && existing?.alt?.trim() ? existing.alt : defSlot.alt,
    };
  });

  const normalizedCollageImages = DEFAULT_MEDIA_SETTINGS.collageImages.map((defSlot, idx) => {
    const existing = rawMedia.collageImages?.[idx];
    const hasCustomUrl = Boolean(existing?.url?.trim()) && !isLegacyHeritageUrl(existing?.url);
    return {
      ...defSlot,
      ...(existing || {}),
      slotIndex: idx,
      url: hasCustomUrl ? existing!.url : defSlot.url,
      title: hasCustomUrl && existing?.title?.trim() ? existing.title : defSlot.title,
      caption: hasCustomUrl && existing?.caption?.trim() ? existing.caption : defSlot.caption,
      objectPosition: existing?.objectPosition?.trim() || defSlot.objectPosition || '50% 50%',
    };
  });

  const normalizedFooterMedia = DEFAULT_MEDIA_SETTINGS.footerMedia.map((defSlot, idx) => {
    const existing = rawMedia.footerMedia?.[idx];
    const hasCustomUrl =
      Boolean(existing?.url?.trim()) &&
      !isLegacyHeritageUrl(existing?.url) &&
      !isLegacyVideoUrl(existing?.url);
    return {
      ...defSlot,
      ...(existing || {}),
      url: hasCustomUrl ? existing!.url : defSlot.url,
      posterUrl:
        hasCustomUrl && existing?.posterUrl?.trim() ? existing.posterUrl : defSlot.posterUrl,
      label: hasCustomUrl && existing?.label?.trim() ? existing.label : defSlot.label,
    };
  });

  const media: MediaSettings = {
    ...rawMedia,
    heroVideos: normalizedHeroVideos,
    heroImages: normalizedHeroImages,
    collageImages: normalizedCollageImages,
    footerMedia: normalizedFooterMedia,
    videoShowcaseIndex: Math.min(3, Math.max(0, Number(rawMedia.videoShowcaseIndex) || 0)),
  };

  // Ensure announcement palette stays compliant with approved three-color system
  // and official background-removed brand logo loads immediately if Firestore slot was empty or legacy
  const storefront: StorefrontSettings = {
    ...rawStorefront,
    logoUrl:
      rawStorefront.logoUrl?.trim() && !isLegacyLogoUrl(rawStorefront.logoUrl)
        ? rawStorefront.logoUrl
        : DEFAULT_STOREFRONT_SETTINGS.logoUrl,
    announcementBg: '#263D2B',
    announcementText: '#F5E3D8',
  };

  return { storefront, media, spinWin, policies };
}

export async function saveSiteSetting<T extends object>(
  section: 'storefront' | 'media' | 'spinWin' | 'policies',
  data: T
): Promise<void> {
  const path = `settings/${section}`;
  try {
    await setDoc(doc(db, 'settings', section), {
      section,
      data,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// =============================================================================
// Categories
// =============================================================================

export async function fetchCategories(includeInactive = false): Promise<Category[]> {
  const path = 'categories';
  try {
    const colRef = collection(db, path);
    const q = includeInactive ? query(colRef) : query(colRef, where('active', '==', true));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Category, 'id'>) }));
    return list.sort((a, b) => (a.order || 0) - (b.order || 0));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCategory(
  category: Omit<Category, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const id = category.id || `cat-${slugify(category.name)}`;
  const path = `categories/${id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'categories', id), {
        id,
        name: category.name.trim().slice(0, 120),
        slug: slugify(category.slug || category.name),
        description: (category.description || '').trim().slice(0, 500),
        imageUrl: (category.imageUrl || '').trim().slice(0, 1500),
        iconUrl: (category.iconUrl || '').trim().slice(0, 1500),
        order: Number(category.order) || 1,
        active: Boolean(category.active),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'categories', id), {
        name: category.name.trim().slice(0, 120),
        slug: slugify(category.slug || category.name),
        description: (category.description || '').trim().slice(0, 500),
        imageUrl: (category.imageUrl || '').trim().slice(0, 1500),
        iconUrl: (category.iconUrl || '').trim().slice(0, 1500),
        order: Number(category.order) || 1,
        active: Boolean(category.active),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const path = `categories/${categoryId}`;
  try {
    await deleteDoc(doc(db, 'categories', categoryId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// =============================================================================
// Products
// =============================================================================

export async function fetchProducts(includeDrafts = false): Promise<Product[]> {
  const path = 'products';
  try {
    const colRef = collection(db, path);
    const q = includeDrafts ? query(colRef) : query(colRef, where('status', '==', 'active'));
    const snap = await getDocs(q);
    const list = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
    return list.sort((a, b) => (a.serial ?? 9999) - (b.serial ?? 9999));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveProduct(
  product: Omit<Product, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const sku = sanitizeSku(product.sku);
  const id = product.id || `prod-${sku.toLowerCase()}`;
  const path = `products/${id}`;

  const cleanImages: Record<string, string> = {};
  if (product.images) {
    const allowedSlots = ['IMG-RAW-01', 'IMG-RAW-02', 'IMG-RAW-03', 'IMG-JAR-01', 'IMG-PACK-01'] as const;
    for (const slot of allowedSlots) {
      const val = product.images[slot];
      if (val && val.trim()) {
        cleanImages[slot] = val.trim().slice(0, 1500);
      }
    }
  }

  const basePayload = {
    id,
    sku,
    serial: typeof product.serial === 'number' ? product.serial : 999,
    name: product.name.trim().slice(0, 180),
    slug: slugify(product.slug || `${product.name}-${sku}`),
    categoryId: product.categoryId,
    categoryName: (product.categoryName || '').slice(0, 120),
    categorySlug: slugify(product.categorySlug || product.categoryName || 'general'),
    description: (product.description || '').slice(0, 4000),
    shortDescription: (product.shortDescription || '').slice(0, 400),
    highlights: (product.highlights || []).filter(Boolean).slice(0, 20),
    specifications: product.specifications || {},
    ingredients: (product.ingredients || '').slice(0, 1000),
    origin: (product.origin || '').slice(0, 200),
    images: cleanImages,
    videoUrl: (product.videoUrl || '').trim().slice(0, 1500),
    variants: (product.variants || []).slice(0, 12),
    status: product.status,
    availability: product.availability,
    isBestSeller: Boolean(product.isBestSeller),
    bestSellerBadgeText: (product.bestSellerBadgeText || '').slice(0, 40),
    seoTitle: (product.seoTitle || `${product.name} | DIVINE ORGANICS`).slice(0, 160),
    seoDescription: (product.seoDescription || '').slice(0, 320),
  };

  try {
    if (isNew) {
      await setDoc(doc(db, 'products', id), {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _ignoreId, ...updateFields } = basePayload;
      await updateDoc(doc(db, 'products', id), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// One-click official 8-category master catalogue sync into Firestore (Admin only)
// Uses batch.update for existing documents (preserving immutable createdAt per firestore.rules)
// and batch.set for new documents, while deleting discontinued categories & SKUs cleanly.
export async function syncMasterCatalogueToFirestore(): Promise<{
  categoriesWritten: number;
  productsWritten: number;
}> {
  try {
    const [existingCatsSnap, existingProdsSnap] = await Promise.all([
      getDocs(collection(db, 'categories')),
      getDocs(collection(db, 'products')),
    ]);

    const existingCatIds = new Set(existingCatsSnap.docs.map((d) => d.id));
    const existingProdIds = new Set(existingProdsSnap.docs.map((d) => d.id));

    const batch1 = writeBatch(db);
    for (const cat of MASTER_CATEGORIES) {
      const catRef = doc(db, 'categories', cat.id);
      if (existingCatIds.has(cat.id)) {
        batch1.update(catRef, {
          name: cat.name,
          slug: cat.slug,
          description: cat.description || '',
          imageUrl: cat.imageUrl || '',
          iconUrl: cat.iconUrl || '',
          order: cat.order,
          active: cat.active,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch1.set(catRef, {
          id: cat.id,
          name: cat.name,
          slug: cat.slug,
          description: cat.description || '',
          imageUrl: cat.imageUrl || '',
          iconUrl: cat.iconUrl || '',
          order: cat.order,
          active: cat.active,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    // Delete discontinued categories from Firestore if present
    for (const removedCatId of REMOVED_CATEGORY_IDS) {
      if (existingCatIds.has(removedCatId)) {
        batch1.delete(doc(db, 'categories', removedCatId));
      }
    }

    // Initialize or refresh settings docs (settings rules allow overwrite with section + data + updatedAt)
    batch1.set(doc(db, 'settings', 'storefront'), {
      section: 'storefront',
      data: DEFAULT_STOREFRONT_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'settings', 'media'), {
      section: 'media',
      data: DEFAULT_MEDIA_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'settings', 'spinWin'), {
      section: 'spinWin',
      data: DEFAULT_SPIN_WIN_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    batch1.set(doc(db, 'settings', 'policies'), {
      section: 'policies',
      data: DEFAULT_POLICIES_SETTINGS,
      updatedAt: serverTimestamp(),
    });
    await batch1.commit();

    // Commit products in chunks of 45 (well below Firestore 500 batch limit)
    for (let i = 0; i < MASTER_PRODUCTS.length; i += 45) {
      const chunk = MASTER_PRODUCTS.slice(i, i + 45);
      const pBatch = writeBatch(db);
      for (const prod of chunk) {
        const prodRef = doc(db, 'products', prod.id);
        const sharedFields = {
          sku: prod.sku,
          serial: prod.serial ?? 999,
          name: prod.name,
          slug: prod.slug,
          categoryId: prod.categoryId,
          categoryName: prod.categoryName || '',
          categorySlug: prod.categorySlug,
          description: prod.description || '',
          shortDescription: prod.shortDescription || '',
          highlights: prod.highlights || [],
          specifications: prod.specifications || {},
          ingredients: prod.ingredients || '',
          origin: prod.origin || '',
          images: prod.images || {},
          videoUrl: prod.videoUrl || '',
          variants: prod.variants || [],
          status: prod.status,
          availability: prod.availability,
          isBestSeller: prod.isBestSeller,
          bestSellerBadgeText: prod.bestSellerBadgeText || '',
          seoTitle: prod.seoTitle || '',
          seoDescription: prod.seoDescription || '',
          updatedAt: serverTimestamp(),
        };
        if (existingProdIds.has(prod.id)) {
          pBatch.update(prodRef, sharedFields);
        } else {
          pBatch.set(prodRef, {
            id: prod.id,
            ...sharedFields,
            createdAt: serverTimestamp(),
          });
        }
      }
      await pBatch.commit();
    }

    // Delete discontinued products (Gift packs, Strawberry, Hibiscus, Rose Water) from Firestore if present
    const docsToDelete = existingProdsSnap.docs.filter((d) => {
      const data = d.data() as Partial<Product>;
      const sku = (data.sku || '').toUpperCase();
      return (
        REMOVED_PRODUCT_SKUS.has(sku) ||
        (data.categoryId ? REMOVED_CATEGORY_IDS.has(data.categoryId) : false)
      );
    });
    if (docsToDelete.length > 0) {
      const delBatch = writeBatch(db);
      for (const d of docsToDelete) {
        delBatch.delete(doc(db, 'products', d.id));
      }
      await delBatch.commit();
    }

    return {
      categoriesWritten: MASTER_CATEGORIES.length,
      productsWritten: MASTER_PRODUCTS.length,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products/master-sync');
  }
}

// Non-destructive sync of verified Dry Fruits & Nuts, Seeds, and Dates photography into Firestore
export async function syncVerifiedBatchImagesToFirestore(
  liveProducts: Product[],
  liveCategories: Category[],
  imageMapBySku: Record<string, Record<string, string>>,
  categoryCovers: Record<string, { imageUrl: string; iconUrl: string }>
): Promise<{ productsUpdated: number; categoriesUpdated: number }> {
  let productsUpdated = 0;
  let categoriesUpdated = 0;

  try {
    for (const [sku, slots] of Object.entries(imageMapBySku)) {
      const target =
        liveProducts.find((p) => p.sku.toUpperCase() === sku.toUpperCase()) ||
        MASTER_PRODUCTS.find((p) => p.sku.toUpperCase() === sku.toUpperCase());
      if (!target) continue;

      const mergedImages = { ...(target.images || {}), ...slots };
      const existingSnap = await getDoc(doc(db, 'products', target.id));
      await saveProduct({ ...target, images: mergedImages }, !existingSnap.exists());
      productsUpdated++;
    }

    for (const [catId, cover] of Object.entries(categoryCovers)) {
      const targetCat =
        liveCategories.find((c) => c.id === catId) ||
        MASTER_CATEGORIES.find((c) => c.id === catId);
      if (!targetCat) continue;

      const existingSnap = await getDoc(doc(db, 'categories', targetCat.id));
      await saveCategory(
        {
          ...targetCat,
          imageUrl: targetCat.imageUrl?.trim() ? targetCat.imageUrl : cover.imageUrl,
          iconUrl: targetCat.iconUrl?.trim() ? targetCat.iconUrl : cover.iconUrl,
        },
        !existingSnap.exists()
      );
      categoriesUpdated++;
    }

    return { productsUpdated, categoriesUpdated };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'products/verified-images-sync');
  }
}

// =============================================================================
// Reviews (Approved only for public, all for admin)
// =============================================================================

export async function fetchReviews(includeAll = false): Promise<Review[]> {
  const path = 'reviews';
  try {
    const colRef = collection(db, path);
    const q = includeAll ? query(colRef) : query(colRef, where('status', '==', 'approved'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Review, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function submitCustomerReview(input: {
  customerName: string;
  rating: number;
  comment: string;
  productId?: string;
  productSku?: string;
  productName?: string;
  userId?: string;
  status?: 'pending' | 'approved';
}): Promise<string> {
  const id = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `reviews/${id}`;
  try {
    const payload: Record<string, unknown> = {
      customerName: input.customerName.trim().slice(0, 100),
      rating: Math.max(1, Math.min(5, Math.round(input.rating))),
      comment: input.comment.trim().slice(0, 1500),
      status: input.status || 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (input.productId) payload.productId = input.productId;
    if (input.productSku) payload.productSku = input.productSku;
    if (input.productName) payload.productName = input.productName.slice(0, 180);
    if (input.userId) payload.userId = input.userId;

    await setDoc(doc(db, 'reviews', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function moderateReview(
  reviewId: string,
  status: 'pending' | 'approved' | 'rejected'
): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await updateDoc(doc(db, 'reviews', reviewId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteReview(reviewId: string): Promise<void> {
  const path = `reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'reviews', reviewId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// =============================================================================
// Orders
// =============================================================================

export async function createOrderRecord(
  order: Omit<Order, 'id' | 'createdAt' | 'updatedAt'>
): Promise<string> {
  const id = `ord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `orders/${id}`;
  try {
    const normalizedPaymentMethod = order.paymentMethod === 'cod' ? 'cod' : 'prepaid';
    const normalizedCodFee = normalizedPaymentMethod === 'cod' ? 100 : 0;

    const payload: Record<string, unknown> = {
      orderNumber: order.orderNumber.slice(0, 40),
      customerName: order.customerName.trim().slice(0, 120),
      mobile: order.mobile.trim().slice(0, 16),
      address: order.address.trim().slice(0, 500),
      city: order.city.trim().slice(0, 100),
      state: order.state.trim().slice(0, 100),
      pinCode: order.pinCode.trim().slice(0, 6),
      items: order.items.slice(0, 50),
      subtotal: Math.max(0, Number(order.subtotal) || 0),
      discountAmount: Math.max(0, Number(order.discountAmount) || 0),
      paymentMethod: normalizedPaymentMethod,
      codFee: normalizedCodFee,
      total: Math.max(normalizedCodFee, Number(order.total) || 0),
      hasPendingPricing: Boolean(order.hasPendingPricing),
      status: 'pending_whatsapp',
      channel: order.channel,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (order.userId) payload.userId = order.userId;
    if (order.couponCode) payload.couponCode = order.couponCode.slice(0, 50);

    await setDoc(doc(db, 'orders', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function fetchOrders(): Promise<Order[]> {
  const path = 'orders';
  try {
    const snap = await getDocs(query(collection(db, path), orderBy('createdAt', 'desc')));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function fetchUserOrders(userId: string): Promise<Order[]> {
  const path = 'orders';
  try {
    // Query strictly by userId (matches Firestore allow list rule without requiring a composite index)
    const snap = await getDocs(query(collection(db, path), where('userId', '==', userId)));
    const orders = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }));
    return orders.sort((a, b) => {
      const getMs = (val: unknown) => {
        if (!val) return 0;
        if (typeof val === 'object' && val !== null && 'seconds' in val) {
          return Number((val as { seconds: number }).seconds) * 1000;
        }
        const parsed = Date.parse(String(val));
        return Number.isNaN(parsed) ? 0 : parsed;
      };
      return getMs(b.createdAt) - getMs(a.createdAt);
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
  const path = `orders/${orderId}`;
  try {
    await updateDoc(doc(db, 'orders', orderId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// =============================================================================
// Price Verification Queue & Audit Trail (Admin Only)
// =============================================================================

export async function fetchPriceVerifications(): Promise<import('../types').PriceVerificationRecord[]> {
  const path = 'priceVerifications';
  try {
    const snap = await getDocs(collection(db, path));
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<import('../types').PriceVerificationRecord, 'id'>),
    }));
    return list.sort((a, b) => {
      const aSec = (a.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
      const bSec = (b.updatedAt as { seconds?: number } | undefined)?.seconds || 0;
      return bSec - aSec;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function savePriceVerification(
  record: Omit<import('../types').PriceVerificationRecord, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<string> {
  const id = record.id || `pv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `priceVerifications/${id}`;
  try {
    if (isNew) {
      const payload: Record<string, unknown> = {
        sku: record.sku.trim().toUpperCase().slice(0, 40),
        productName: record.productName.trim().slice(0, 180),
        variantLabel: (record.variantLabel || `${record.weight} Pack`).trim().slice(0, 120),
        weight: record.weight.trim().slice(0, 80),
        existingPrice: record.existingPrice ?? null,
        proposedPrice: record.proposedPrice ?? null,
        proposedMrp: record.proposedMrp ?? null,
        sourceName: record.sourceName.trim().slice(0, 200),
        sourceType: record.sourceType,
        status: record.status,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (record.productId) payload.productId = record.productId.slice(0, 128);
      if (record.sourcePreviewUrl) payload.sourcePreviewUrl = record.sourcePreviewUrl.slice(0, 1500);
      if (record.extractedRawText) payload.extractedRawText = record.extractedRawText.slice(0, 2000);
      if (record.conflictReason) payload.conflictReason = record.conflictReason.slice(0, 1000);
      if (typeof record.confidence === 'number') payload.confidence = record.confidence;
      if (record.reviewedBy) payload.reviewedBy = record.reviewedBy.slice(0, 200);
      await setDoc(doc(db, 'priceVerifications', id), payload);
    } else {
      const updatePayload: Record<string, unknown> = {
        sku: record.sku.trim().toUpperCase().slice(0, 40),
        productName: record.productName.trim().slice(0, 180),
        variantLabel: (record.variantLabel || `${record.weight} Pack`).trim().slice(0, 120),
        weight: record.weight.trim().slice(0, 80),
        existingPrice: record.existingPrice ?? null,
        proposedPrice: record.proposedPrice ?? null,
        proposedMrp: record.proposedMrp ?? null,
        conflictReason: (record.conflictReason || '').slice(0, 1000),
        status: record.status,
        reviewedBy: (record.reviewedBy || '').slice(0, 200),
        updatedAt: serverTimestamp(),
      };
      if (record.productId) updatePayload.productId = record.productId.slice(0, 128);
      await updateDoc(doc(db, 'priceVerifications', id), updatePayload);
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deletePriceVerification(id: string): Promise<void> {
  const path = `priceVerifications/${id}`;
  try {
    await deleteDoc(doc(db, 'priceVerifications', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function fetchPriceHistory(): Promise<import('../types').PriceHistoryEntry[]> {
  const path = 'priceHistory';
  try {
    const snap = await getDocs(collection(db, path));
    const list = snap.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<import('../types').PriceHistoryEntry, 'id'>),
    }));
    return list.sort((a, b) => {
      const aSec = (a.createdAt as { seconds?: number } | undefined)?.seconds || 0;
      const bSec = (b.createdAt as { seconds?: number } | undefined)?.seconds || 0;
      return bSec - aSec;
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function recordPriceHistoryEntry(
  entry: Omit<import('../types').PriceHistoryEntry, 'id' | 'createdAt'>
): Promise<string> {
  const id = `ph-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = `priceHistory/${id}`;
  try {
    const payload: Record<string, unknown> = {
      productId: entry.productId.slice(0, 128),
      sku: entry.sku.trim().toUpperCase().slice(0, 40),
      productName: entry.productName.trim().slice(0, 180),
      variantName: entry.variantName.trim().slice(0, 120),
      weight: entry.weight.trim().slice(0, 80),
      previousPrice: entry.previousPrice ?? null,
      newPrice: entry.newPrice ?? null,
      source: entry.source.trim().slice(0, 250),
      approvalStatus: entry.approvalStatus,
      adminEmail: entry.adminEmail.trim().slice(0, 200),
      createdAt: serverTimestamp(),
    };
    if (entry.notes) payload.notes = entry.notes.slice(0, 500);
    await setDoc(doc(db, 'priceHistory', id), payload);
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function approveAndPublishPriceVerification(params: {
  verification: import('../types').PriceVerificationRecord;
  product: Product;
  approvedPrice: number;
  approvedMrp?: number | null;
  weight: string;
  variantLabel: string;
  adminEmail: string;
}): Promise<void> {
  const { verification, product, approvedPrice, approvedMrp, weight, variantLabel, adminEmail } = params;
  const existingVariants = [...(product.variants || [])];
  const normalizedWeight = weight.trim().toLowerCase();
  const matchIdx = existingVariants.findIndex(
    (v) => v.weight.trim().toLowerCase() === normalizedWeight
  );

  let previousPrice: number | null = null;
  const priceToStore = approvedMrp && approvedMrp > approvedPrice ? approvedMrp : approvedPrice;
  const saleToStore = approvedMrp && approvedMrp > approvedPrice ? approvedPrice : null;

  if (matchIdx >= 0) {
    previousPrice = existingVariants[matchIdx].salePrice ?? existingVariants[matchIdx].price ?? null;
    existingVariants[matchIdx] = {
      ...existingVariants[matchIdx],
      name: variantLabel || existingVariants[matchIdx].name,
      weight: weight.trim(),
      price: priceToStore,
      salePrice: saleToStore,
      available: true,
    };
  } else {
    const cleanCode = weight.toUpperCase().replace(/[^A-Z0-9]+/g, '');
    const cleanedBase = existingVariants.filter(
      (v) => !(v.id === 'var-default' && v.price === null && v.weight === 'Standard')
    );
    cleanedBase.push({
      id: `var-${Date.now()}-${cleanCode.toLowerCase()}`,
      name: variantLabel || `${weight.trim()} Pack`,
      weight: weight.trim(),
      price: priceToStore,
      salePrice: saleToStore,
      variantSku: `${product.sku}-${cleanCode}`,
      inventory: null,
      available: true,
    });
    existingVariants.length = 0;
    existingVariants.push(...cleanedBase);
  }

  // Save updated product in Firestore (create if only in seed fallback, update if present)
  const prodSnap = await getDoc(doc(db, 'products', product.id));
  await saveProduct({ ...product, variants: existingVariants }, !prodSnap.exists());

  // Mark verification item as Published
  await savePriceVerification(
    {
      ...verification,
      productId: product.id,
      sku: product.sku,
      productName: product.name,
      weight: weight.trim(),
      variantLabel: variantLabel || `${weight.trim()} Pack`,
      existingPrice: previousPrice,
      proposedPrice: approvedPrice,
      proposedMrp: approvedMrp ?? null,
      status: 'Published',
      reviewedBy: adminEmail,
      conflictReason: '',
    },
    false
  );

  // Append immutable audit trail entry
  await recordPriceHistoryEntry({
    productId: product.id,
    sku: product.sku,
    productName: product.name,
    variantName: variantLabel || `${weight.trim()} Pack`,
    weight: weight.trim(),
    previousPrice,
    newPrice: approvedPrice,
    source: verification.sourceName,
    approvalStatus: 'Approved & Published',
    adminEmail,
    notes: `Verified and published via Price Verification Dashboard (record ${verification.id}).`,
  });
}

// =============================================================================
// Admin Coupons
// =============================================================================

export async function fetchCoupons(): Promise<Coupon[]> {
  const path = 'coupons';
  try {
    const snap = await getDocs(collection(db, path));
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, path);
  }
}

export async function saveCoupon(
  coupon: Omit<Coupon, 'createdAt' | 'updatedAt'>,
  isNew: boolean
): Promise<void> {
  const code = sanitizeSku(coupon.code);
  const id = coupon.id || `cpn-${code.toLowerCase()}`;
  const path = `coupons/${id}`;
  try {
    if (isNew) {
      await setDoc(doc(db, 'coupons', id), {
        code,
        discountPercent: Math.max(0, Math.min(20, Number(coupon.discountPercent) || 0)),
        minOrderAmount: Math.max(0, Number(coupon.minOrderAmount) || 0),
        maxUses: Math.max(1, Number(coupon.maxUses) || 100),
        usedCount: 0,
        active: Boolean(coupon.active),
        expiresAt: coupon.expiresAt || '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'coupons', id), {
        discountPercent: Math.max(0, Math.min(20, Number(coupon.discountPercent) || 0)),
        minOrderAmount: Math.max(0, Number(coupon.minOrderAmount) || 0),
        maxUses: Math.max(1, Number(coupon.maxUses) || 100),
        usedCount: Math.max(0, Number(coupon.usedCount) || 0),
        active: Boolean(coupon.active),
        expiresAt: coupon.expiresAt || '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteCoupon(couponId: string): Promise<void> {
  const path = `coupons/${couponId}`;
  try {
    await deleteDoc(doc(db, 'coupons', couponId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

// =============================================================================
// User Private Cart & Wishlist Persistence
// =============================================================================

export async function loadUserPrivateState(userId: string): Promise<{
  wishlistIds: string[];
  cartItems: unknown[];
} | null> {
  const path = `users/${userId}/private/shopper`;
  try {
    const snap = await getDoc(doc(db, 'users', userId, 'private', 'shopper'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      wishlistIds: Array.isArray(d.wishlistIds) ? d.wishlistIds : [],
      cartItems: Array.isArray(d.cartItems) ? d.cartItems : [],
    };
  } catch {
    return null;
  }
}

export async function saveUserPrivateState(
  userId: string,
  wishlistIds: string[],
  cartItems: unknown[]
): Promise<void> {
  const path = `users/${userId}/private/shopper`;
  try {
    await setDoc(doc(db, 'users', userId, 'private', 'shopper'), {
      userId,
      wishlistIds: wishlistIds.slice(0, 100),
      cartItems: cartItems.slice(0, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
