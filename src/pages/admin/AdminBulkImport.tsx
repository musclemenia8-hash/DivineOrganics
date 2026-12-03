import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Download, Upload } from 'lucide-react';
import { useStore } from '../../context/StoreContext';
import { saveProduct } from '../../lib/storeService';
import { sanitizeSku, slugify } from '../../lib/validation';

interface ParsedCsvRow {
  rowNumber: number;
  name: string;
  sku: string;
  category: string;
  description: string;
  weight: string;
  price: number | null;
  inventory: number | null;
  availability: 'in_stock' | 'out_of_stock' | 'enquiry_only';
  isBestSeller: boolean;
  errors: string[];
  existsInDb: boolean;
  matchedCategoryId: string;
  matchedCategoryName: string;
  matchedCategorySlug: string;
}

const SAMPLE_CSV = `name,sku,category,description,weight,price,inventory,availability,best_seller
Kashmiri Mamra Almonds,DRY-ALM-005,Dry Fruits & Nuts,Selected Kashmiri Mamra almonds.,250 g,750,40,in_stock,true
Acacia Honey,HNY-ACA-043,Honey,Pure light golden Kashmir acacia honey.,500 g,650,30,in_stock,true`;

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"' && line[i + 1] === '"') {
      current += '"';
      i++;
    } else if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export const AdminBulkImport: React.FC = () => {
  const { products, categories, refreshData, showToast } = useStore();
  const [csvText, setCsvText] = useState('');
  const [rows, setRows] = useState<ParsedCsvRow[]>([]);
  const [allowOverwrite, setAllowOverwrite] = useState(false);
  const [importing, setImporting] = useState(false);
  const [summaryMsg, setSummaryMsg] = useState('');

  const parseCsv = (text: string) => {
    setCsvText(text);
    setSummaryMsg('');
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      setRows([]);
      return;
    }

    const headers = splitCsvLine(lines[0]).map((h) => h.toLowerCase());
    const idx = (key: string) => headers.indexOf(key);
    const seenSkus = new Set<string>();
    const existingSkuMap = new Map(products.map((p) => [p.sku.toUpperCase(), p]));

    const parsed: ParsedCsvRow[] = lines.slice(1).map((line, i) => {
      const cols = splitCsvLine(line);
      const get = (key: string) => {
        const pos = idx(key);
        return pos >= 0 ? (cols[pos] || '').trim() : '';
      };

      const name = get('name') || get('product_name');
      const sku = sanitizeSku(get('sku'));
      const catInput = get('category');
      const description = get('description');
      const weight = get('weight') || get('variant') || 'Standard';
      const rawPrice = get('price');
      const rawInv = get('inventory');
      const rawAvail = (get('availability') || 'in_stock').toLowerCase();
      const rawBest = (get('best_seller') || get('is_best_seller') || 'false').toLowerCase();

      const errors: string[] = [];
      if (name.length < 2) errors.push('Missing product name');
      if (sku.length < 3) errors.push('Invalid or missing SKU');
      if (sku && seenSkus.has(sku)) errors.push('Duplicate SKU within CSV');
      if (sku) seenSkus.add(sku);

      let price: number | null = null;
      if (rawPrice !== '') {
        const n = Number(rawPrice);
        if (Number.isNaN(n) || n < 0) errors.push('Invalid price value');
        else price = n;
      }

      let inventory: number | null = null;
      if (rawInv !== '') {
        const n = Number(rawInv);
        if (Number.isNaN(n) || n < 0) errors.push('Invalid inventory value');
        else inventory = n;
      }

      const matchedCat = categories.find(
        (c) =>
          c.name.toLowerCase() === catInput.toLowerCase() ||
          c.slug.toLowerCase() === catInput.toLowerCase() ||
          c.id.toLowerCase() === catInput.toLowerCase()
      );
      if (!matchedCat) errors.push(`Unknown category "${catInput || '(empty)'}"`);

      const availability: 'in_stock' | 'out_of_stock' | 'enquiry_only' =
        rawAvail === 'out_of_stock'
          ? 'out_of_stock'
          : rawAvail === 'enquiry_only'
            ? 'enquiry_only'
            : 'in_stock';

      return {
        rowNumber: i + 2,
        name,
        sku,
        category: catInput,
        description,
        weight,
        price,
        inventory,
        availability,
        isBestSeller: rawBest === 'true' || rawBest === 'yes' || rawBest === '1',
        errors,
        existsInDb: existingSkuMap.has(sku),
        matchedCategoryId: matchedCat?.id || '',
        matchedCategoryName: matchedCat?.name || '',
        matchedCategorySlug: matchedCat?.slug || '',
      };
    });

    setRows(parsed);
  };

  const handleFileUpload = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        parseCsv(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const downloadTemplate = () => {
    const blob = new Blob([SAMPLE_CSV], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'divine-organics-bulk-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const validRows = rows.filter((r) => r.errors.length === 0);
  const errorRows = rows.filter((r) => r.errors.length > 0);
  const overwriteRows = validRows.filter((r) => r.existsInDb);

  const handleCommitImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    let importedCount = 0;
    let skippedExisting = 0;

    try {
      const existingBySku = new Map(products.map((p) => [p.sku.toUpperCase(), p]));
      for (const row of validRows) {
        const existing = existingBySku.get(row.sku);
        if (existing && !allowOverwrite) {
          skippedExisting++;
          continue;
        }
        const id = existing?.id || `prod-${row.sku.toLowerCase()}`;
        await saveProduct(
          {
            id,
            sku: row.sku,
            serial: existing?.serial ?? products.length + importedCount + 5,
            name: row.name,
            slug: existing?.slug || slugify(`${row.name}-${row.sku}`),
            categoryId: row.matchedCategoryId,
            categoryName: row.matchedCategoryName,
            categorySlug: row.matchedCategorySlug,
            description: row.description || existing?.description || '',
            shortDescription: existing?.shortDescription || '',
            highlights: existing?.highlights || [],
            specifications: existing?.specifications || {},
            ingredients: existing?.ingredients || '',
            origin: existing?.origin || '',
            // Preserve existing SKU-bound images; never mix images across SKUs
            images: existing?.images || {},
            videoUrl: existing?.videoUrl || '',
            variants: [
              {
                id: `var-${slugify(row.weight) || 'std'}`,
                name: row.weight,
                weight: row.weight,
                price: row.price,
                salePrice: null,
                variantSku: `${row.sku}-${sanitizeSku(row.weight) || 'STD'}`,
                inventory: row.inventory,
                available: row.availability !== 'out_of_stock',
              },
            ],
            status: 'active',
            availability: row.availability,
            isBestSeller: row.isBestSeller,
            bestSellerBadgeText: row.isBestSeller ? 'Best Seller' : '',
            seoTitle: `${row.name} | DIVINE ORGANICS`,
            seoDescription: existing?.seoDescription || '',
          },
          !existing
        );
        importedCount++;
      }

      await refreshData(true);
      setSummaryMsg(
        `Import complete: ${importedCount} product(s) saved.${
          skippedExisting > 0 ? ` ${skippedExisting} existing SKU(s) skipped (overwrite off).` : ''
        }`
      );
      showToast(`Imported ${importedCount} product(s)`);
    } catch {
      showToast('Bulk import encountered an error while writing to Firestore.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl text-[#263D2B]">Bulk CSV Product Import</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Validate SKUs, categories, pricing, and variants with full preview before writing to Firestore.
          </p>
        </div>
        <button
          type="button"
          onClick={downloadTemplate}
          className="self-start sm:self-auto px-4 py-2 rounded-lg border border-[#263D2B]/30 text-[#263D2B] text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 hover:bg-[#ECD4C5]"
        >
          <Download className="w-4 h-4 text-[#A66A3F]" />
          <span>Download CSV Template</span>
        </button>
      </div>

      <div className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="px-4 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer hover:bg-[#8C5630]">
            <Upload className="w-4 h-4" />
            <span>Upload CSV File</span>
            <input
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileUpload(f);
              }}
            />
          </label>
          <span className="text-xs text-[#263D2B]/75">
            Required headers: <span className="font-mono">name, sku, category</span> · Optional:{' '}
            <span className="font-mono">description, weight, price, inventory, availability, best_seller</span>
          </span>
        </div>

        <textarea
          rows={6}
          value={csvText}
          onChange={(e) => parseCsv(e.target.value)}
          placeholder="Or paste CSV content here to preview and validate..."
          className="w-full p-3.5 text-xs font-mono rounded-lg bg-[#F5E3D8] border border-[#263D2B]/20 text-[#263D2B] focus:outline-none focus:border-[#A66A3F]"
        />
      </div>

      {rows.length > 0 && (
        <div className="bg-[#ECD4C5] border border-[#263D2B]/20 rounded-xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-[#263D2B] space-x-4">
              <span>
                Parsed: <strong className="tabular-nums">{rows.length}</strong>
              </span>
              <span className="text-[#263D2B]">
                Valid: <strong className="tabular-nums">{validRows.length}</strong>
              </span>
              <span className="text-[#A66A3F]">
                Errors: <strong className="tabular-nums">{errorRows.length}</strong>
              </span>
              <span className="text-[#263D2B]/75">
                Existing SKUs: <strong className="tabular-nums">{overwriteRows.length}</strong>
              </span>
            </div>

            {overwriteRows.length > 0 && (
              <label className="inline-flex items-center gap-2 text-xs text-[#263D2B] font-medium">
                <input
                  type="checkbox"
                  checked={allowOverwrite}
                  onChange={(e) => setAllowOverwrite(e.target.checked)}
                />
                <span>Confirm overwrite for {overwriteRows.length} existing SKU(s)</span>
              </label>
            )}
          </div>

          <div className="overflow-x-auto border border-[#263D2B]/20 rounded-lg bg-[#F5E3D8]">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#263D2B] text-[#F5E3D8]">
                <tr>
                  <th className="py-2.5 px-3">Row</th>
                  <th className="py-2.5 px-3">SKU</th>
                  <th className="py-2.5 px-3">Product Name</th>
                  <th className="py-2.5 px-3">Category</th>
                  <th className="py-2.5 px-3">Weight / Price</th>
                  <th className="py-2.5 px-3">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#263D2B]/15">
                {rows.map((r) => (
                  <tr key={r.rowNumber}>
                    <td className="py-2.5 px-3 tabular-nums text-[#263D2B]/70">{r.rowNumber}</td>
                    <td className="py-2.5 px-3 font-mono text-[#263D2B]">
                      {r.sku || '—'}
                      {r.existsInDb && (
                        <span className="block text-[10px] text-[#A66A3F]">Existing SKU</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-[#263D2B]">{r.name || '—'}</td>
                    <td className="py-2.5 px-3 text-[#263D2B]/75">{r.matchedCategoryName || r.category}</td>
                    <td className="py-2.5 px-3 tabular-nums text-[#263D2B]">
                      {r.weight} · {r.price !== null ? `₹${r.price}` : 'Pending'}
                    </td>
                    <td className="py-2.5 px-3">
                      {r.errors.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-[#263D2B] font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Ready</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#A66A3F] font-medium">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{r.errors.join('; ')}</span>
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {summaryMsg && (
            <p className="text-sm font-medium text-[#F5E3D8] bg-[#263D2B] px-4 py-2.5 rounded-lg">
              {summaryMsg}
            </p>
          )}

          <div className="flex justify-end">
            <button
              type="button"
              disabled={importing || validRows.length === 0}
              onClick={handleCommitImport}
              className="px-6 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630] disabled:opacity-45"
            >
              {importing
                ? 'Importing Products...'
                : `Confirm & Import ${validRows.length} Valid Row(s)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
