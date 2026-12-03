import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Database,
  Image as ImageIcon,
  Layers,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import {
  FLAGGED_UPLOAD_REVIEW_ITEMS,
  VERIFIED_CATEGORY_COVERS,
  VERIFIED_PRODUCT_IMAGES,
} from '../../data/uploadedBatchCatalog';
import {
  saveProduct,
  saveSiteSetting,
  syncVerifiedBatchImagesToFirestore,
  uploadMediaFile,
} from '../../lib/storeService';
import { isSafeMediaUrl } from '../../lib/validation';
import {
  CollageSlot,
  MediaSettings,
  PRODUCT_IMAGE_SLOTS,
  ProductImageSlotKey,
} from '../../types';

interface QueuedProductImage {
  clientId: string;
  fileName: string;
  previewUrl: string;
  localAssetPath?: string;
  file?: File;
  mimeType: string;
  detectedProductName: string;
  matchedSku: string;
  categoryGroup:
    | 'Dry Fruits & Nuts'
    | 'Seeds'
    | 'Dates'
    | 'Dried Fruits & Berries'
    | 'Saffron & Kashmiri Speciality'
    | 'Honey'
    | 'Spices'
    | 'Herbs & Botanics'
    | 'Oils & Personal Care'
    | 'Other';
  suggestedSlot: ProductImageSlotKey;
  confidence: number;
  needsReview: boolean;
  reviewFlagReason?: string;
  visualNotes: string;
  selected: boolean;
  status: 'pending_ai' | 'analyzing' | 'analyzed' | 'published' | 'error';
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

function normalizeCategoryGroup(
  raw: unknown
): QueuedProductImage['categoryGroup'] {
  if (
    raw === 'Dry Fruits & Nuts' ||
    raw === 'Seeds' ||
    raw === 'Dates' ||
    raw === 'Dried Fruits & Berries' ||
    raw === 'Saffron & Kashmiri Speciality' ||
    raw === 'Honey' ||
    raw === 'Spices' ||
    raw === 'Herbs & Botanics' ||
    raw === 'Oils & Personal Care'
  ) {
    return raw;
  }
  return 'Other';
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

function buildSeededSessionQueue(
  productNameBySku: Map<string, string>
): QueuedProductImage[] {
  const items: QueuedProductImage[] = [];

  for (const [sku, slots] of Object.entries(VERIFIED_PRODUCT_IMAGES)) {
    // Keep Multi-Category Batch session focused on Dry Fruits & Nuts, Seeds, and Dates
    if (!sku.startsWith('DRY-') && !sku.startsWith('SED-')) continue;
    const categoryGroup: 'Dry Fruits & Nuts' | 'Seeds' | 'Dates' = sku.startsWith('DRY-')
      ? 'Dry Fruits & Nuts'
      : sku.startsWith('SED-KAL') ||
          sku.startsWith('SED-MED') ||
          sku.startsWith('SED-AJW') ||
          sku.startsWith('SED-MAB') ||
          sku.startsWith('SED-SUK')
        ? 'Dates'
        : 'Seeds';

    const productName = productNameBySku.get(sku) || sku;

    for (const [slotKey, url] of Object.entries(slots)) {
      if (!url) continue;
      const fileName = url.split('/').pop() || `${sku}-${slotKey}.jpg`;
      items.push({
        clientId: `seed-${sku}-${slotKey}`,
        fileName,
        previewUrl: url,
        localAssetPath: url,
        mimeType: fileName.endsWith('.png') ? 'image/png' : 'image/jpeg',
        detectedProductName: productName,
        matchedSku: sku,
        categoryGroup,
        suggestedSlot: normalizeSlot(slotKey),
        confidence: 0.98,
        needsReview: false,
        visualNotes: `Verified ${categoryGroup} photo mapped to ${productName} (${slotKey}).`,
        selected: true,
        status: 'analyzed',
      });
    }
  }

  for (const flagged of FLAGGED_UPLOAD_REVIEW_ITEMS) {
    items.push({
      clientId: flagged.id,
      fileName: flagged.fileName,
      previewUrl: flagged.url,
      localAssetPath: flagged.url,
      mimeType: flagged.fileName.endsWith('.png') ? 'image/png' : 'image/jpeg',
      detectedProductName: flagged.detectedProductName,
      matchedSku: flagged.matchedSku,
      categoryGroup: flagged.categoryGroup,
      suggestedSlot: flagged.suggestedSlot,
      confidence: flagged.confidence,
      needsReview: true,
      reviewFlagReason: flagged.reviewFlagReason,
      visualNotes: flagged.visualNotes,
      selected: false, // Held unchecked by default for safety
      status: 'analyzed',
    });
  }

  return items;
}

export const AdminAiCatalogueUpload: React.FC = () => {
  const { user, products, categories, media, refreshData, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<'batch' | 'kashmir'>('batch');

  const productNameBySku = useMemo(
    () => new Map(products.map((p) => [p.sku.toUpperCase(), p.name])),
    [products]
  );

  const [queue, setQueue] = useState<QueuedProductImage[]>(() =>
    buildSeededSessionQueue(new Map(products.map((p) => [p.sku.toUpperCase(), p.name])))
  );
  const [filterTab, setFilterTab] = useState<
    'all' | 'Dry Fruits & Nuts' | 'Seeds' | 'Dates' | 'ready' | 'flagged'
  >('all');
  const [analyzingBatch, setAnalyzingBatch] = useState(false);
  const [analysisProgress, setAnalysisProgress] = useState({ done: 0, total: 0 });
  const [publishing, setPublishing] = useState(false);
  const [syncingBaseline, setSyncingBaseline] = useState(false);
  const [batchNotice, setBatchNotice] = useState('');

  // Tab 2: Kashmir Heritage 4-Image State (Zero-gap 2x2 collage with crop focal-point)
  const [heritageTiles, setHeritageTiles] = useState<CollageSlot[]>(() =>
    media.collageImages.slice(0, 4).map((t, i) => ({
      id: t.id || `KASHMIR-TILE-0${i + 1}`,
      slotIndex: i,
      title: t.title || `Kashmir Heritage ${i + 1}`,
      caption: t.caption || '',
      url: t.url || '',
      objectPosition: t.objectPosition || '50% 50%',
    }))
  );
  const [heritageWarning, setHeritageWarning] = useState('');
  const [uploadingHeritage, setUploadingHeritage] = useState(false);
  const [savingHeritage, setSavingHeritage] = useState(false);

  const counts = useMemo(() => {
    return {
      total: queue.length,
      dryFruits: queue.filter((i) => i.categoryGroup === 'Dry Fruits & Nuts').length,
      seeds: queue.filter((i) => i.categoryGroup === 'Seeds').length,
      dates: queue.filter((i) => i.categoryGroup === 'Dates').length,
      flagged: queue.filter((i) => i.needsReview).length,
      selected: queue.filter((i) => i.selected && i.matchedSku !== 'UNMATCHED').length,
    };
  }, [queue]);

  const visibleQueue = useMemo(() => {
    return queue.filter((item) => {
      if (filterTab === 'all') return true;
      if (filterTab === 'ready') return !item.needsReview && item.matchedSku !== 'UNMATCHED';
      if (filterTab === 'flagged') return item.needsReview || item.matchedSku === 'UNMATCHED';
      return item.categoryGroup === filterTab;
    });
  }, [queue, filterTab]);

  // Run server-side Gemini AI Identification in chunks of 4 images
  const runAiIdentification = async (targetItems: QueuedProductImage[]) => {
    if (!user || targetItems.length === 0) return;
    setAnalyzingBatch(true);
    setBatchNotice('');
    setAnalysisProgress({ done: 0, total: targetItems.length });

    try {
      const idToken = await user.getIdToken();
      const cataloguePayload = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        categoryName: p.categoryName || '',
        productId: p.id,
      }));

      const CHUNK_SIZE = 4;
      let completed = 0;

      for (let i = 0; i < targetItems.length; i += CHUNK_SIZE) {
        const chunk = targetItems.slice(i, i + CHUNK_SIZE);
        const chunkIds = new Set(chunk.map((c) => c.clientId));

        setQueue((prev) =>
          prev.map((q) => (chunkIds.has(q.clientId) ? { ...q, status: 'analyzing', errorMessage: '' } : q))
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

        const res = await fetch('/api/admin/identify-product-images', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            images: imagesPayload,
            catalogue: cataloguePayload,
          }),
        });

        const data = (await res.json()) as {
          error?: string;
          results?: Array<{
            clientId: string;
            detectedProductName: string;
            matchedSku: string;
            categoryGroup: string;
            suggestedSlot: string;
            confidence: number;
            needsReview: boolean;
            reviewFlagReason?: string;
            visualNotes: string;
          }>;
        };

        if (!res.ok) {
          const errMsg = data.error || 'AI identification failed for this batch chunk.';
          setQueue((prev) =>
            prev.map((q) =>
              chunkIds.has(q.clientId) ? { ...q, status: 'error', errorMessage: errMsg } : q
            )
          );
          setBatchNotice(errMsg);
        } else if (Array.isArray(data.results)) {
          const resultMap = new Map(data.results.map((r) => [r.clientId, r]));
          setQueue((prev) =>
            prev.map((q) => {
              const found = resultMap.get(q.clientId);
              if (!found) return q;
              const skuUpper = (found.matchedSku || 'UNMATCHED').toUpperCase();
              const isMatched = products.some((p) => p.sku.toUpperCase() === skuUpper);
              const needsReview = Boolean(found.needsReview) || !isMatched;
              return {
                ...q,
                detectedProductName: found.detectedProductName || q.fileName,
                matchedSku: isMatched ? skuUpper : 'UNMATCHED',
                categoryGroup: normalizeCategoryGroup(found.categoryGroup),
                suggestedSlot: normalizeSlot(found.suggestedSlot),
                confidence: Math.max(0, Math.min(1, Number(found.confidence) || 0.5)),
                needsReview,
                reviewFlagReason:
                  found.reviewFlagReason ||
                  (!isMatched ? 'No exact catalogue SKU matched — select target product manually.' : ''),
                visualNotes: found.visualNotes || '',
                selected: !needsReview,
                status: 'analyzed',
              };
            })
          );
        }

        completed += chunk.length;
        setAnalysisProgress({ done: completed, total: targetItems.length });
      }

