import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { deleteProduct, saveProduct, uploadMediaFile } from '../../lib/storeService';
import { getProductPriceSummary, isSafeMediaUrl, sanitizeSku, slugify } from '../../lib/validation';
import { PRODUCT_IMAGE_SLOTS, Product, ProductImageSlotKey, ProductVariant } from '../../types';

const emptyVariant = (sku: string, idx: number): ProductVariant => ({
  id: `var-${Date.now()}-${idx}`,
  name: idx === 0 ? '250 g' : '500 g',
  weight: idx === 0 ? '250 g' : '500 g',
  price: null,
  salePrice: null,
  variantSku: sku ? `${sku}-${idx + 1}` : '',
  inventory: null,
  available: true,
});

export const AdminProducts: React.FC = () => {
  const { products, categories, refreshData, showToast } = useStore();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [editing, setEditing] = useState<Product | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingSlot, setUploadingSlot] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [highlightsText, setHighlightsText] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (q) {
        const hay = `${p.name} ${p.sku} ${p.categoryName || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, search, catFilter, statusFilter]);

  const openCreate = () => {
    const firstCat = categories[0];
    const draft: Product = {
      id: '',
      sku: '',
      serial: products.length + 5,
      name: '',
      slug: '',
      categoryId: firstCat?.id || '',
      categoryName: firstCat?.name || '',
      categorySlug: firstCat?.slug || '',
      description: '',
      shortDescription: '',
      highlights: [],
      specifications: {},
      ingredients: '',
      origin: '',
      images: {},
      videoUrl: '',
      variants: [emptyVariant('', 0)],
      status: 'active',
      availability: 'in_stock',
      isBestSeller: false,
      bestSellerBadgeText: 'Best Seller',
      seoTitle: '',
      seoDescription: '',
    };
    setIsNew(true);
    setHighlightsText('');
    setFormError('');
    setEditing(draft);
  };

  const openEdit = (prod: Product) => {
    setIsNew(false);
    setFormError('');
    setHighlightsText((prod.highlights || []).join('\n'));
    setEditing({
      ...prod,
      images: { ...(prod.images || {}) },
      variants: (prod.variants && prod.variants.length > 0
        ? prod.variants
        : [emptyVariant(prod.sku, 0)]
      ).map((v) => ({ ...v })),
    });
  };

  const handleSlotUpload = async (slotKey: ProductImageSlotKey, file: File) => {
    if (!editing) return;
    const skuForPath = sanitizeSku(editing.sku || 'UNASSIGNED');
    setUploadingSlot(slotKey);
    try {
      const url = await uploadMediaFile(
        file,
        `products/${skuForPath}/${slotKey}-${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
      );
      setEditing((prev) =>
        prev ? { ...prev, images: { ...(prev.images || {}), [slotKey]: url } } : prev
      );
      showToast(`Uploaded ${slotKey} for ${skuForPath}`);
    } catch {
      showToast('Storage upload failed — you can also paste a direct HTTPS image URL.', 'error');
    } finally {
      setUploadingSlot(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError('');

    const cleanSku = sanitizeSku(editing.sku);
    if (cleanSku.length < 3) {
      setFormError('Enter a valid uppercase SKU (e.g., DRY-ALM-005).');
      return;
    }
    if (editing.name.trim().length < 2) {
      setFormError('Enter a product name.');
      return;
    }

    // Strict duplicate SKU check
    const duplicate = products.find(
      (p) => p.sku.toUpperCase() === cleanSku && p.id !== editing.id
    );
    if (duplicate) {
      setFormError(`Duplicate SKU "${cleanSku}" is already assigned to "${duplicate.name}".`);
      return;
    }

    const cat = categories.find((c) => c.id === editing.categoryId) || categories[0];
    if (!cat) {
      setFormError('Please select a valid category.');
      return;
    }

    setSaving(true);
    try {
      const cleanHighlights = highlightsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean);

      await saveProduct(
        {
          ...editing,
          id: editing.id || `prod-${cleanSku.toLowerCase()}`,
          sku: cleanSku,
          slug: slugify(editing.slug || `${editing.name}-${cleanSku}`),
          categoryId: cat.id,
          categoryName: cat.name,
          categorySlug: cat.slug,
          highlights: cleanHighlights,
        },
        isNew
      );
      await refreshData(true);
      setEditing(null);
      showToast(`Saved ${editing.name} (${cleanSku})`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (prod: Product) => {
    try {
      await deleteProduct(prod.id);
      await refreshData(true);
      showToast(`Deleted ${prod.name} (${prod.sku})`);
    } catch {
      showToast('Could not delete product from Firestore.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Product Management</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Manage SKUs, weight variants, INR pricing, inventory, 5 dedicated image slots, and Best Seller badges.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="self-start sm:self-auto px-4 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#8C5630]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Product</span>
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-[#A66A3F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by product name or SKU..."
            className="w-full pl-10 pr-3.5 py-2.5 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] placeholder:text-[#263D2B]/55 focus:outline-none focus:border-[#A66A3F]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2.5 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="draft">Draft</option>
        </select>
      </div>

      {/* Products Table */}
      <div className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="bg-[#263D2B] text-[#F5E3D8]">
              <tr>
                <th className="py-3 px-4 font-medium">SKU</th>
                <th className="py-3 px-4 font-medium">Product Name</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium">Pricing</th>
                <th className="py-3 px-4 font-medium">Images</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#263D2B]/15">
              {filtered.map((prod) => {
                const summary = getProductPriceSummary(prod.variants);
                const imgCount = PRODUCT_IMAGE_SLOTS.filter((s) =>
                  isSafeMediaUrl(prod.images?.[s.key])
                ).length;
                return (
                  <tr key={prod.id} className="hover:bg-[#F5E3D8]/60">
                    <td className="py-3 px-4 font-mono text-xs text-[#A66A3F] whitespace-nowrap">
                      {prod.sku}
                    </td>
                    <td className="py-3 px-4 font-medium text-[#263D2B]">
                      {prod.name}
                      {prod.isBestSeller && (
                        <span className="ml-2 text-[10px] text-[#A66A3F] font-normal">
                          · Best Seller
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-[#263D2B]/80 whitespace-nowrap">
                      {prod.categoryName}
                    </td>
                    <td className="py-3 px-4 tabular-nums whitespace-nowrap text-[#263D2B] font-medium">
                      {summary.displayText}
                    </td>
                    <td className="py-3 px-4 tabular-nums text-[#263D2B]/75">{imgCount} / 5</td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          prod.status === 'active' ? 'text-[#263D2B]' : 'text-[#A66A3F]'
                        }`}
                      >
                        {prod.status === 'active' ? 'Active' : 'Draft'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-2">
                      <button
                        type="button"
                        onClick={() => openEdit(prod)}
                        className="px-3 py-1.5 rounded bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(prod)}
                        aria-label={`Delete ${prod.name}`}
                        className="p-1.5 rounded text-[#A66A3F] hover:bg-[#F5E3D8]"
                      >
                        <Trash2 className="w-3.5 h-3.5 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Product Editor Modal */}
      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#1D3021]/60 flex items-start justify-center p-3 sm:p-6 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-4xl bg-[#F5E3D8] border border-[#263D2B]/25 rounded-2xl p-5 sm:p-7 my-4 space-y-6 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#263D2B]/15 pb-4">
              <div>
                <h2 className="font-serif text-xl sm:text-2xl text-[#263D2B]">
                  {isNew ? 'Add New Product' : `Edit ${editing.name}`}
                </h2>
                <p className="text-xs text-[#A66A3F] font-mono mt-0.5">
                  SKU: {editing.sku || 'NEW-SKU'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="p-2 rounded-lg text-[#A66A3F] hover:bg-[#ECD4C5]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-lg bg-[#A66A3F]/15 border border-[#A66A3F] text-xs text-[#263D2B]">
                {formError}
              </div>
            )}

            {/* Core Identity */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Unique SKU *
                </label>
                <input
                  type="text"
                  required
                  value={editing.sku}
                  onChange={(e) => setEditing({ ...editing, sku: sanitizeSku(e.target.value) })}
                  placeholder="DRY-ALM-005"
                  className="w-full px-3 py-2 text-sm font-mono uppercase rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">Category *</label>
                <select
                  value={editing.categoryId}
                  onChange={(e) => setEditing({ ...editing, categoryId: e.target.value })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">Status</label>
                <select
                  value={editing.status}
                  onChange={(e) =>
                    setEditing({ ...editing, status: e.target.value as 'active' | 'draft' })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                >
                  <option value="active">Active (Published)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Availability
                </label>
                <select
                  value={editing.availability}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      availability: e.target.value as 'in_stock' | 'out_of_stock' | 'enquiry_only',
                    })
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                >
                  <option value="in_stock">In Stock</option>
                  <option value="enquiry_only">Enquiry Only</option>
                  <option value="out_of_stock">Out of Stock</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#263D2B]">
                <input
                  type="checkbox"
                  checked={editing.isBestSeller}
                  onChange={(e) => setEditing({ ...editing, isBestSeller: e.target.checked })}
                />
                <span>Show in Best Sellers section</span>
              </label>
              {editing.isBestSeller && (
                <input
                  type="text"
                  maxLength={40}
                  value={editing.bestSellerBadgeText || ''}
                  onChange={(e) => setEditing({ ...editing, bestSellerBadgeText: e.target.value })}
                  placeholder="Badge text (e.g., Best Seller)"
                  className="px-3 py-1.5 text-xs rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              )}
            </div>

            {/* 5 Dedicated Product Image Slots (Strictly Mapped to SKU) */}
            <div className="space-y-3 pt-4 border-t border-[#263D2B]/15">
              <div>
                <h3 className="font-serif text-lg text-[#263D2B]">
                  5 Dedicated Image Slots ({editing.sku || 'SKU'})
                </h3>
                <p className="text-xs text-[#263D2B]/75">
                  Upload images to Firebase Storage or paste direct HTTPS URLs. Slots are strictly
                  bound to this product SKU.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {PRODUCT_IMAGE_SLOTS.map((slot) => {
                  const currentUrl = editing.images?.[slot.key] || '';
                  return (
                    <div
                      key={slot.key}
                      className="p-3 rounded-xl bg-[#ECD4C5] border border-[#263D2B]/20 space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-medium text-[#263D2B]">
                          {slot.label}
                        </span>
                        {currentUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              const next = { ...(editing.images || {}) };
                              delete next[slot.key];
                              setEditing({ ...editing, images: next });
                            }}
                            className="text-[11px] text-[#A66A3F] hover:underline"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <p className="text-[11px] text-[#263D2B]/70">{slot.hint}</p>

                      {isSafeMediaUrl(currentUrl) && (
                        <img
                          src={currentUrl}
                          alt={slot.label}
                          referrerPolicy="no-referrer"
                          className="w-full h-24 object-cover rounded-lg border border-[#263D2B]/20"
                        />
                      )}

                      <input
                        type="url"
                        value={currentUrl}
                        onChange={(e) =>
                          setEditing({
                            ...editing,
                            images: { ...(editing.images || {}), [slot.key]: e.target.value },
                          })
                        }
                        placeholder="Paste image URL..."
                        className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
                      />

                      <label className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium cursor-pointer hover:bg-[#8C5630]">
                        <Upload className="w-3.5 h-3.5" />
                        <span>
                          {uploadingSlot === slot.key ? 'Uploading...' : 'Upload Image'}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void handleSlotUpload(slot.key, f);
                          }}
                        />
                      </label>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Weight Variants & Pricing */}
            <div className="space-y-3 pt-4 border-t border-[#263D2B]/15">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-lg text-[#263D2B]">Weight Variants &amp; Pricing (₹ INR)</h3>
                  <p className="text-xs text-[#263D2B]/75">
                    Leave price blank to display “Price on request” until confirmed.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      variants: [
                        ...(editing.variants || []),
                        emptyVariant(editing.sku, (editing.variants || []).length),
                      ],
                    })
                  }
                  className="px-3 py-1.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
                >
                  + Add Variant
                </button>
              </div>

              <div className="space-y-2.5">
                {(editing.variants || []).map((v, idx) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-xl bg-[#ECD4C5] border border-[#263D2B]/20 grid grid-cols-2 sm:grid-cols-6 gap-2.5 items-end"
                  >
                    <div>
                      <label className="block text-[11px] text-[#263D2B]/80 mb-1">Weight</label>
                      <input
                        type="text"
                        value={v.weight}
                        onChange={(e) => {
                          const next = [...(editing.variants || [])];
                          next[idx] = { ...v, weight: e.target.value, name: e.target.value };
                          setEditing({ ...editing, variants: next });
                        }}
                        placeholder="250 g"
                        className="w-full px-2.5 py-1.5 text-xs rounded bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#263D2B]/80 mb-1">Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={v.price ?? ''}
                        onChange={(e) => {
                          const next = [...(editing.variants || [])];
                          next[idx] = {
                            ...v,
                            price: e.target.value === '' ? null : Number(e.target.value),
                          };
                          setEditing({ ...editing, variants: next });
                        }}
                        placeholder="Optional"
                        className="w-full px-2.5 py-1.5 text-xs tabular-nums rounded bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#263D2B]/80 mb-1">Sale Price (₹)</label>
                      <input
                        type="number"
                        min="0"
                        value={v.salePrice ?? ''}
                        onChange={(e) => {
                          const next = [...(editing.variants || [])];
                          next[idx] = {
                            ...v,
                            salePrice: e.target.value === '' ? null : Number(e.target.value),
                          };
                          setEditing({ ...editing, variants: next });
                        }}
                        placeholder="Optional"
                        className="w-full px-2.5 py-1.5 text-xs tabular-nums rounded bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#263D2B]/80 mb-1">Variant SKU</label>
                      <input
                        type="text"
                        value={v.variantSku || ''}
                        onChange={(e) => {
                          const next = [...(editing.variants || [])];
                          next[idx] = { ...v, variantSku: sanitizeSku(e.target.value) };
                          setEditing({ ...editing, variants: next });
                        }}
                        className="w-full px-2.5 py-1.5 text-xs font-mono rounded bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#263D2B]/80 mb-1">Stock Qty</label>
                      <input
                        type="number"
                        min="0"
                        value={v.inventory ?? ''}
                        onChange={(e) => {
                          const next = [...(editing.variants || [])];
                          next[idx] = {
                            ...v,
                            inventory: e.target.value === '' ? null : Number(e.target.value),
                          };
                          setEditing({ ...editing, variants: next });
                        }}
                        placeholder="Qty"
                        className="w-full px-2.5 py-1.5 text-xs tabular-nums rounded bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B]"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2 pb-1">
                      <label className="inline-flex items-center gap-1.5 text-[11px] text-[#263D2B]">
                        <input
                          type="checkbox"
                          checked={v.available}
                          onChange={(e) => {
                            const next = [...(editing.variants || [])];
                            next[idx] = { ...v, available: e.target.checked };
                            setEditing({ ...editing, variants: next });
                          }}
                        />
                        <span>Active</span>
                      </label>
                      {(editing.variants || []).length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...editing,
                              variants: (editing.variants || []).filter((_, i) => i !== idx),
                            })
                          }
                          className="text-xs text-[#A66A3F] hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Descriptions, Origin, Ingredients, SEO */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#263D2B]/15">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Product Description
                </label>
                <textarea
                  rows={4}
                  value={editing.description || ''}
                  onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  placeholder="Authentic, accurate description without unverified medicinal or certification claims..."
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  Highlights (one per line)
                </label>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  placeholder="Hand-selected kernels&#10;Packed in protective jar"
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-[#263D2B] mb-1">Origin</label>
                  <input
                    type="text"
                    value={editing.origin || ''}
                    onChange={(e) => setEditing({ ...editing, origin: e.target.value })}
                    placeholder="e.g., Kashmir"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#263D2B] mb-1">
                    Ingredients
                  </label>
                  <input
                    type="text"
                    value={editing.ingredients || ''}
                    onChange={(e) => setEditing({ ...editing, ingredients: e.target.value })}
                    placeholder="Single-origin natural ingredients"
                    className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">SEO Title</label>
                <input
                  type="text"
                  maxLength={160}
                  value={editing.seoTitle || ''}
                  onChange={(e) => setEditing({ ...editing, seoTitle: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">
                  SEO Description
                </label>
                <input
                  type="text"
                  maxLength={320}
                  value={editing.seoDescription || ''}
                  onChange={(e) => setEditing({ ...editing, seoDescription: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#263D2B]/15">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2.5 rounded-lg border border-[#263D2B]/25 text-xs sm:text-sm font-medium text-[#263D2B] hover:bg-[#ECD4C5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium hover:bg-[#8C5630] disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
