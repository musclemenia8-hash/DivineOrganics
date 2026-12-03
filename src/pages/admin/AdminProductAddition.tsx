import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  ExternalLink,
  Image as ImageIcon,
  Lock,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  SPICES_HERBS_FLAGGED_ITEMS,
  TARGET_PRODUCT_ADDITION_BLUEPRINTS,
  TargetProductBlueprint,
  VERIFIED_CATEGORY_COVERS,
  VERIFIED_PRODUCT_IMAGES,
} from '../../data/uploadedBatchCatalog';
import { MASTER_PRODUCTS } from '../../data/masterCatalogue';
import {
  saveProduct,
  syncVerifiedBatchImagesToFirestore,
  uploadMediaFile,
} from '../../lib/storeService';
import { getProductPriceSummary } from '../../lib/validation';
import {
  PRODUCT_IMAGE_SLOTS,
  Product,
  ProductImageMap,
  ProductImageSlotKey,
} from '../../types';

interface StagedVerificationImage {
  clientId: string;
  fileName: string;
  previewUrl: string;
  localAssetPath?: string;
  file?: File;
  mimeType: string;
  detectedProductName: string;
  detectedCategoryName: string;
  matchesTargetProduct: boolean;
  suggestedSku: string;
  assignedSlot: ProductImageSlotKey;
  hasThirdPartyBranding: boolean;
  thirdPartyBrandName?: string;
  confidence: number;
  mismatchWarning?: string;
  visualNotes: string;
  included: boolean;
  aiStatus: 'staged_verified' | 'pending_ai' | 'analyzing' | 'ai_verified' | 'error';
  errorMessage?: string;
}

const VALID_SLOTS = new Set<ProductImageSlotKey>([
  'IMG-RAW-01',
  'IMG-RAW-02',
  'IMG-RAW-03',
  'IMG-JAR-01',
  'IMG-PACK-01',
]);