      showToast(`AI analyzed ${targetItems.length} product image(s)`);
    } catch {
      const msg = 'Unable to reach AI identification service. You can still assign products manually.';
      setBatchNotice(msg);
      showToast(msg, 'error');
    } finally {
      setAnalyzingBatch(false);
    }
  };

  // Simultaneous multi-category upload handler
  const handleSimultaneousFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      showToast('Please select JPG, PNG, or WebP product images.', 'error');
      return;
    }

    const newItems: QueuedProductImage[] = files.map((file, idx) => ({
      clientId: `upload-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: file.name,
      previewUrl: URL.createObjectURL(file),
      file,
      mimeType: file.type || 'image/jpeg',
      detectedProductName: 'Awaiting AI Identification...',
      matchedSku: 'UNMATCHED',
      categoryGroup: 'Other',
      suggestedSlot: 'IMG-RAW-01',
      confidence: 0,
      needsReview: true,
      visualNotes: 'Uploaded in simultaneous multi-category batch.',
      selected: false,
      status: 'pending_ai',
    }));

    setQueue((prev) => [...newItems, ...prev]);
    setFilterTab('all');
    await runAiIdentification(newItems);
  };

  const handlePublishSelected = async () => {
    const selectedItems = queue.filter((q) => q.selected && q.matchedSku !== 'UNMATCHED');
    if (selectedItems.length === 0) {
      showToast('Select at least one matched image to publish.', 'error');
      return;
    }

    setPublishing(true);
    try {
      // Group selected images by SKU
      const groupedBySku = new Map<string, QueuedProductImage[]>();
      for (const item of selectedItems) {
        const list = groupedBySku.get(item.matchedSku) || [];
        list.push(item);
        groupedBySku.set(item.matchedSku, list);
      }

      let updatedProductsCount = 0;
      const publishedIds = new Set<string>();

      for (const [sku, items] of groupedBySku.entries()) {
        const targetProduct = products.find((p) => p.sku.toUpperCase() === sku.toUpperCase());
        if (!targetProduct) continue;

        const updatedImages = { ...(targetProduct.images || {}) };

        for (const item of items) {
          let finalUrl = item.localAssetPath || item.previewUrl;
          if (item.file) {
            finalUrl = await uploadMediaFile(
              item.file,
              `products/${sku}/${item.suggestedSlot}-${Date.now()}-${item.fileName.replace(/[^a-zA-Z0-9._-]/g, '_')}`
            );
          }
          updatedImages[item.suggestedSlot] = finalUrl;
          publishedIds.add(item.clientId);
        }

        await saveProduct({ ...targetProduct, images: updatedImages }, false);
        updatedProductsCount++;
      }

      setQueue((prev) =>
        prev.map((q) => (publishedIds.has(q.clientId) ? { ...q, status: 'published' } : q))
      );
      await refreshData(true);
      showToast(
        `Published ${publishedIds.size} image(s) across ${updatedProductsCount} SKU(s) to Firestore`
      );
    } catch {
      showToast('Some images could not be published to Firestore. Check admin permissions.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleSyncAllVerifiedBaseline = async () => {
    setSyncingBaseline(true);
    try {
      const res = await syncVerifiedBatchImagesToFirestore(
        products,
        categories,
        VERIFIED_PRODUCT_IMAGES as Record<string, Record<string, string>>,
        VERIFIED_CATEGORY_COVERS
      );
      await refreshData(true);
      showToast(
        `Synced verified images for ${res.productsUpdated} products & ${res.categoriesUpdated} categories to Firestore`
      );
    } catch {
      showToast('Failed to sync verified images to Firestore.', 'error');
    } finally {
      setSyncingBaseline(false);
    }
  };

  // Kashmir Heritage 4-Image Batch Upload Handler
  const handleHeritageBatchFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    setHeritageWarning('');

    if (files.length !== 4) {
      setHeritageWarning(
        files.length < 4
          ? `You selected ${files.length} image(s). Kashmir Heritage requires exactly 4 images — uploaded files were placed into the first ${files.length} slot(s) without duplicating into empty tiles.`
          : `You selected ${files.length} images. Kashmir Heritage strictly displays 4 square tiles — only the first 4 images were applied.`
      );
    }

    const batch = files.slice(0, 4);
    setUploadingHeritage(true);
    try {
      const nextTiles = [...heritageTiles];
      for (let i = 0; i < batch.length; i++) {
        const f = batch[i];
        const tileId = nextTiles[i]?.id || `KASHMIR-TILE-0${i + 1}`;
        const url = await uploadMediaFile(
          f,
          `collage/${tileId}-${Date.now()}-${f.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
        );
        nextTiles[i] = {
          ...nextTiles[i],
          id: tileId,
          slotIndex: i,
          url,
        };
      }
      setHeritageTiles(nextTiles);
      showToast(`Uploaded ${batch.length} Kashmir Heritage image(s). Click Save to publish.`);
    } catch {
      showToast('Upload failed for Kashmir Heritage images.', 'error');
    } finally {
      setUploadingHeritage(false);
    }
  };

  const handleSingleHeritageUpload = async (idx: number, file: File) => {
    setUploadingHeritage(true);
    try {
      const tileId = heritageTiles[idx]?.id || `KASHMIR-TILE-0${idx + 1}`;
      const url = await uploadMediaFile(
        file,
        `collage/${tileId}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      );
      setHeritageTiles((prev) =>
        prev.map((t, i) => (i === idx ? { ...t, url } : t))
      );
      showToast(`Uploaded ${tileId}`);
    } catch {
      showToast('Could not upload Kashmir Heritage photo.', 'error');
    } finally {
      setUploadingHeritage(false);
    }
  };

  const swapHeritageTiles = (fromIdx: number, toIdx: number) => {
    if (toIdx < 0 || toIdx >= 4) return;
    setHeritageTiles((prev) => {
      const copy = [...prev];
      const temp = copy[fromIdx];
      copy[fromIdx] = { ...copy[toIdx], slotIndex: fromIdx };
      copy[toIdx] = { ...temp, slotIndex: toIdx };
      return copy;
    });
  };

  const handleSaveHeritage = async () => {
    setSavingHeritage(true);
    try {
      const normalizedTiles = heritageTiles.slice(0, 4).map((t, i) => ({
        ...t,
        id: `KASHMIR-TILE-0${i + 1}`,
        slotIndex: i,
        objectPosition: t.objectPosition || '50% 50%',
      }));
      const updatedMedia: MediaSettings = {
        ...media,
        collageImages: normalizedTiles,
        heroImages: normalizedTiles.map((t, i) => ({
          id: `HERO-IMG-0${i + 1}`,
          slotIndex: i,
          title: t.title || `Kashmir Heritage ${i + 1}`,
          url: t.url,
          alt: t.caption || t.title || `Kashmir Heritage ${i + 1}`,
        })),
      };
      await saveSiteSetting<MediaSettings>('media', updatedMedia);
      await refreshData(true);
      showToast('Saved Kashmir Heritage 4-image collage and Hero Slider Slides 5–8 to live storefront');
    } catch {
      showToast('Unable to save Kashmir Heritage collage.', 'error');
    } finally {
      setSavingHeritage(false);
    }
  };

  const configuredHeritageCount = heritageTiles.filter((t) => isSafeMediaUrl(t.url)).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] tracking-[0.1em] text-[#A66A3F] uppercase">
            Simultaneous Multi-Category Upload &amp; Vision Audit
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">
            AI Catalogue Upload &amp; Kashmir Heritage
          </h1>
          <p className="mt-1 text-sm text-[#263D2B]/75 max-w-2xl">
            Upload Dry Fruits &amp; Nuts, Seeds, and Dates photos together in one batch for AI
            product identification, review flagged brand/spelling variances, and manage the 4-tile
            Kashmir Heritage collage.
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex rounded-lg bg-[#263D2B] p-1 self-start md:self-auto">
          <button
            type="button"
            onClick={() => setActiveTab('batch')}
            className={`px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'batch'
                ? 'bg-[#A66A3F] text-[#F5E3D8]'
                : 'text-[#F5E3D8]/80 hover:text-[#F5E3D8]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Multi-Category AI Upload</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('kashmir')}
            className={`px-4 py-2 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
              activeTab === 'kashmir'
                ? 'bg-[#A66A3F] text-[#F5E3D8]'
                : 'text-[#F5E3D8]/80 hover:text-[#F5E3D8]'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Kashmir Heritage (4 Photos)</span>
          </button>
        </div>
      </div>

      {activeTab === 'batch' ? (
        <div className="space-y-6">
          {/* Simultaneous Dropzone + Baseline Sync */}
          <section className="bg-[#263D2B] text-[#F5E3D8] rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl text-[#F5E3D8]">
                  Simultaneous Multi-Category Batch Upload
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#F5E3D8]/80 max-w-2xl leading-relaxed">
                  Drop or select all photos for <strong>Dry Fruits &amp; Nuts</strong>,{' '}
                  <strong>Seeds</strong> (strictly separating Flax vs. Nigella/Kalonji), and{' '}
                  <strong>Dates</strong> (Kalmi, Medjool, Ajwa, Mabroom, Sukhri) together in a
                  single upload. AI identifies each product, assigns the right image slot, and flags
                  any spelling or third-party label discrepancies for your review.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5 shrink-0">
                <label className="px-4 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors">
                  <Upload className="w-4 h-4" />
                  <span>Upload Mixed Batch Photos</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleSimultaneousFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                <button
                  type="button"
                  disabled={syncingBaseline}
                  onClick={handleSyncAllVerifiedBaseline}
                  className="px-4 py-2.5 rounded-lg border border-[#F5E3D8]/35 text-[#F5E3D8] hover:bg-[#F5E3D8]/10 text-xs sm:text-sm font-medium inline-flex items-center gap-2 disabled:opacity-50"
                >
                  {syncingBaseline ? (
                    <RefreshCw className="w-4 h-4 animate-spin" />
                  ) : (
                    <Database className="w-4 h-4 text-[#A66A3F]" />
                  )}
                  <span>
                    {syncingBaseline
                      ? 'Syncing to Firestore...'
                      : `Sync All ${Object.keys(VERIFIED_PRODUCT_IMAGES).length} Mapped Products`}
                  </span>
                </button>
              </div>
            </div>

            {analyzingBatch && (
              <div className="p-3.5 rounded-lg bg-[#F5E3D8]/10 border border-[#A66A3F] flex items-center justify-between text-xs sm:text-sm">
                <span className="inline-flex items-center gap-2 font-medium">
                  <RefreshCw className="w-4 h-4 animate-spin text-[#A66A3F]" />
                  Running Gemini AI visual product identification across mixed categories...
                </span>
                <span className="font-mono tabular-nums">
                  {analysisProgress.done} / {analysisProgress.total}
                </span>
              </div>
            )}

            {batchNotice && (
              <div className="p-3.5 rounded-lg bg-[#A66A3F]/25 border border-[#A66A3F] text-xs text-[#F5E3D8]">
                {batchNotice}
              </div>
            )}
          </section>

          {/* Summary KPI Strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Total Batch', value: counts.total },
              { label: 'Dry Fruits & Nuts', value: counts.dryFruits },
              { label: 'Seeds', value: counts.seeds },
              { label: 'Dates', value: counts.dates },
              { label: 'Flagged for Review', value: counts.flagged, accent: true },
              { label: 'Selected to Publish', value: counts.selected },
            ].map((stat) => (
              <div
                key={stat.label}
                className={`rounded-xl p-3.5 border ${
                  stat.accent
                    ? 'bg-[#263D2B] text-[#F5E3D8] border-[#A66A3F]'
                    : 'bg-[#ECD4C5] text-[#263D2B] border-[#263D2B]/20'
                }`}
              >
                <p
                  className={`text-[11px] font-medium ${
                    stat.accent ? 'text-[#F5E3D8]/80' : 'text-[#263D2B]/70'
                  }`}
                >
                  {stat.label}
                </p>
                <p className="mt-1 font-serif text-2xl tabular-nums">{stat.value}</p>
              </div>
            ))}
          </div>

          {/* Filter Bar + Bulk Actions */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['all', `All (${counts.total})`],
                  ['Dry Fruits & Nuts', `Dry Fruits & Nuts (${counts.dryFruits})`],
                  ['Seeds', `Seeds (${counts.seeds})`],
                  ['Dates', `Dates (${counts.dates})`],
                  ['ready', 'Ready to Map'],
                  ['flagged', `Flagged (${counts.flagged})`],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilterTab(key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    filterTab === key
                      ? 'bg-[#263D2B] text-[#F5E3D8]'
                      : 'bg-[#F5E3D8] text-[#263D2B] hover:bg-[#263D2B]/10'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setQueue(buildSeededSessionQueue(productNameBySku))}
                className="px-3 py-2 rounded-lg border border-[#263D2B]/30 text-[#263D2B] text-xs font-medium hover:bg-[#F5E3D8]"
              >
                Reset Uploaded Session
              </button>
              <button
                type="button"
                disabled={publishing || counts.selected === 0}
                onClick={handlePublishSelected}
                className="px-4 py-2 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
              >
                <Save className="w-3.5 h-3.5" />
                <span>
                  {publishing
                    ? 'Publishing to Firestore...'
                    : `Publish ${counts.selected} Selected Image(s)`}
                </span>
              </button>
            </div>
          </div>

          {/* Review Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleQueue.map((item) => (
              <div
                key={item.clientId}
                className={`rounded-xl border p-4 flex flex-col sm:flex-row gap-4 transition-colors ${
                  item.needsReview
                    ? 'bg-[#ECD4C5] border-[#A66A3F]'
                    : 'bg-[#ECD4C5] border-[#263D2B]/20'
                }`}
              >
                {/* Image Thumbnail */}
                <div className="w-full sm:w-28 h-40 sm:h-28 shrink-0 rounded-lg overflow-hidden bg-[#F5E3D8] border border-[#263D2B]/20 relative">
                  <img
                    src={item.previewUrl}
                    alt={item.detectedProductName}
                    className="w-full h-full object-cover"
                    loading="lazy"
                  />
                  <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-[#263D2B]/90 text-[#F5E3D8] font-mono text-[10px]">
                    {item.suggestedSlot}
                  </span>
                </div>

                {/* Metadata & Controls */}
                <div className="flex-1 min-w-0 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-[#263D2B] text-[#F5E3D8]">
                          {item.categoryGroup}
                        </span>
                        {item.status === 'published' && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#263D2B]">
                            <CheckCircle2 className="w-3 h-3" /> Published
                          </span>
                        )}
                        {item.confidence > 0 && (
                          <span className="text-[10px] font-mono text-[#263D2B]/70 tabular-nums">
                            {Math.round(item.confidence * 100)}% match
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1 font-serif text-base text-[#263D2B] font-medium truncate">
                        {item.detectedProductName}
                      </h3>
                      <p className="text-[11px] font-mono text-[#263D2B]/65 truncate">
                        {item.fileName}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#263D2B] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={(e) =>
                            setQueue((prev) =>
                              prev.map((q) =>
                                q.clientId === item.clientId
                                  ? { ...q, selected: e.target.checked }
                                  : q
                              )
                            )
                          }
                        />
                        <span className="sr-only">Include in publish</span>
                      </label>
                      <button
                        type="button"
                        title="Re-scan image with Gemini AI"
                        disabled={analyzingBatch}
                        onClick={() => void runAiIdentification([item])}
                        className="p-1.5 rounded bg-[#F5E3D8] text-[#263D2B] hover:bg-[#263D2B] hover:text-[#F5E3D8] disabled:opacity-40"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        title="Remove from batch"
                        onClick={() =>
                          setQueue((prev) => prev.filter((q) => q.clientId !== item.clientId))
                        }
                        className="p-1.5 rounded bg-[#F5E3D8] text-[#A66A3F] hover:bg-[#A66A3F] hover:text-[#F5E3D8]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {item.visualNotes && (
                    <p className="text-xs text-[#263D2B]/80 leading-relaxed">{item.visualNotes}</p>
                  )}

                  {item.needsReview && item.reviewFlagReason && (
                    <div className="p-2.5 rounded-lg bg-[#263D2B] text-[#F5E3D8] text-[11px] flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-[#A66A3F] shrink-0 mt-0.5" />
                      <span>{item.reviewFlagReason}</span>
                    </div>
                  )}

                  {item.errorMessage && (
                    <p className="text-[11px] text-[#A66A3F] font-medium">{item.errorMessage}</p>
                  )}

                  {/* SKU + Slot Override Controls */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <select
                      value={item.matchedSku}
                      onChange={(e) => {
                        const newSku = e.target.value;
                        const foundProd = products.find((p) => p.sku === newSku);
                        setQueue((prev) =>
                          prev.map((q) =>
                            q.clientId === item.clientId
                              ? {
                                  ...q,
                                  matchedSku: newSku,
                                  detectedProductName: foundProd?.name || q.detectedProductName,
                                  needsReview: newSku === 'UNMATCHED',
                                  selected: newSku !== 'UNMATCHED',
                                }
                              : q
                          )
                        );
                      }}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/25 text-[#263D2B]"
                    >
                      <option value="UNMATCHED">-- Unmatched / Select SKU --</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.sku}>
                          {p.sku} · {p.name}
                        </option>
                      ))}
                    </select>

                    <select
                      value={item.suggestedSlot}
                      onChange={(e) =>
                        setQueue((prev) =>
                          prev.map((q) =>
                            q.clientId === item.clientId
                              ? { ...q, suggestedSlot: normalizeSlot(e.target.value) }
                              : q
                          )
                        )
                      }
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-[#F5E3D8] border border-[#263D2B]/25 text-[#263D2B]"
                    >
                      {PRODUCT_IMAGE_SLOTS.map((slot) => (
                        <option key={slot.key} value={slot.key}>
                          {slot.label} — {slot.hint}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        /* TAB 2: KASHMIR HERITAGE — EXACT 4-IMAGE UPLOAD & 2x2 COLLAGE */
        <div className="space-y-6">
          <section className="bg-[#263D2B] text-[#F5E3D8] rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl text-[#F5E3D8]">
                  Kashmir Heritage — Four Image Upload (2×2 Collage)
                </h2>
                <p className="mt-1 text-xs sm:text-sm text-[#F5E3D8]/80 max-w-2xl leading-relaxed">
                  Upload all <strong>four Kashmir Heritage photographs</strong> together in one
                  batch or assign each square tile individually. Configured tiles:{' '}
                  <strong className="tabular-nums">{configuredHeritageCount} / 4</strong>. Empty
                  tiles remain unpopulated rather than duplicating existing photos.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5 shrink-0">
                <label className="px-4 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer">
                  <Layers className="w-4 h-4" />
                  <span>
                    {uploadingHeritage ? 'Uploading 4 Photos...' : 'Upload All 4 Heritage Photos'}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="hidden"
                    onChange={(e) => {
                      void handleHeritageBatchFiles(e.target.files);
                      e.target.value = '';
                    }}
                  />
                </label>

                <button
                  type="button"
                  disabled={savingHeritage}
                  onClick={handleSaveHeritage}
                  className="px-5 py-2.5 rounded-lg bg-[#F5E3D8] hover:bg-[#ECD4C5] text-[#263D2B] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-50"
                >
                  <Save className="w-4 h-4 text-[#A66A3F]" />
                  <span>{savingHeritage ? 'Saving Collage...' : 'Save to Storefront'}</span>
                </button>
              </div>
            </div>

            {heritageWarning && (
              <div className="p-3 rounded-lg bg-[#A66A3F]/25 border border-[#A66A3F] text-xs text-[#F5E3D8] flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-[#A66A3F] shrink-0 mt-0.5" />
                <span>{heritageWarning}</span>
              </div>
            )}
          </section>

          {/* Live Refined Kashmiri 2x2 Square Preview + Individual Slot Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-3">
              <div>
                <h3 className="font-serif text-lg text-[#263D2B]">
                  Live Homepage Kashmiri 2×2 Preview
                </h3>
                <p className="text-[11px] text-[#263D2B]/75">
                  Refined thin Kashmiri decorative line frame with subtle consistent breathing space between tiles.
                </p>
              </div>
              <div className="border border-[#A66A3F]/45 p-[4px] bg-[#F5E3D8]">
                <div className="border border-[#263D2B]/20 p-[3px] bg-[#F5E3D8]">
                  <div className="grid grid-cols-2 grid-rows-2 gap-[4px] leading-none bg-[#F5E3D8]">
                    {heritageTiles.map((tile, idx) => (
                      <div
                        key={tile.id}
                        className="aspect-square w-full h-full border border-[#263D2B]/15 overflow-hidden bg-[#263D2B] relative flex items-center justify-center"
                      >
                        {isSafeMediaUrl(tile.url) ? (
                          <img
                            src={tile.url}
                            alt={tile.title}
                            style={{ objectPosition: tile.objectPosition || '50% 50%' }}
                            className="block w-full h-full object-cover"
                          />
                        ) : (
                          <div className="p-3 text-center text-[#F5E3D8]/75">
                            <p className="font-mono text-[10px] text-[#A66A3F]">KASHMIR-0{idx + 1}</p>
                        <p className="mt-1 text-xs font-serif">{tile.title}</p>
                        <p className="text-[10px] mt-0.5">Awaiting photo</p>
                      </div>
                    )}
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-[#263D2B]/85 text-[#F5E3D8] font-mono text-[10px]">
                          Tile {idx + 1}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {heritageTiles.map((tile, idx) => (
                <div
                  key={tile.id}
                  className="bg-[#263D2B] text-[#F5E3D8] rounded-xl p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#F5E3D8]">
                      KASHMIR-TILE-0{idx + 1}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => swapHeritageTiles(idx, idx - 1)}
                        aria-label={`Move tile ${idx + 1} earlier`}
                        className="p-1 rounded bg-[#F5E3D8]/15 hover:bg-[#A66A3F] disabled:opacity-30"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 3}
                        onClick={() => swapHeritageTiles(idx, idx + 1)}
                        aria-label={`Move tile ${idx + 1} later`}
                        className="p-1 rounded bg-[#F5E3D8]/15 hover:bg-[#A66A3F] disabled:opacity-30"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <input
                    type="text"
                    value={tile.title}
                    onChange={(e) =>
                      setHeritageTiles((prev) =>
                        prev.map((t, i) => (i === idx ? { ...t, title: e.target.value } : t))
                      )
                    }
                    placeholder="Tile title"
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
                  />
                  <input
                    type="text"
                    value={tile.caption || ''}
                    onChange={(e) =>
                      setHeritageTiles((prev) =>
                        prev.map((t, i) => (i === idx ? { ...t, caption: e.target.value } : t))
                      )
                    }
                    placeholder="Short caption"
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
                  />
                  <input
                    type="text"
                    value={tile.url}
                    onChange={(e) =>
                      setHeritageTiles((prev) =>
                        prev.map((t, i) => (i === idx ? { ...t, url: e.target.value } : t))
                      )
                    }
                    placeholder="Image URL"
                    className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
                  />

                  <div className="space-y-1">
                    <label className="block text-[10px] font-mono uppercase tracking-wider text-[#F5E3D8]/75">
                      Crop Focal Point
                    </label>
                    <select
                      value={tile.objectPosition || '50% 50%'}
                      onChange={(e) =>
                        setHeritageTiles((prev) =>
                          prev.map((t, i) =>
                            i === idx ? { ...t, objectPosition: e.target.value } : t
                          )
                        )
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] text-[#263D2B]"
                    >
                      <option value="50% 50%">Center (50% 50%)</option>
                      <option value="50% 20%">Top Focus (50% 20%)</option>
                      <option value="50% 80%">Bottom Focus (50% 80%)</option>
                      <option value="20% 50%">Left Focus (20% 50%)</option>
                      <option value="80% 50%">Right Focus (80% 50%)</option>
                    </select>
                  </div>

                  <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Tile {idx + 1} Photo</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleSingleHeritageUpload(idx, f);
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
