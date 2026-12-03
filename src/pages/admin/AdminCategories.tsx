import React, { useState } from 'react';
import { Plus, Trash2, Upload, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { deleteCategory, saveCategory, uploadMediaFile } from '../../lib/storeService';
import { isSafeMediaUrl, slugify } from '../../lib/validation';
import { Category } from '../../types';

export const AdminCategories: React.FC = () => {
  const { categories, refreshData, showToast } = useStore();
  const [editing, setEditing] = useState<Category | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState<'imageUrl' | 'iconUrl' | null>(null);

  const openNew = () => {
    setIsNew(true);
    setEditing({
      id: '',
      name: '',
      slug: '',
      description: '',
      imageUrl: '',
      iconUrl: '',
      order: categories.length + 1,
      active: true,
    });
  };

  const handleUpload = async (field: 'imageUrl' | 'iconUrl', file: File) => {
    if (!editing) return;
    setUploadingField(field);
    try {
      const url = await uploadMediaFile(
        file,
        `categories/${slugify(editing.name || 'category')}/${field}-${Date.now()}`
      );
      setEditing((prev) => (prev ? { ...prev, [field]: url } : prev));
      showToast('Category image uploaded');
    } catch {
      showToast('Upload failed — you can paste a direct HTTPS URL instead.', 'error');
    } finally {
      setUploadingField(null);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing || editing.name.trim().length < 2) return;
    setSaving(true);
    try {
      const slug = slugify(editing.slug || editing.name);
      await saveCategory(
        {
          ...editing,
          id: editing.id || `cat-${slug}`,
          slug,
        },
        isNew
      );
      await refreshData(true);
      setEditing(null);
      showToast(`Saved category "${editing.name}"`);
    } catch {
      showToast('Failed to save category.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat: Category) => {
    try {
      await deleteCategory(cat.id);
      await refreshData(true);
      showToast(`Deleted category "${cat.name}"`);
    } catch {
      showToast('Failed to delete category.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Category Management</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Updates here dynamically update the Circular Category Carousel and Shop by Category sections.
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="self-start sm:self-auto px-4 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#8C5630]"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-4 flex flex-col justify-between gap-3"
          >
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-[11px] text-[#A66A3F]">
                    Order #{cat.order} · {cat.active ? 'Active' : 'Hidden'}
                  </p>
                  <h2 className="font-serif text-lg text-[#F5E3D8] mt-0.5">{cat.name}</h2>
                  <p className="font-mono text-[11px] text-[#F5E3D8]/70">/categories/{cat.slug}</p>
                </div>
                {isSafeMediaUrl(cat.iconUrl || cat.imageUrl) && (
                  <img
                    src={cat.iconUrl || cat.imageUrl}
                    alt={cat.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-[#F5E3D8]/25"
                  />
                )}
              </div>
              {cat.description && (
                <p className="mt-2 text-xs text-[#F5E3D8]/80 line-clamp-2">{cat.description}</p>
              )}
            </div>

            <div className="pt-3 border-t border-[#F5E3D8]/15 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setIsNew(false);
                  setEditing({ ...cat });
                }}
                className="px-3 py-1.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(cat)}
                className="p-1.5 text-[#F5E3D8]/75 hover:text-[#A66A3F] rounded"
                aria-label={`Delete ${cat.name}`}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div
          className="fixed inset-0 z-50 bg-[#1D3021]/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSave}
            className="w-full max-w-lg bg-[#F5E3D8] border border-[#263D2B]/25 rounded-2xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#263D2B]/15">
              <h2 className="font-serif text-xl text-[#263D2B]">
                {isNew ? 'Add Category' : `Edit ${editing.name}`}
              </h2>
              <button type="button" onClick={() => setEditing(null)}>
                <X className="w-5 h-5 text-[#A66A3F]" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#263D2B] mb-1">Category Name *</label>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    name: e.target.value,
                    slug: isNew ? slugify(e.target.value) : editing.slug,
                  })
                }
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">URL Slug</label>
                <input
                  type="text"
                  required
                  value={editing.slug}
                  onChange={(e) => setEditing({ ...editing, slug: slugify(e.target.value) })}
                  className="w-full px-3 py-2 text-xs font-mono rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1">Display Order</label>
                <input
                  type="number"
                  min="1"
                  value={editing.order}
                  onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) || 1 })}
                  className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#263D2B] mb-1">Short Description</label>
              <textarea
                rows={2}
                value={editing.description || ''}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full px-3 py-2 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
              />
            </div>

            {(['imageUrl', 'iconUrl'] as const).map((field) => (
              <div key={field} className="space-y-1.5">
                <label className="block text-xs font-medium text-[#263D2B]">
                  {field === 'imageUrl' ? 'Category Card Image URL' : 'Circular Carousel Icon URL'}
                </label>
                <div className="flex gap-2">
                  <input
                    type="url"
                    value={editing[field] || ''}
                    onChange={(e) => setEditing({ ...editing, [field]: e.target.value })}
                    placeholder="https://..."
                    className="flex-1 px-3 py-2 text-xs rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B]"
                  />
                  <label className="px-3 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium inline-flex items-center gap-1 cursor-pointer hover:bg-[#8C5630]">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingField === field ? '...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) void handleUpload(field, f);
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}

            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#263D2B]">
              <input
                type="checkbox"
                checked={editing.active}
                onChange={(e) => setEditing({ ...editing, active: e.target.checked })}
              />
              <span>Active (visible on storefront)</span>
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#263D2B]/15">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 rounded-lg border border-[#263D2B]/25 text-xs font-medium text-[#263D2B] hover:bg-[#ECD4C5]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
              >
                {saving ? 'Saving...' : 'Save Category'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