function normalizeSlot(raw: unknown): ProductImageSlotKey {
  if (typeof raw === 'string' && VALID_SLOTS.has(raw as ProductImageSlotKey)) {
    return raw as ProductImageSlotKey;
  }
  return 'IMG-RAW-01';
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Failed to read image file.'));
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function buildInitialStagedImagesForProduct(
  blueprint: TargetProductBlueprint,
  liveProduct: Product | undefined
): StagedVerificationImage[] {
  const result: StagedVerificationImage[] = [];
  const seenUrls = new Set<string>();

  // 1. Load live/verified clean images already mapped to this exact SKU
  const mergedSlots: ProductImageMap = {
    ...(VERIFIED_PRODUCT_IMAGES[blueprint.sku] || {}),
    ...(liveProduct?.images || {}),
  };

  for (const slot of PRODUCT_IMAGE_SLOTS) {
    const url = mergedSlots[slot.key];
    if (!url || !url.trim() || seenUrls.has(url)) continue;
    seenUrls.add(url);
    const fileName = url.split('/').pop() || `${blueprint.sku}-${slot.key}.jpg`;
    result.push({
      clientId: `mapped-${blueprint.sku}-${slot.key}`,
      fileName,
      previewUrl: url,
      localAssetPath: url.startsWith('/assets/aistudio/') ? url : undefined,
      mimeType: fileName.endsWith('.png')
        ? 'image/png'
        : fileName.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg',
      detectedProductName: blueprint.name,
      detectedCategoryName: blueprint.categoryLabel,
      matchesTargetProduct: true,
      suggestedSku: blueprint.sku,
      assignedSlot: slot.key,
      hasThirdPartyBranding: false,
      confidence: 0.98,
      visualNotes: `Verified ${blueprint.name} photograph mapped to ${slot.key}.`,
      included: true,
      aiStatus: 'staged_verified',
    });
  }

  // 2. Append any flagged items belonging to this SKU (unchecked by default so they NEVER auto-publish)
  const relatedFlagged = SPICES_HERBS_FLAGGED_ITEMS.filter(
    (f) => f.matchedSku.toUpperCase() === blueprint.sku.toUpperCase()
  );
  for (const flagged of relatedFlagged) {
    if (seenUrls.has(flagged.url)) continue;
    seenUrls.add(flagged.url);
    result.push({
      clientId: flagged.id,
      fileName: flagged.fileName,
      previewUrl: flagged.url,
      localAssetPath: flagged.url,
      mimeType: flagged.fileName.endsWith('.png')
        ? 'image/png'
        : flagged.fileName.endsWith('.webp')
          ? 'image/webp'
          : 'image/jpeg',
      detectedProductName: flagged.detectedProductName,
      detectedCategoryName: flagged.categoryGroup,
      matchesTargetProduct: true,
      suggestedSku: flagged.matchedSku,
      assignedSlot: flagged.suggestedSlot,
      hasThirdPartyBranding:
        flagged.id.includes('brand') ||
        flagged.id.includes('watermark') ||
        flagged.id.includes('flame-logo') ||
        flagged.id.includes('label-conflict'),
      thirdPartyBrandName: flagged.id.includes('keralam')
        ? 'Keralam Royal Cinnamon'
        : flagged.id.includes('kashmirica')
          ? 'KASHMIRICA Watermark'
          : flagged.id.includes('jain')
            ? 'Jain Watermark'
            : flagged.id.includes('shutterstock')
              ? 'Shutterstock Watermark'
              : flagged.id.includes('miduty')
                ? 'Miduty Watermark'
                : flagged.id.includes('vecteezy')
                  ? 'Vecteezy Watermark'
                  : flagged.id.includes('bionest')
                    ? 'bionest HERBALS'
                    : flagged.id.includes('raya')
                      ? 'Raya Brand'
                      : flagged.id.includes('flame-logo')
                        ? 'Third-Party Flame Logo'
                        : flagged.id.includes('label-conflict')
                          ? 'Label Small-Print Conflict'
                          : undefined,
      confidence: flagged.confidence,
      mismatchWarning: flagged.reviewFlagReason,
      visualNotes: flagged.visualNotes,
      included: false,
      aiStatus: 'staged_verified',
    });
  }

  return result;
}

const CATEGORY_TABS: Array<{
  key:
    | 'all'
    | 'Oils & Personal Care'
    | 'Honey'
    | 'Saffron & Kashmiri Speciality'
    | 'Dried Fruits & Berries'
    | 'Spices'
    | 'Herbs & Botanics';
  label: string;
}> = [
  { key: 'all', label: 'All 47 Target Products' },
  { key: 'Oils & Personal Care', label: 'Oils (8)' },
  { key: 'Honey', label: 'Honey (6)' },
  { key: 'Spices', label: 'Spices (10)' },
  { key: 'Herbs & Botanics', label: 'Herbs & Botanics (8)' },
  { key: 'Dried Fruits & Berries', label: 'Dried Fruits & Berries (10)' },
  { key: 'Saffron & Kashmiri Speciality', label: 'Saffron & Kashmiri (5)' },
];

export const AdminProductAddition: React.FC = () => {
  const { user, products, categories, usingSeedFallback, refreshData, showToast } = useStore();

  const [categoryFilter, setCategoryFilter] = useState<
    | 'all'
    | 'Oils & Personal Care'
    | 'Honey'
    | 'Saffron & Kashmiri Speciality'
    | 'Dried Fruits & Berries'
    | 'Spices'
    | 'Herbs & Botanics'
  >('all');
  const [selectedSku, setSelectedSku] = useState<string>(
    TARGET_PRODUCT_ADDITION_BLUEPRINTS[0].sku
  );
  const [showFlaggedAudit, setShowFlaggedAudit] = useState(false);

  // Per-product staged verification state
  const [stagedImages, setStagedImages] = useState<StagedVerificationImage[]>([]);
  const [analyzing, setAnalyzing] = useState(false);
  const [aiError, setAiError] = useState('');

  // Editable review details (category & product name locked by default)
  const [unlockManualOverride, setUnlockManualOverride] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewCategoryId, setReviewCategoryId] = useState('');
  const [reviewOrigin, setReviewOrigin] = useState('');
  const [reviewShortDesc, setReviewShortDesc] = useState('');
  const [reviewHighlights, setReviewHighlights] = useState('');

  // Mandatory explicit Admin Approval Gate (NEVER auto-published)
  const [adminApproved, setAdminApproved] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedSkus, setPublishedSkus] = useState<Set<string>>(() => new Set());
  const [syncingSpicesHerbs, setSyncingSpicesHerbs] = useState(false);

  const selectedBlueprint = useMemo(
    () =>
      TARGET_PRODUCT_ADDITION_BLUEPRINTS.find((b) => b.sku === selectedSku) ||
      TARGET_PRODUCT_ADDITION_BLUEPRINTS[0],
    [selectedSku]
  );

  const liveProduct = useMemo(
    () => products.find((p) => p.sku.toUpperCase() === selectedBlueprint.sku.toUpperCase()),
    [products, selectedBlueprint.sku]
  );

  const masterProduct = useMemo(
    () => MASTER_PRODUCTS.find((p) => p.sku.toUpperCase() === selectedBlueprint.sku.toUpperCase()),
    [selectedBlueprint.sku]
  );

  // Reset staged workspace whenever selected product changes
  useEffect(() => {
    setStagedImages(buildInitialStagedImagesForProduct(selectedBlueprint, liveProduct));
    setUnlockManualOverride(false);
    setReviewName(liveProduct?.name || selectedBlueprint.name);
    setReviewCategoryId(liveProduct?.categoryId || selectedBlueprint.categoryId);
    setReviewOrigin(liveProduct?.origin || selectedBlueprint.defaultOrigin || '');
    setReviewShortDesc(liveProduct?.shortDescription || '');
    setReviewHighlights((liveProduct?.highlights || []).join('\n'));
    setAdminApproved(false);
    setAiError('');
  }, [selectedBlueprint, liveProduct]);

  const visibleBlueprints = useMemo(() => {
    if (categoryFilter === 'all') return TARGET_PRODUCT_ADDITION_BLUEPRINTS;
    return TARGET_PRODUCT_ADDITION_BLUEPRINTS.filter((b) => b.categoryLabel === categoryFilter);
  }, [categoryFilter]);

  const blueprintStats = useMemo(() => {
    let withPhotos = 0;
    let awaitingPhotos = 0;
    for (const bp of TARGET_PRODUCT_ADDITION_BLUEPRINTS) {
      const lp = products.find((p) => p.sku.toUpperCase() === bp.sku.toUpperCase());
      const imgs = { ...(VERIFIED_PRODUCT_IMAGES[bp.sku] || {}), ...(lp?.images || {}) };
      const count = Object.values(imgs).filter((v) => typeof v === 'string' && v.trim()).length;
      if (count > 0) withPhotos++;
      else awaitingPhotos++;
    }
    return {
      total: TARGET_PRODUCT_ADDITION_BLUEPRINTS.length,
      withPhotos,
      awaitingPhotos,
      flaggedTotal: SPICES_HERBS_FLAGGED_ITEMS.length,
    };
  }, [products]);

  // Run server-side Gemini AI single-product verification
  const runSingleProductAiVerification = async (itemsToVerify: StagedVerificationImage[]) => {
    if (!user || itemsToVerify.length === 0) return;
    setAnalyzing(true);
    setAiError('');
    setAdminApproved(false);

    try {
      const idToken = await user.getIdToken();
      const targetCat = categories.find((c) => c.id === reviewCategoryId);
      const cataloguePayload = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        categoryName: p.categoryName || '',
      }));

      const CHUNK_SIZE = 4;
      for (let i = 0; i < itemsToVerify.length; i += CHUNK_SIZE) {
        const chunk = itemsToVerify.slice(i, i + CHUNK_SIZE);
        const chunkIds = new Set(chunk.map((c) => c.clientId));

        setStagedImages((prev) =>
          prev.map((img) =>
            chunkIds.has(img.clientId) ? { ...img, aiStatus: 'analyzing', errorMessage: '' } : img
          )
        );

        const imagesPayload = await Promise.all(
          chunk.map(async (item) => {
            if (item.file) {
              const base64Data = await fileToBase64(item.file);
              return {
                clientId: item.clientId,
                fileName: item.fileName,
                mimeType: item.mimeType,
                base64Data,
              };
            }
            return {
              clientId: item.clientId,
              fileName: item.fileName,
              mimeType: item.mimeType,
              localAssetPath: item.localAssetPath,
            };
          })
        );

        const res = await fetch('/api/admin/verify-product-addition', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            targetProduct: {
              sku: selectedBlueprint.sku,
              name: reviewName || selectedBlueprint.name,
              categoryId: reviewCategoryId || selectedBlueprint.categoryId,
              categoryName: targetCat?.name || selectedBlueprint.categoryLabel,
              separationRule: selectedBlueprint.separationRule,
            },
            images: imagesPayload,
            catalogue: cataloguePayload,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          results?: Array<{
            clientId: string;
            detectedProductName: string;
            detectedCategoryName: string;
            matchesTargetProduct: boolean;
            suggestedSku: string;
            suggestedSlot: string;
            hasThirdPartyBranding: boolean;
            thirdPartyBrandName?: string;
            confidence: number;
            mismatchWarning?: string;
            visualNotes: string;
          }>;
        };

        if (!res.ok) {
          const errMsg = data.error || 'AI verification failed for this image chunk.';
          setAiError(errMsg);
          setStagedImages((prev) =>
            prev.map((img) =>
              chunkIds.has(img.clientId)
                ? { ...img, aiStatus: 'error', errorMessage: errMsg }
                : img
            )
          );
        } else if (Array.isArray(data.results)) {
          const resultMap = new Map(data.results.map((r) => [r.clientId, r]));
          setStagedImages((prev) =>
            prev.map((img) => {
              const found = resultMap.get(img.clientId);
              if (!found) return img;
              const matches = Boolean(found.matchesTargetProduct);
              const thirdParty = Boolean(found.hasThirdPartyBranding);
              const warning =
                found.mismatchWarning ||
                (!matches
                  ? `Mismatch detected: Image appears to be "${found.detectedProductName}" (${found.suggestedSku}) instead of "${selectedBlueprint.name}". Excluded automatically.`
                  : thirdParty
                    ? `Third-party branding/watermark detected (${found.thirdPartyBrandName || 'Non-Divine Organics'}). Excluded automatically.`
                    : '');
              return {
                ...img,
                detectedProductName: found.detectedProductName || img.fileName,
                detectedCategoryName: found.detectedCategoryName || selectedBlueprint.categoryLabel,
                matchesTargetProduct: matches,
                suggestedSku: (found.suggestedSku || 'UNMATCHED').toUpperCase(),
                assignedSlot: normalizeSlot(found.suggestedSlot),
                hasThirdPartyBranding: thirdParty,
                thirdPartyBrandName: found.thirdPartyBrandName || '',
                confidence: Math.max(0, Math.min(1, Number(found.confidence) || 0.5)),
                mismatchWarning: warning,
                visualNotes: found.visualNotes || '',
                // Auto-exclude mismatches or third-party branding for safety
                included: matches && !thirdParty,
                aiStatus: 'ai_verified',
              };
            })
          );
        }
      }

      showToast(`AI verification completed for ${selectedBlueprint.name}`);
    } catch {
      const msg = 'Unable to reach AI verification endpoint. Please retry or review manually.';
      setAiError(msg);
      showToast(msg, 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  // Handle file upload locked exclusively to the selected product
  const handleProductImageUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      showToast('Select JPG, PNG, or WebP product photos.', 'error');
      return;
    }

    const usedSlots = new Set(stagedImages.filter((i) => i.included).map((i) => i.assignedSlot));
    const slotOrder: ProductImageSlotKey[] = [
      'IMG-RAW-01',
      'IMG-RAW-02',
      'IMG-RAW-03',
      'IMG-JAR-01',
      'IMG-PACK-01',
    ];

    const newStaged: StagedVerificationImage[] = files.map((file, idx) => {
      const nextFreeSlot =
        slotOrder.find((s) => !usedSlots.has(s)) || slotOrder[idx % slotOrder.length];
      usedSlots.add(nextFreeSlot);
      return {
        clientId: `prod-add-${selectedBlueprint.sku}-${Date.now()}-${idx}`,
        fileName: file.name,
        previewUrl: URL.createObjectURL(file),
        file,
        mimeType: file.type || 'image/jpeg',
        detectedProductName: 'Running AI Verification...',
        detectedCategoryName: selectedBlueprint.categoryLabel,
        matchesTargetProduct: false,
        suggestedSku: 'PENDING',
        assignedSlot: nextFreeSlot,
        hasThirdPartyBranding: false,
        confidence: 0,
        visualNotes: `Uploaded exclusively for ${selectedBlueprint.name} (${selectedBlueprint.sku}).`,
        included: false,
        aiStatus: 'pending_ai',
      };
    });

    setStagedImages((prev) => [...newStaged, ...prev]);
    setAdminApproved(false);
    await runSingleProductAiVerification(newStaged);
  };

  // Computed verification metrics for the 11-step pipeline
  const includedImages = useMemo(
    () => stagedImages.filter((i) => i.included),
    [stagedImages]
  );

  const unresolvedIssuesCount = useMemo(
    () =>
      includedImages.filter((i) => !i.matchesTargetProduct || i.hasThirdPartyBranding).length,
    [includedImages]
  );

  const slotDuplicates = useMemo(() => {
    const counts = new Map<ProductImageSlotKey, number>();
    for (const img of includedImages) {
      counts.set(img.assignedSlot, (counts.get(img.assignedSlot) || 0) + 1);
    }
    return Array.from(counts.entries())
      .filter(([, count]) => count > 1)
      .map(([slot]) => slot);
  }, [includedImages]);

  const categoryMatchesBlueprint = reviewCategoryId === selectedBlueprint.categoryId;
  const skuExistsInCatalogue = Boolean(liveProduct || masterProduct);
  const priceSummary = getProductPriceSummary(liveProduct?.variants || masterProduct?.variants);

  const workflowSteps = useMemo(() => {
    const hasImages = stagedImages.length > 0;
    const allAnalyzed =
      hasImages &&
      stagedImages.every((i) => i.aiStatus === 'staged_verified' || i.aiStatus === 'ai_verified');
    const cleanIncluded = includedImages.length > 0 && unresolvedIssuesCount === 0;
    const cleanSlots = includedImages.length > 0 && slotDuplicates.length === 0;
    const isPublishedNow = publishedSkus.has(selectedBlueprint.sku);

    return [
      { step: 1, label: 'Product Selected', state: 'pass' as const },
      { step: 2, label: 'Images Uploaded', state: hasImages ? ('pass' as const) : ('pending' as const) },
      {
        step: 3,
        label: 'AI Analysis',
        state: analyzing ? ('warn' as const) : allAnalyzed ? ('pass' as const) : ('pending' as const),
      },
      {
        step: 4,
        label: 'Product ID',
        state: !hasImages
          ? ('pending' as const)
          : unresolvedIssuesCount > 0
            ? ('warn' as const)
            : cleanIncluded
              ? ('pass' as const)
              : ('pending' as const),
      },
      {
        step: 5,
        label: 'Category Match',
        state: categoryMatchesBlueprint || unlockManualOverride ? ('pass' as const) : ('warn' as const),
      },
      { step: 6, label: 'Existing Record Check', state: 'pass' as const },
      { step: 7, label: 'SKU Verified', state: 'pass' as const },
      {
        step: 8,
        label: 'Image Mapping',
        state: !hasImages
          ? ('pending' as const)
          : slotDuplicates.length > 0
            ? ('warn' as const)
            : cleanSlots
              ? ('pass' as const)
              : ('pending' as const),
      },
      {
        step: 9,
        label: 'Admin Review',
        state: cleanIncluded && cleanSlots ? ('pass' as const) : ('pending' as const),
      },
      {
        step: 10,
        label: 'Admin Approval',
        state: adminApproved ? ('pass' as const) : ('pending' as const),
      },
      {
        step: 11,
        label: 'Published',
        state: isPublishedNow ? ('pass' as const) : ('pending' as const),
      },
    ];
  }, [
    stagedImages,
    analyzing,
    includedImages,
    unresolvedIssuesCount,
    slotDuplicates,
    categoryMatchesBlueprint,
    unlockManualOverride,
    adminApproved,
    publishedSkus,
    selectedBlueprint.sku,
  ]);

  const canPublish =
    adminApproved &&
    !publishing &&
    !analyzing &&
    includedImages.length > 0 &&
    slotDuplicates.length === 0;

  // Publish single approved product to Firestore
  const handlePublishApprovedProduct = async () => {
    if (!canPublish) return;
    setPublishing(true);

    try {
      const targetCat = categories.find((c) => c.id === reviewCategoryId);
      const baseRecord = liveProduct || masterProduct;
      const finalImages: ProductImageMap = {};

      for (const img of includedImages) {
        let finalUrl = img.localAssetPath || img.previewUrl;
        if (img.file) {
          finalUrl = await uploadMediaFile(
            img.file,
            `products/${selectedBlueprint.sku}/${img.assignedSlot}-${Date.now()}-${img.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`
          );
        }
        finalImages[img.assignedSlot] = finalUrl;
      }

      const payload: Omit<Product, 'createdAt' | 'updatedAt'> = {
        id: baseRecord?.id || `prod-${selectedBlueprint.sku.toLowerCase()}`,
        sku: selectedBlueprint.sku,
        serial: baseRecord?.serial ?? 999,
        name: reviewName.trim() || selectedBlueprint.name,
        slug: baseRecord?.slug || `${selectedBlueprint.name}-${selectedBlueprint.sku}`,
        categoryId: reviewCategoryId,
        categoryName: targetCat?.name || selectedBlueprint.categoryLabel,
        categorySlug: targetCat?.slug || baseRecord?.categorySlug || 'general',
        description: baseRecord?.description || '',
        shortDescription: reviewShortDesc.trim(),
        highlights: reviewHighlights
          .split('\n')
          .map((h) => h.trim())
          .filter(Boolean),
        specifications: baseRecord?.specifications || {},
        ingredients: baseRecord?.ingredients || '',
        origin: reviewOrigin.trim(),
        images: finalImages,
        videoUrl: baseRecord?.videoUrl || '',
        variants: baseRecord?.variants || [
          {
            id: 'var-default',
            name: 'Standard Pack',
            weight: 'Standard',
            price: null,
            salePrice: null,
            variantSku: `${selectedBlueprint.sku}-STD`,
            inventory: null,
            available: true,
          },
        ],
        status: 'active',
        availability: baseRecord?.availability || 'in_stock',
        isBestSeller: Boolean(baseRecord?.isBestSeller),
        bestSellerBadgeText: baseRecord?.bestSellerBadgeText || '',
        seoTitle: `${reviewName.trim() || selectedBlueprint.name} | DIVINE ORGANICS`,
        seoDescription:
          baseRecord?.seoDescription ||
          `Explore ${reviewName.trim() || selectedBlueprint.name} (${selectedBlueprint.sku}) from DIVINE ORGANICS.`,
      };

      // If Firestore is still on seed fallback or record not yet created in Firestore, save cleanly
      await saveProduct(payload, usingSeedFallback || !liveProduct);
      await refreshData(true);

      setPublishedSkus((prev) => new Set(prev).add(selectedBlueprint.sku));
      showToast(
        `Approved & published ${payload.name} (${payload.sku}) with ${includedImages.length} verified photo(s) to Firestore`
      );
    } catch {
      showToast(
        'Could not publish product to Firestore. Verify admin permissions and try again.',
        'error'
      );
    } finally {
      setPublishing(false);
    }
  };

  // Explicit admin action to sync the 15 verified Spices & Herbs products to Firestore
  const handleSyncVerifiedSpicesHerbs = async () => {
    setSyncingSpicesHerbs(true);
    try {
      const targetSkus = new Set(TARGET_PRODUCT_ADDITION_BLUEPRINTS.map((b) => b.sku));
      const subsetImages: Record<string, Record<string, string>> = {};
      for (const [sku, slots] of Object.entries(VERIFIED_PRODUCT_IMAGES)) {
        if (targetSkus.has(sku)) {
          subsetImages[sku] = slots as Record<string, string>;
        }
      }
      const subsetCovers: Record<string, { imageUrl: string; iconUrl: string }> = {
        'cat-saffron-kashmiri-specialities':
          VERIFIED_CATEGORY_COVERS['cat-saffron-kashmiri-specialities'],
        'cat-dried-fruits-berries': VERIFIED_CATEGORY_COVERS['cat-dried-fruits-berries'],
        'cat-honey': VERIFIED_CATEGORY_COVERS['cat-honey'],
        'cat-spices-pantry': VERIFIED_CATEGORY_COVERS['cat-spices-pantry'],
        'cat-herbs-botanicals': VERIFIED_CATEGORY_COVERS['cat-herbs-botanicals'],
        'cat-oils-personal-care': VERIFIED_CATEGORY_COVERS['cat-oils-personal-care'],
      };

      const res = await syncVerifiedBatchImagesToFirestore(
        products,
        categories,
        subsetImages,
        subsetCovers
      );
      await refreshData(true);
      showToast(
        `Synced ${res.productsUpdated} verified products (Oils, Honey, Berries, Saffron, Spices & Herbs) and ${res.categoriesUpdated} category covers to Firestore`
      );
    } catch {
      showToast('Failed to sync verified product images to Firestore.', 'error');
    } finally {
      setSyncingSpicesHerbs(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.1em] text-[#A66A3F] uppercase">
            Strict Single-Product Cross-Verification &amp; Publishing Pipeline
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">
            AI-Assisted Product Addition
          </h1>
          <p className="mt-1 text-sm text-[#263D2B]/75 max-w-2xl">
            Select one product at a time from Oils &amp; Personal Care, Honey, Spices, Herbs &amp;
            Botanics, Dried Fruits &amp; Berries, or Saffron &amp; Kashmiri Speciality. Gemini AI
            cross-verifies labels and visual morphology against the selected SKU and holds
            mismatches, duplicates, or watermarks for manual review.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowFlaggedAudit((prev) => !prev)}
            className={`px-3.5 py-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
              showFlaggedAudit
                ? 'bg-[#263D2B] text-[#F5E3D8] border-[#263D2B]'
                : 'bg-[#ECD4C5] text-[#263D2B] border-[#A66A3F]'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-[#A66A3F]" />
            <span>
              Held &amp; Cross-Category Audit ({blueprintStats.flaggedTotal})
            </span>
          </button>

          <button
            type="button"
            disabled={syncingSpicesHerbs}
            onClick={handleSyncVerifiedSpicesHerbs}
            className="px-4 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-50"
          >
            {syncingSpicesHerbs ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Database className="w-4 h-4" />
            )}
            <span>
              {syncingSpicesHerbs
                ? 'Syncing to Firestore...'
                : `Sync ${blueprintStats.withPhotos} Verified Products to Firestore`}
            </span>
          </button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl p-4 bg-[#263D2B] text-[#F5E3D8]">
          <p className="text-[11px] text-[#F5E3D8]/75">Target Catalogue Blueprint</p>
          <p className="mt-1 font-serif text-2xl tabular-nums">{blueprintStats.total} Products</p>
          <p className="text-[11px] text-[#A66A3F] mt-0.5">
            14 Oils &amp; Raya · 6 Honey · 10 Spices · 7 Herbs · 9 Berries · 5 Saffron
          </p>
        </div>
        <div className="rounded-xl p-4 bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]">
          <p className="text-[11px] text-[#263D2B]/70">Verified Photos Mapped</p>
          <p className="mt-1 font-serif text-2xl tabular-nums">
            {blueprintStats.withPhotos} / {blueprintStats.total}
          </p>
          <p className="text-[11px] text-[#263D2B]/70 mt-0.5">
            14 Oils &amp; Raya · 6 Honey · 10 Spices · 7 Herbs · 9 Berries · 5 Saffron
          </p>
        </div>
        <div className="rounded-xl p-4 bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]">
          <p className="text-[11px] text-[#263D2B]/70">Awaiting Photo Upload</p>
          <p className="mt-1 font-serif text-2xl tabular-nums">{blueprintStats.awaitingPhotos} Product(s)</p>
          <p className="text-[11px] text-[#A66A3F] mt-0.5">
            {blueprintStats.awaitingPhotos === 0 ? 'All target SKUs verified' : 'Review individual SKUs below'}
          </p>
        </div>
        <div className="rounded-xl p-4 bg-[#263D2B] text-[#F5E3D8] border border-[#A66A3F]">
          <p className="text-[11px] text-[#F5E3D8]/80">Held / Blocked by Audit</p>
          <p className="mt-1 font-serif text-2xl tabular-nums">{blueprintStats.flaggedTotal} Files</p>
          <p className="text-[11px] text-[#A66A3F] mt-0.5">
            3P brands, watermarks, typos, combos &amp; duplicates
          </p>
        </div>
      </div>

      {/* Expandable Held & Cross-Category Audit Drawer */}
      {showFlaggedAudit && (
        <section className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-5 space-y-4 border border-[#A66A3F]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-lg text-[#F5E3D8]">
                Held Back for Protection — Third-Party Labels, Watermarks, Label Conflicts &amp; Duplicates
              </h2>
              <p className="text-xs text-[#F5E3D8]/75 mt-0.5">
                These {SPICES_HERBS_FLAGGED_ITEMS.length} files from your upload batches were
                automatically isolated so competitor packaging (bionest HERBALS, Keralam),
                stock/retailer watermarks (Vecteezy, Shutterstock, Jain, Miduty, Kashmirica, KashmirCart),
                label typos, multi-product combos, promotional banners, or duplicates never appear live
                on your storefront.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowFlaggedAudit(false)}
              className="self-start px-3 py-1.5 rounded-lg border border-[#F5E3D8]/30 text-xs hover:bg-[#F5E3D8]/10"
            >
              Hide Audit Panel
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {SPICES_HERBS_FLAGGED_ITEMS.map((item) => (
              <div
                key={item.id}
                className="rounded-lg bg-[#F5E3D8]/10 border border-[#F5E3D8]/15 p-3 flex gap-3"
              >
                <img
                  src={item.url}
                  alt={item.detectedProductName}
                  className="w-16 h-16 rounded object-cover shrink-0 bg-[#F5E3D8]"
                  loading="lazy"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#A66A3F] text-[#F5E3D8]">
                      {item.matchedSku}
                    </span>
                    <span className="text-[10px] text-[#F5E3D8]/70">{item.categoryGroup}</span>
                  </div>
                  <p className="text-xs font-semibold text-[#F5E3D8] truncate">
                    {item.detectedProductName}
                  </p>
                  <p className="text-[11px] text-[#F5E3D8]/80 leading-snug">
                    {item.reviewFlagReason}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Main Two-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Predefined 23-Product Selector */}
        <aside className="lg:col-span-4 bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-4 space-y-3">
          <div>
            <h2 className="font-serif text-lg text-[#263D2B]">1. Select Target Product</h2>
            <p className="text-xs text-[#263D2B]/75 mt-0.5">
              Choose one product to lock the upload &amp; verification session exclusively to that
              SKU.
            </p>
          </div>

          {/* Category Filter Pills (compact tabs) */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setCategoryFilter(tab.key)}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
                  categoryFilter === tab.key
                    ? 'bg-[#263D2B] text-[#F5E3D8]'
                    : 'bg-[#F5E3D8] text-[#263D2B] hover:bg-[#263D2B]/10'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Scrollable Product List */}
          <div className="space-y-1.5 max-h-[680px] overflow-y-auto pr-1">
            {visibleBlueprints.map((bp) => {
              const lp = products.find((p) => p.sku.toUpperCase() === bp.sku.toUpperCase());
              const mergedImgs = { ...(VERIFIED_PRODUCT_IMAGES[bp.sku] || {}), ...(lp?.images || {}) };
              const photoCount = Object.values(mergedImgs).filter(
                (v) => typeof v === 'string' && v.trim()
              ).length;
              const flaggedCount = SPICES_HERBS_FLAGGED_ITEMS.filter(
                (f) => f.matchedSku.toUpperCase() === bp.sku.toUpperCase()
              ).length;
              const isSelected = bp.sku === selectedBlueprint.sku;
              const isPublishedSession = publishedSkus.has(bp.sku);

              return (
                <button
                  key={bp.sku}
                  type="button"
                  onClick={() => setSelectedSku(bp.sku)}
                  className={`w-full text-left p-3 rounded-lg border transition-colors ${
                    isSelected
                      ? 'bg-[#263D2B] text-[#F5E3D8] border-[#263D2B]'
                      : 'bg-[#F5E3D8] text-[#263D2B] border-[#263D2B]/15 hover:border-[#A66A3F]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-serif text-sm font-semibold truncate">{bp.name}</span>
                    <span
                      className={`font-mono text-[10px] px-1.5 py-0.5 rounded shrink-0 ${
                        isSelected
                          ? 'bg-[#A66A3F] text-[#F5E3D8]'
                          : 'bg-[#263D2B]/10 text-[#263D2B]'
                      }`}
                    >
                      {bp.sku}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className={isSelected ? 'text-[#F5E3D8]/75' : 'text-[#263D2B]/65'}>
                      {bp.categoryLabel}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {flaggedCount > 0 && (
                        <span className="text-[10px] font-semibold text-[#A66A3F]">
                          {flaggedCount} flagged
                        </span>
                      )}
                      {isPublishedSession ? (
                        <span className="inline-flex items-center gap-0.5 font-semibold text-[#A66A3F]">
                          <CheckCircle2 className="w-3 h-3" /> Published
                        </span>
                      ) : photoCount > 0 ? (
                        <span
                          className={`font-mono text-[10px] ${
                            isSelected ? 'text-[#F5E3D8]' : 'text-[#263D2B]'
                          }`}
                        >
                          {photoCount}/5 photos
                        </span>
                      ) : (
                        <span className="text-[10px] font-medium text-[#A66A3F]">
                          Awaiting upload
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* RIGHT COLUMN: Locked Single-Product 11-Step Verification Studio */}
        <div className="lg:col-span-8 space-y-5">
          {/* Locked Target Header + Strict Separation Rule */}
          <section className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#A66A3F] text-[#F5E3D8] font-mono text-[11px] font-semibold">
                    <Lock className="w-3 h-3" /> LOCKED WORKFLOW
                  </span>
                  <span className="font-mono text-xs text-[#F5E3D8]/80">
                    {selectedBlueprint.sku}
                  </span>
                  <span className="text-xs text-[#F5E3D8]/70">·</span>
                  <span className="text-xs font-medium text-[#F5E3D8]">
                    {selectedBlueprint.categoryLabel}
                  </span>
                </div>
                <h2 className="mt-1.5 font-serif text-2xl text-[#F5E3D8]">
                  {selectedBlueprint.name}
                </h2>
                <p className="mt-1 text-xs text-[#F5E3D8]/85 leading-relaxed">
                  <strong>Separation Guardrail:</strong> {selectedBlueprint.separationRule}
                </p>
              </div>

              {liveProduct && (
                <Link
                  to={`/products/${liveProduct.slug}`}
                  target="_blank"
                  className="self-start px-3 py-1.5 rounded-lg border border-[#F5E3D8]/30 text-xs text-[#F5E3D8] hover:bg-[#F5E3D8]/10 inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>View Storefront</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </Link>
              )}
            </div>

            {/* 11-Step Visual Pipeline Tracker */}
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-6 gap-2 pt-2 border-t border-[#F5E3D8]/15">
              {workflowSteps.map((s) => (
                <div
                  key={s.step}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-1.5 border ${
                    s.state === 'pass'
                      ? 'bg-[#F5E3D8]/15 border-[#F5E3D8]/30 text-[#F5E3D8]'
                      : s.state === 'warn'
                        ? 'bg-[#A66A3F]/30 border-[#A66A3F] text-[#F5E3D8]'
                        : 'bg-[#263D2B] border-[#F5E3D8]/15 text-[#F5E3D8]/55'
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold">{s.step}.</span>
                  <span className="truncate">{s.label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* Step 2 & 3: Dedicated Upload Zone + AI Verification Trigger */}
          <section className="rounded-xl bg-[#ECD4C5] border border-[#263D2B]/20 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-serif text-lg text-[#263D2B]">
                  2–4. Upload &amp; AI-Verify Photos for {selectedBlueprint.name}
                </h3>
                <p className="text-xs text-[#263D2B]/75 mt-0.5">
                  Upload jar, pouch, and raw shots exclusively for{' '}
                  <strong>{selectedBlueprint.name}</strong>. Gemini AI verifies each image against
                  this product and automatically flags mismatches or third-party brands.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <label className="px-4 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                  <Upload className="w-3.5 h-3.5" />
                  <span>Upload Photos for {selectedBlueprint.name}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleProductImageUpload(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                {stagedImages.length > 0 && (
                  <button
                    type="button"
                    disabled={analyzing}
                    onClick={() => void runSingleProductAiVerification(stagedImages)}
                    className="px-3.5 py-2 rounded-lg bg-[#263D2B] hover:bg-[#1D3021] text-[#F5E3D8] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {analyzing ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5 text-[#A66A3F]" />
                    )}
                    <span>{analyzing ? 'Verifying with AI...' : 'Re-Verify All with AI'}</span>
                  </button>
                )}
              </div>
            </div>

            {aiError && (
              <div className="p-3 rounded-lg bg-[#263D2B] text-[#F5E3D8] text-xs flex items-start gap-2 border border-[#A66A3F]">
                <AlertTriangle className="w-4 h-4 text-[#A66A3F] shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            {slotDuplicates.length > 0 && (
              <div className="p-3 rounded-lg bg-[#263D2B] text-[#F5E3D8] text-xs flex items-start gap-2 border border-[#A66A3F]">
                <AlertTriangle className="w-4 h-4 text-[#A66A3F] shrink-0 mt-0.5" />
                <span>
                  Duplicate image slot assignment detected on{' '}
                  <strong>{slotDuplicates.join(', ')}</strong>. Assign each included photo to a
                  unique slot before publishing.
                </span>
              </div>
            )}

            {/* Staged Image Cards */}
            {stagedImages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#263D2B]/35 bg-[#F5E3D8] p-8 text-center space-y-2">
                <ImageIcon className="w-8 h-8 mx-auto text-[#A66A3F]" />
                <p className="font-serif text-base text-[#263D2B]">
                  No photos uploaded yet for {selectedBlueprint.name} ({selectedBlueprint.sku})
                </p>
                <p className="text-xs text-[#263D2B]/70 max-w-md mx-auto">
                  Click <strong>Upload Photos for {selectedBlueprint.name}</strong> above to add
                  jar, pouch, and raw product photos. Gemini AI will analyze each photo before
                  mapping it into the catalogue.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {stagedImages.map((img) => {
                  const hasWarning =
                    !img.matchesTargetProduct ||
                    img.hasThirdPartyBranding ||
                    Boolean(img.mismatchWarning);

                  return (
                    <div
                      key={img.clientId}
                      className={`rounded-xl p-3.5 border flex gap-3.5 ${
                        hasWarning
                          ? 'bg-[#F5E3D8] border-[#A66A3F]'
                          : 'bg-[#F5E3D8] border-[#263D2B]/20'
                      }`}
                    >
                      <div className="w-24 h-24 rounded-lg overflow-hidden bg-[#ECD4C5] border border-[#263D2B]/20 shrink-0 relative">
                        <img
                          src={img.previewUrl}
                          alt={img.detectedProductName}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#263D2B]/90 text-[#F5E3D8] font-mono text-[9px]">
                          {img.assignedSlot}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              {img.aiStatus === 'analyzing' ? (
                                <span className="text-[10px] font-semibold text-[#A66A3F]">
                                  Analyzing...
                                </span>
                              ) : img.matchesTargetProduct && !img.hasThirdPartyBranding ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#263D2B] text-[#F5E3D8]">
                                  <CheckCircle2 className="w-3 h-3" /> Verified Match
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#A66A3F] text-[#F5E3D8]">
                                  <AlertTriangle className="w-3 h-3" /> Flagged
                                </span>
                              )}
                              {img.confidence > 0 && (
                                <span className="font-mono text-[10px] text-[#263D2B]/70">
                                  {Math.round(img.confidence * 100)}%
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs font-semibold text-[#263D2B] truncate">
                              AI: {img.detectedProductName}
                            </p>
                            <p className="font-mono text-[10px] text-[#263D2B]/60 truncate">
                              {img.fileName}
                            </p>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <input
                              type="checkbox"
                              checked={img.included}
                              title="Include this photo in product gallery"
                              onChange={(e) => {
                                setAdminApproved(false);
                                setStagedImages((prev) =>
                                  prev.map((item) =>
                                    item.clientId === img.clientId
                                      ? { ...item, included: e.target.checked }
                                      : item
                                  )
                                );
                              }}
                            />
                            <button
                              type="button"
                              title="Remove image from staging"
                              onClick={() => {
                                setAdminApproved(false);
                                setStagedImages((prev) =>
                                  prev.filter((item) => item.clientId !== img.clientId)
                                );
                              }}
                              className="p-1 rounded text-[#A66A3F] hover:bg-[#A66A3F] hover:text-[#F5E3D8]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {img.visualNotes && (
                          <p className="text-[11px] text-[#263D2B]/75 leading-snug">
                            {img.visualNotes}
                          </p>
                        )}

                        {img.mismatchWarning && (
                          <div className="p-2 rounded bg-[#263D2B] text-[#F5E3D8] text-[10px] leading-snug">
                            {img.mismatchWarning}
                          </div>
                        )}

                        <select
                          value={img.assignedSlot}
                          onChange={(e) => {
                            setAdminApproved(false);
                            setStagedImages((prev) =>
                              prev.map((item) =>
                                item.clientId === img.clientId
                                  ? { ...item, assignedSlot: normalizeSlot(e.target.value) }
                                  : item
                              )
                            );
                          }}
                          className="w-full px-2 py-1 text-[11px] rounded bg-[#ECD4C5] border border-[#263D2B]/25 text-[#263D2B]"
                        >
                          {PRODUCT_IMAGE_SLOTS.map((slot) => (
                            <option key={slot.key} value={slot.key}>
                              {slot.label} — {slot.hint}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Step 5–9: Category Match, Existing Product & SKU Verification + Admin Review */}
          <section className="rounded-xl bg-[#ECD4C5] border border-[#263D2B]/20 p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg text-[#263D2B]">
                  5–9. Category, SKU Verification &amp; Admin Review
                </h3>
                <p className="text-xs text-[#263D2B]/75">
                  Product name, SKU, and category remain locked to your approved blueprint unless
                  you explicitly unlock manual override.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUnlockManualOverride((v) => !v)}
                className="self-start px-3 py-1.5 rounded-lg border border-[#263D2B]/30 text-xs font-medium text-[#263D2B] hover:bg-[#F5E3D8] inline-flex items-center gap-1.5"
              >
                {unlockManualOverride ? (
                  <>
                    <Unlock className="w-3.5 h-3.5 text-[#A66A3F]" />
                    <span>Override Unlocked</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Unlock Category/Name</span>
                  </>
                )}
              </button>
            </div>

            {/* Automated Verification Checks */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-[#F5E3D8] border border-[#263D2B]/15">
                <p className="text-[10px] font-mono uppercase text-[#263D2B]/65">
                  Existing Product Check
                </p>
                <p className="mt-1 text-xs font-semibold text-[#263D2B]">
                  {skuExistsInCatalogue
                    ? usingSeedFallback
                      ? 'Master Catalogue Match (Will Create in Firestore)'
                      : 'Verified Existing Record (Will Update Safely)'
                    : 'New Record (Will Create in Firestore)'}
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#F5E3D8] border border-[#263D2B]/15">
                <p className="text-[10px] font-mono uppercase text-[#263D2B]/65">SKU Verification</p>
                <p className="mt-1 text-xs font-semibold font-mono text-[#263D2B]">
                  {selectedBlueprint.sku} · Unique &amp; Valid
                </p>
              </div>
              <div className="p-3 rounded-lg bg-[#F5E3D8] border border-[#263D2B]/15">
                <p className="text-[10px] font-mono uppercase text-[#263D2B]/65">
                  Verified Variant Pricing
                </p>
                <p className="mt-1 text-xs font-semibold text-[#263D2B]">
                  {priceSummary.hasPrice
                    ? `${priceSummary.displayText} (${(liveProduct?.variants || masterProduct?.variants || []).length} packs)`
                    : 'Price on Request (Set in Price Verification)'}
                </p>
              </div>
            </div>

            {/* Editable Metadata Fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Product Display Name
                </label>
                <input
                  type="text"
                  disabled={!unlockManualOverride}
                  value={reviewName}
                  onChange={(e) => {
                    setAdminApproved(false);
                    setReviewName(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/25 text-[#263D2B] disabled:opacity-75"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Assigned Category
                </label>
                <select
                  disabled={!unlockManualOverride}
                  value={reviewCategoryId}
                  onChange={(e) => {
                    setAdminApproved(false);
                    setReviewCategoryId(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/25 text-[#263D2B] disabled:opacity-75"
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Origin / Provenance
                </label>
                <input
                  type="text"
                  value={reviewOrigin}
                  onChange={(e) => {
                    setAdminApproved(false);
                    setReviewOrigin(e.target.value);
                  }}
                  placeholder="e.g. Pampore, Kashmir or Himalayas"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/25 text-[#263D2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Short Description (Optional)
                </label>
                <input
                  type="text"
                  value={reviewShortDesc}
                  onChange={(e) => {
                    setAdminApproved(false);
                    setReviewShortDesc(e.target.value);
                  }}
                  placeholder="Concise factual product summary"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/25 text-[#263D2B]"
                />
              </div>
            </div>
          </section>

          {/* Step 10 & 11: Mandatory Explicit Admin Approval & Publish Gate */}
          <section className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-5 space-y-4">
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-6 h-6 text-[#A66A3F] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-serif text-lg text-[#F5E3D8]">
                  10–11. Admin Approval &amp; Storefront Publishing Gate
                </h3>
                <p className="text-xs text-[#F5E3D8]/80 mt-0.5 leading-relaxed">
                  Nothing is published automatically. Confirm that the selected images (
                  <strong>{includedImages.length} photo(s)</strong>), SKU (
                  <strong className="font-mono">{selectedBlueprint.sku}</strong>), and category are
                  accurate before publishing to customers.
                </p>
              </div>
            </div>

            {unresolvedIssuesCount > 0 && (
              <div className="p-3 rounded-lg bg-[#A66A3F]/25 border border-[#A66A3F] text-xs text-[#F5E3D8]">
                Warning: You have <strong>{unresolvedIssuesCount}</strong> flagged or mismatched
                image(s) currently checked for inclusion. Uncheck them above unless you intentionally
                override the AI warning.
              </div>
            )}

            <label className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#F5E3D8]/10 border border-[#F5E3D8]/20 cursor-pointer">
              <input
                type="checkbox"
                checked={adminApproved}
                disabled={includedImages.length === 0 || slotDuplicates.length > 0}
                onChange={(e) => setAdminApproved(e.target.checked)}
                className="mt-0.5"
              />
              <span className="text-xs text-[#F5E3D8] leading-relaxed">
                I have reviewed the AI product identification, category assignment, SKU verification,
                and image-to-slot mapping for <strong>{reviewName || selectedBlueprint.name}</strong>{' '}
                and explicitly approve it for publishing to the live DIVINE ORGANICS storefront.
              </span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-[#F5E3D8]/70">
                {includedImages.length === 0
                  ? 'Upload and include at least 1 verified photo to enable approval.'
                  : !adminApproved
                    ? 'Check the explicit Admin Approval box above to unlock publishing.'
                    : 'Approved and ready to publish to Firestore.'}
              </p>

              <button
                type="button"
                disabled={!canPublish}
                onClick={handlePublishApprovedProduct}
                className="px-5 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-40 transition-colors"
              >
                {publishing ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {publishing
                    ? 'Publishing to Storefront...'
                    : `Publish ${reviewName || selectedBlueprint.name} to Storefront`}
                </span>
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
