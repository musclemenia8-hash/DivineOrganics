import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  History,
  Image as ImageIcon,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { INITIAL_PRICE_VERIFICATIONS } from '../../data/masterCatalogue';
import {
  approveAndPublishPriceVerification,
  deletePriceVerification,
  fetchPriceHistory,
  fetchPriceVerifications,
  recordPriceHistoryEntry,
  savePriceVerification,
} from '../../lib/storeService';
import { formatInr, isSafeMediaUrl } from '../../lib/validation';
import {
  PriceHistoryEntry,
  PriceVerificationRecord,
  PriceVerificationStatus,
} from '../../types';

const ALL_STATUSES: PriceVerificationStatus[] = [
  'Pending Analysis',
  'Product Identified',
  'Weight Identified',
  'Price Extracted',
  'Cross-Verification Pending',
  'Conflict Detected',
  'Manual Verification Required',
  'Verified',
  'Approved for Publishing',
  'Published',
];

function formatDate(val: unknown): string {
  if (!val) return 'Just now';
  if (typeof val === 'object' && val !== null && 'seconds' in val) {
    return new Date(Number((val as { seconds: number }).seconds) * 1000).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
  return 'Recent';
}

export const AdminPriceVerification: React.FC = () => {
  const { user, products, refreshData, showToast } = useStore();
  const [activeTab, setActiveTab] = useState<'queue' | 'upload' | 'audit'>('queue');
  const [records, setRecords] = useState<PriceVerificationRecord[]>([]);
  const [history, setHistory] = useState<PriceHistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  // Upload & AI extraction state
  const [sourceName, setSourceName] = useState('');
  const [rawText, setRawText] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [filePreviewDataUrl, setFilePreviewDataUrl] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);

  // Selected verification editor state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editProductId, setEditProductId] = useState('');
  const [editWeight, setEditWeight] = useState('');
  const [editVariantLabel, setEditVariantLabel] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editMrp, setEditMrp] = useState('');
  const [editStatus, setEditStatus] = useState<PriceVerificationStatus>('Verified');
  const [editConflict, setEditConflict] = useState('');
  const [publishing, setPublishing] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [verRes, histRes] = await Promise.all([
        fetchPriceVerifications(),
        fetchPriceHistory(),
      ]);
      setRecords(verRes);
      setHistory(histRes);
    } catch {
      showToast('Failed to load verification queue from Firestore.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAll();
  }, []);

  const seedFlaggedPriceSheetItems = async () => {
    try {
      for (const item of INITIAL_PRICE_VERIFICATIONS) {
        await savePriceVerification(item, true);
      }
      showToast('Loaded 4 flagged items from uploaded price sheets for review.');
      await loadAll();
    } catch {
      showToast('Unable to load flagged sheet items.', 'error');
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] || null;
    setSelectedFile(file);
    if (!file) {
      setFilePreviewDataUrl('');
      return;
    }
    if (!sourceName) setSourceName(file.name);
    if (file.type.startsWith('text/') || file.name.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = () => setRawText(String(reader.result || ''));
      reader.readAsText(file);
      setFilePreviewDataUrl('');
    } else {
      const reader = new FileReader();
      reader.onload = () => setFilePreviewDataUrl(String(reader.result || ''));
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyzeSource = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!selectedFile && !rawText.trim()) {
      showToast('Upload a price sheet image/PDF/CSV or paste price text first.', 'error');
      return;
    }

    setAnalyzing(true);
    try {
      const idToken = await user.getIdToken();
      const mimeType = selectedFile?.type || 'text/plain';
      const cataloguePayload = products.map((p) => ({
        sku: p.sku,
        name: p.name,
        productId: p.id,
      }));

      const res = await fetch('/api/admin/analyze-price-source', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          sourceName: sourceName.trim() || selectedFile?.name || 'Uploaded Source',
          mimeType,
          base64Data: filePreviewDataUrl || undefined,
          rawText: rawText.trim() || undefined,
          catalogue: cataloguePayload,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        showToast(data.error || 'Analysis failed.', 'error');
        return;
      }

      const extracted = Array.isArray(data.items) ? data.items : [];
      if (extracted.length === 0) {
        showToast('No pricing rows detected in this source.', 'error');
        return;
      }

      const sourceType: PriceVerificationRecord['sourceType'] = mimeType.startsWith('image/')
        ? 'image'
        : mimeType === 'application/pdf'
          ? 'pdf'
          : mimeType === 'text/csv'
            ? 'csv'
            : 'text';

      let savedCount = 0;
      for (const row of extracted) {
        const matchedProd = products.find(
          (p) => p.sku.toUpperCase() === String(row.matchedSku || '').toUpperCase()
        );
        const weightStr = String(row.weight || 'Standard').trim();
        const existingVar = matchedProd?.variants?.find(
          (v) => v.weight.trim().toLowerCase() === weightStr.toLowerCase()
        );
        const existingPrice = existingVar ? (existingVar.salePrice ?? existingVar.price ?? null) : null;
        const proposedPrice =
          typeof row.proposedPrice === 'number' && row.proposedPrice >= 0 ? row.proposedPrice : null;

        let computedStatus: PriceVerificationStatus = ALL_STATUSES.includes(row.status)
          ? (row.status as PriceVerificationStatus)
          : 'Price Extracted';

        let conflictReason = String(row.conflictReason || '').trim();
        if (!matchedProd) {
          computedStatus = 'Manual Verification Required';
          conflictReason = conflictReason || 'SKU not matched automatically — select product manually.';
        } else if (existingPrice !== null && proposedPrice !== null && existingPrice !== proposedPrice) {
          computedStatus = 'Conflict Detected';
          conflictReason =
            conflictReason ||
            `Differs from live price (Existing ₹${existingPrice} vs Proposed ₹${proposedPrice}).`;
        }

        await savePriceVerification(
          {
            id: '',
            productId: matchedProd?.id,
            sku: matchedProd?.sku || String(row.matchedSku || 'UNMATCHED').slice(0, 40),
            productName: matchedProd?.name || String(row.productName || 'Unknown Product').slice(0, 180),
            variantLabel: String(row.variantLabel || `${weightStr} Pack`).slice(0, 120),
            weight: weightStr,
            existingPrice,
            proposedPrice,
            proposedMrp: typeof row.proposedMrp === 'number' ? row.proposedMrp : null,
            sourceName: sourceName.trim() || selectedFile?.name || 'Uploaded Source',
            sourceType,
            extractedRawText: String(row.extractedRawText || '').slice(0, 1500),
            conflictReason,
            status: computedStatus,
            confidence: typeof row.confidence === 'number' ? row.confidence : 0.85,
          },
          true
        );
        savedCount++;
      }

      showToast(
        `Extracted ${savedCount} price item(s) into the Verification Queue. Review & approve before publishing.`
      );
      setSourceName('');
      setRawText('');
      setSelectedFile(null);
      setFilePreviewDataUrl('');
      await loadAll();
      setActiveTab('queue');
    } catch {
      showToast('Failed to contact AI extraction service.', 'error');
    } finally {
      setAnalyzing(false);
    }
  };

  const openEditor = (rec: PriceVerificationRecord) => {
    setEditingId(rec.id);
    const matched =
      products.find((p) => p.id === rec.productId || p.sku === rec.sku) || products[0];
    setEditProductId(matched?.id || '');
    setEditWeight(rec.weight);
    setEditVariantLabel(rec.variantLabel || `${rec.weight} Pack`);
    setEditPrice(rec.proposedPrice !== null && rec.proposedPrice !== undefined ? String(rec.proposedPrice) : '');
    setEditMrp(rec.proposedMrp !== null && rec.proposedMrp !== undefined ? String(rec.proposedMrp) : '');
    setEditStatus(rec.status);
    setEditConflict(rec.conflictReason || '');
  };

  const handleSaveDraftVerification = async (rec: PriceVerificationRecord) => {
    const matchedProd = products.find((p) => p.id === editProductId);
    const parsedPrice = editPrice.trim() ? Number(editPrice) : null;
    const parsedMrp = editMrp.trim() ? Number(editMrp) : null;

    try {
      await savePriceVerification(
        {
          ...rec,
          productId: matchedProd?.id || rec.productId,
          sku: matchedProd?.sku || rec.sku,
          productName: matchedProd?.name || rec.productName,
          weight: editWeight.trim() || rec.weight,
          variantLabel: editVariantLabel.trim() || `${editWeight.trim()} Pack`,
          proposedPrice: Number.isFinite(parsedPrice) ? parsedPrice : null,
          proposedMrp: Number.isFinite(parsedMrp) ? parsedMrp : null,
          status: editStatus,
          conflictReason: editConflict.trim(),
          reviewedBy: user?.email || 'admin',
        },
        false
      );
      showToast('Verification record updated.');
      setEditingId(null);
      await loadAll();
    } catch {
      showToast('Failed to update verification record.', 'error');
    }
  };

  const handleApproveAndPublish = async (rec: PriceVerificationRecord) => {
    const matchedProd = products.find((p) => p.id === editProductId || p.sku === rec.sku);
    const parsedPrice = Number(editPrice);
    const parsedMrp = editMrp.trim() ? Number(editMrp) : null;

    if (!matchedProd) {
      showToast('Select a valid official DIVINE ORGANICS product before publishing.', 'error');
      return;
    }
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      showToast('Enter a verified positive INR price before publishing.', 'error');
      return;
    }

    setPublishing(true);
    try {
      await approveAndPublishPriceVerification({
        verification: rec,
        product: matchedProd,
        approvedPrice: parsedPrice,
        approvedMrp: parsedMrp && parsedMrp > parsedPrice ? parsedMrp : null,
        weight: editWeight.trim() || rec.weight,
        variantLabel: editVariantLabel.trim() || `${editWeight.trim()} Pack`,
        adminEmail: user?.email || 'admin@divineorganics',
      });
      showToast(`Published ₹${parsedPrice} for ${matchedProd.name} (${editWeight}) & logged audit trail.`);
      setEditingId(null);
      await Promise.all([loadAll(), refreshData(true)]);
    } catch {
      showToast('Failed to publish verified price.', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const handleRejectRecord = async (rec: PriceVerificationRecord) => {
    const matchedProd = products.find((p) => p.id === rec.productId || p.sku === rec.sku);
    try {
      if (matchedProd) {
        await recordPriceHistoryEntry({
          productId: matchedProd.id,
          sku: matchedProd.sku,
          productName: matchedProd.name,
          variantName: rec.variantLabel,
          weight: rec.weight,
          previousPrice: rec.existingPrice,
          newPrice: rec.proposedPrice,
          source: rec.sourceName,
          approvalStatus: 'Rejected',
          adminEmail: user?.email || 'admin',
          notes: rec.conflictReason || 'Rejected during admin price review.',
        });
      }
      await deletePriceVerification(rec.id);
      showToast('Verification entry rejected and logged in audit history.');
      await loadAll();
    } catch {
      showToast('Could not reject record.', 'error');
    }
  };

  const filteredRecords = useMemo(() => {
    if (statusFilter === 'ALL') return records;
    return records.filter((r) => r.status === statusFilter);
  }, [records, statusFilter]);

  const conflictCount = records.filter(
    (r) => r.status === 'Conflict Detected' || r.status === 'Manual Verification Required'
  ).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.12em] text-[#A66A3F] font-semibold">
            Admin Pricing Governance
          </p>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B] mt-0.5">
            Price Verification &amp; Audit Trail
          </h1>
          <p className="text-xs sm:text-sm text-[#263D2B]/75 mt-1">
            AI-assisted extraction from price sheets, conflict flagging, manual approval, and immutable
            price history. Prices never auto-publish without admin approval.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void seedFlaggedPriceSheetItems()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#263D2B] text-[#F5E3D8] text-xs font-medium hover:bg-[#1D3021] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Load Flagged Sheet Items (4)</span>
          </button>
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#263D2B]/25 text-[#263D2B] text-xs font-medium hover:bg-[#ECD4C5] transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <div className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-4">
          <p className="text-xs text-[#F5E3D8]/70">Queue Items</p>
          <p className="font-serif text-2xl mt-1 tabular-nums">{records.length}</p>
        </div>
        <div className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-4">
          <p className="text-xs text-[#F5E3D8]/70">Conflicts / Manual Review Needed</p>
          <p className="font-serif text-2xl mt-1 tabular-nums text-[#F5E3D8]">{conflictCount}</p>
        </div>
        <div className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-4">
          <p className="text-xs text-[#F5E3D8]/70">Audit Trail Entries</p>
          <p className="font-serif text-2xl mt-1 tabular-nums">{history.length}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#263D2B]/15 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('queue')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'queue'
              ? 'bg-[#A66A3F] text-[#F5E3D8]'
              : 'bg-[#ECD4C5] text-[#263D2B] hover:bg-[#263D2B]/10'
          }`}
        >
          <ShieldCheck className="w-4 h-4" />
          <span>Verification Queue ({records.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('upload')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'upload'
              ? 'bg-[#A66A3F] text-[#F5E3D8]'
              : 'bg-[#ECD4C5] text-[#263D2B] hover:bg-[#263D2B]/10'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>Upload &amp; AI Extract</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors ${
            activeTab === 'audit'
              ? 'bg-[#A66A3F] text-[#F5E3D8]'
              : 'bg-[#ECD4C5] text-[#263D2B] hover:bg-[#263D2B]/10'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Price Audit Trail ({history.length})</span>
        </button>
      </div>

      {/* TAB 1: VERIFICATION QUEUE */}
      {activeTab === 'queue' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#263D2B]/80">Filter Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-lg bg-[#ECD4C5] border border-[#263D2B]/25 px-3 py-1.5 text-xs text-[#263D2B]"
            >
              <option value="ALL">All Statuses ({records.length})</option>
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-8 text-center">
              <FileSpreadsheet className="w-9 h-9 text-[#A66A3F] mx-auto mb-3" />
              <p className="font-serif text-lg">No items in this verification view</p>
              <p className="text-xs text-[#F5E3D8]/75 mt-1 max-w-md mx-auto">
                Click "Load Flagged Sheet Items (4)" above to review the flagged Rajma and Oil
                pricing conflicts, or upload a new price sheet in the Upload &amp; AI Extract tab.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRecords.map((rec) => {
                const isEditing = editingId === rec.id;
                const isFlagged =
                  rec.status === 'Conflict Detected' ||
                  rec.status === 'Manual Verification Required';

                return (
                  <div
                    key={rec.id}
                    className="rounded-xl border border-[#263D2B]/20 bg-[#263D2B] text-[#F5E3D8] overflow-hidden"
                  >
                    <div className="p-4 sm:p-5 flex flex-col lg:flex-row gap-4 justify-between">
                      <div className="space-y-2 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#1D3021] text-[#F5E3D8]">
                            {rec.sku}
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded ${
                              rec.status === 'Published'
                                ? 'bg-[#F5E3D8] text-[#263D2B]'
                                : isFlagged
                                  ? 'bg-[#A66A3F] text-[#F5E3D8]'
                                  : 'bg-[#1D3021] text-[#F5E3D8]'
                            }`}
                          >
                            {rec.status}
                          </span>
                          <span className="text-xs text-[#F5E3D8]/70">{rec.sourceName}</span>
                        </div>

                        <h3 className="font-serif text-lg text-[#F5E3D8]">
                          {rec.productName} · <span className="text-[#F5E3D8]/85">{rec.weight}</span>
                        </h3>

                        <div className="flex flex-wrap gap-6 text-xs sm:text-sm pt-1">
                          <div>
                            <span className="text-[#F5E3D8]/65 block text-[11px]">Existing Live Price</span>
                            <span className="font-semibold tabular-nums">
                              {rec.existingPrice !== null && rec.existingPrice !== undefined
                                ? formatInr(rec.existingPrice)
                                : 'Not set'}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#F5E3D8]/65 block text-[11px]">Proposed Extracted Price</span>
                            <span className="font-semibold tabular-nums">
                              {rec.proposedPrice !== null && rec.proposedPrice !== undefined
                                ? formatInr(rec.proposedPrice)
                                : 'Pending'}
                            </span>
                          </div>
                          {rec.proposedMrp && (
                            <div>
                              <span className="text-[#F5E3D8]/65 block text-[11px]">Proposed MRP</span>
                              <span className="font-semibold tabular-nums">
                                {formatInr(rec.proposedMrp)}
                              </span>
                            </div>
                          )}
                        </div>

                        {rec.conflictReason && (
                          <div className="mt-2 rounded-lg bg-[#A66A3F]/25 border border-[#A66A3F] px-3 py-2 text-xs text-[#F5E3D8] flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#F5E3D8]" />
                            <span>{rec.conflictReason}</span>
                          </div>
                        )}

                        {rec.extractedRawText && (
                          <p className="text-[11px] font-mono text-[#F5E3D8]/70 bg-[#1D3021] px-3 py-2 rounded">
                            Source Text: {rec.extractedRawText}
                          </p>
                        )}
                      </div>

                      {/* Source Image Thumbnail if available */}
                      {isSafeMediaUrl(rec.sourcePreviewUrl) && (
                        <div className="w-full lg:w-44 shrink-0">
                          <a
                            href={rec.sourcePreviewUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block rounded-lg overflow-hidden border border-[#F5E3D8]/20 bg-[#1D3021]"
                          >
                            <img
                              src={rec.sourcePreviewUrl}
                              alt={rec.sourceName}
                              className="w-full h-32 object-cover"
                            />
                            <div className="px-2 py-1 text-[10px] text-[#F5E3D8]/80 flex items-center gap-1">
                              <ImageIcon className="w-3 h-3" />
                              <span>Open source sheet</span>
                            </div>
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Action Bar or Inline Editor */}
                    <div className="px-4 sm:px-5 py-3 bg-[#1D3021] border-t border-[#F5E3D8]/15">
                      {!isEditing ? (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] text-[#F5E3D8]/65 flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Updated {formatDate(rec.updatedAt)}
                          </span>
                          <div className="flex flex-wrap items-center gap-2">
                            {rec.status !== 'Published' && (
                              <button
                                type="button"
                                onClick={() => openEditor(rec)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold transition-colors"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Verify / Edit &amp; Publish</span>
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleRejectRecord(rec)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#F5E3D8]/30 text-[#F5E3D8] text-xs hover:bg-[#F5E3D8]/10 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-3 py-1">
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                            <div>
                              <label className="block text-[11px] text-[#F5E3D8]/75 mb-1">
                                Official Product (SKU)
                              </label>
                              <select
                                value={editProductId}
                                onChange={(e) => setEditProductId(e.target.value)}
                                className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-2.5 py-1.5 text-xs"
                              >
                                {products.map((p) => (
                                  <option key={p.id} value={p.id}>
                                    {p.sku} — {p.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#F5E3D8]/75 mb-1">
                                Weight / Pack Size
                              </label>
                              <input
                                type="text"
                                value={editWeight}
                                onChange={(e) => setEditWeight(e.target.value)}
                                className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#F5E3D8]/75 mb-1">
                                Verified Selling Price (₹)
                              </label>
                              <input
                                type="number"
                                min="1"
                                value={editPrice}
                                onChange={(e) => setEditPrice(e.target.value)}
                                className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#F5E3D8]/75 mb-1">
                                Optional MRP (₹)
                              </label>
                              <input
                                type="number"
                                min="0"
                                value={editMrp}
                                onChange={(e) => setEditMrp(e.target.value)}
                                placeholder="Leave blank if same"
                                className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div>
                              <label className="block text-[11px] text-[#F5E3D8]/75 mb-1">
                                Verification Status
                              </label>
                              <select
                                value={editStatus}
                                onChange={(e) => setEditStatus(e.target.value as PriceVerificationStatus)}
                                className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-2.5 py-1.5 text-xs"
                              >
                                {ALL_STATUSES.map((st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <label className="block text-[11px] text-[#F5E3D8]/75 mb-1">
                                Reviewer Notes / Conflict Resolution
                              </label>
                              <input
                                type="text"
                                value={editConflict}
                                onChange={(e) => setEditConflict(e.target.value)}
                                placeholder="Note resolution or keep empty when verified"
                                className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-2.5 py-1.5 text-xs"
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="px-3 py-1.5 rounded-lg border border-[#F5E3D8]/30 text-[#F5E3D8] text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSaveDraftVerification(rec)}
                              className="px-3.5 py-1.5 rounded-lg border border-[#F5E3D8]/50 text-[#F5E3D8] text-xs font-medium hover:bg-[#F5E3D8]/10"
                            >
                              Save Status Only
                            </button>
                            <button
                              type="button"
                              disabled={publishing}
                              onClick={() => void handleApproveAndPublish(rec)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-xs font-semibold disabled:opacity-55"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>{publishing ? 'Publishing...' : 'Approve & Publish to Storefront'}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: UPLOAD & AI EXTRACT */}
      {activeTab === 'upload' && (
        <form
          onSubmit={handleAnalyzeSource}
          className="rounded-xl bg-[#263D2B] text-[#F5E3D8] p-5 sm:p-6 space-y-5 border border-[#263D2B]/20"
        >
          <div>
            <h2 className="font-serif text-xl text-[#F5E3D8]">
              Upload Price Source for AI-Assisted Verification
            </h2>
            <p className="text-xs text-[#F5E3D8]/75 mt-1">
              Upload a product price sheet image, WhatsApp screenshot, PDF catalogue, CSV, or paste
              a price list. Extracted entries enter the Verification Queue and are NEVER published
              without your explicit approval.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#F5E3D8]/85 mb-1.5">
                Source Title / Batch Reference
              </label>
              <input
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                placeholder="e.g., November Spices Price Sheet"
                className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#F5E3D8]/85 mb-1.5">
                Upload File (JPG, PNG, WebP, PDF, CSV, TXT)
              </label>
              <label className="flex items-center justify-center gap-2 w-full rounded-lg border border-dashed border-[#F5E3D8]/40 bg-[#1D3021] px-3 py-2 text-xs text-[#F5E3D8] cursor-pointer hover:bg-[#1D3021]/80">
                <Upload className="w-4 h-4 text-[#A66A3F]" />
                <span className="truncate">
                  {selectedFile ? selectedFile.name : 'Choose price source file'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf,.csv,.txt"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          {filePreviewDataUrl && selectedFile?.type.startsWith('image/') && (
            <div className="rounded-lg overflow-hidden border border-[#F5E3D8]/20 max-w-sm bg-[#1D3021]">
              <img src={filePreviewDataUrl} alt="Uploaded preview" className="w-full max-h-56 object-contain" />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-[#F5E3D8]/85 mb-1.5">
              Or Paste Raw Price Text / CSV Rows
            </label>
            <textarea
              rows={5}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Example: Kashmiri Mamra Almonds - 250g ₹599, 500g ₹1099, 1kg ₹1999"
              className="w-full rounded-lg bg-[#F5E3D8] text-[#263D2B] px-3 py-2 text-sm font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={analyzing}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] text-[#F5E3D8] text-sm font-semibold transition-colors disabled:opacity-60"
          >
            <Sparkles className="w-4 h-4" />
            <span>{analyzing ? 'Analyzing Price Source...' : 'Analyze & Queue for Verification'}</span>
          </button>
        </form>
      )}

      {/* TAB 3: IMMUTABLE PRICE AUDIT TRAIL */}
      {activeTab === 'audit' && (
        <div className="rounded-xl bg-[#263D2B] text-[#F5E3D8] overflow-hidden border border-[#263D2B]/20">
          {history.length === 0 ? (
            <div className="p-8 text-center">
              <History className="w-9 h-9 text-[#A66A3F] mx-auto mb-2" />
              <p className="font-serif text-lg">No price history entries recorded yet</p>
              <p className="text-xs text-[#F5E3D8]/75 mt-1">
                Every approved or rejected verification writes an immutable audit record here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#1D3021] text-[#F5E3D8]/80 border-b border-[#F5E3D8]/15">
                  <tr>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Product / SKU</th>
                    <th className="px-4 py-3">Weight</th>
                    <th className="px-4 py-3">Previous</th>
                    <th className="px-4 py-3">New</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Admin &amp; Source</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F5E3D8]/10">
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td className="px-4 py-3 whitespace-nowrap text-[#F5E3D8]/75">
                        {formatDate(h.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#F5E3D8]">{h.productName}</p>
                        <p className="font-mono text-[10px] text-[#F5E3D8]/65">{h.sku}</p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">{h.weight}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {h.previousPrice !== null && h.previousPrice !== undefined
                          ? formatInr(h.previousPrice)
                          : '—'}
                      </td>
                      <td className="px-4 py-3 font-semibold tabular-nums">
                        {h.newPrice !== null && h.newPrice !== undefined
                          ? formatInr(h.newPrice)
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded bg-[#A66A3F] text-[#F5E3D8] text-[10px] font-semibold">
                          {h.approvalStatus}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-[#F5E3D8]">{h.adminEmail}</p>
                        <p className="text-[10px] text-[#F5E3D8]/70 truncate max-w-[200px]">
                          {h.source}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
