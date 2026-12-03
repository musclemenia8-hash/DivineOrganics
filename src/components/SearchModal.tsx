import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { getPrimaryProductImage, useStore } from '../context/StoreContext';
import { getProductPriceSummary } from '../lib/validation';
import { MediaSlotVisual } from './MediaSlotVisual';

export const SearchModal: React.FC = () => {
  const { searchOpen, setSearchOpen, products, categories } = useStore();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (searchOpen) {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    } else {
      setQuery('');
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen, setSearchOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return products
      .filter((p) => {
        if (p.status !== 'active') return false;
        const hay = `${p.name} ${p.sku} ${p.categoryName || ''} ${p.origin || ''} ${p.shortDescription || ''} ${p.ingredients || ''}`.toLowerCase();
        return hay.includes(q);
      })
      .slice(0, 12);
  }, [products, query]);

  const matchedCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories.filter((c) => c.active).slice(0, 5);
    return categories.filter(
      (c) => c.active && `${c.name} ${c.description || ''}`.toLowerCase().includes(q)
    );
  }, [categories, query]);

  if (!searchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center pt-12 sm:pt-20 px-4 bg-[#1D3021]/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Search Divine Organics catalogue"
      onClick={(e) => {
        if (e.target === e.currentTarget) setSearchOpen(false);
      }}
    >
      <div className="w-full max-w-2xl bg-[#F5E3D8] border border-[#263D2B]/20 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#263D2B]/15 bg-[#ECD4C5]">
          <Search className="w-5 h-5 text-[#A66A3F] shrink-0" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, SKU (e.g., SAF-KES-018), or category..."
            className="flex-1 bg-transparent text-sm sm:text-base text-[#263D2B] placeholder:text-[#263D2B]/55 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setSearchOpen(false)}
            aria-label="Close search"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A66A3F] hover:bg-[#F5E3D8]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-4 sm:p-5 space-y-5">
          {!query.trim() ? (
            <div>
              <p className="text-xs font-medium text-[#A66A3F] mb-2.5">Popular Categories</p>
              <div className="flex flex-wrap gap-2">
                {matchedCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    to={`/categories/${cat.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-[#263D2B] text-xs font-medium text-[#F5E3D8] hover:bg-[#A66A3F] transition-colors"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
              <p className="mt-5 text-xs font-medium text-[#A66A3F] mb-2.5">Quick Suggestions</p>
              <div className="flex flex-wrap gap-2">
                {['Kashmiri Saffron', 'Acacia Honey', 'Mamra Almonds', 'Walnuts', 'Green Cardamom', 'Shilajit'].map(
                  (term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="px-3 py-1.5 rounded-lg border border-[#263D2B]/20 bg-[#ECD4C5] text-xs text-[#263D2B] hover:border-[#A66A3F] hover:text-[#A66A3F]"
                    >
                      {term}
                    </button>
                  )
                )}
              </div>
            </div>
          ) : results.length === 0 && matchedCategories.length === 0 ? (
            <div className="py-10 text-center">
              <p className="font-serif text-lg text-[#263D2B]">No products found for “{query}”</p>
              <p className="mt-1 text-xs sm:text-sm text-[#263D2B]/75">
                Check the spelling or search by category name or product SKU.
              </p>
            </div>
          ) : (
            <>
              {matchedCategories.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#A66A3F] mb-2">Matching Categories</p>
                  <div className="flex flex-wrap gap-2">
                    {matchedCategories.map((cat) => (
                      <Link
                        key={cat.id}
                        to={`/categories/${cat.slug}`}
                        onClick={() => setSearchOpen(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#263D2B] text-xs font-medium text-[#F5E3D8] hover:bg-[#A66A3F]"
                      >
                        <span>{cat.name}</span>
                        <ArrowRight className="w-3 h-3" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              {results.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#A66A3F] mb-2.5">
                    Products ({results.length})
                  </p>
                  <div className="divide-y divide-[#263D2B]/15">
                    {results.map((prod) => {
                      const priceSummary = getProductPriceSummary(prod.variants);
                      return (
                        <Link
                          key={prod.id}
                          to={`/products/${prod.slug}`}
                          onClick={() => setSearchOpen(false)}
                          className="flex items-center gap-3.5 py-2.5 hover:bg-[#ECD4C5] -mx-2 px-2 rounded-lg transition-colors"
                        >
                          <div className="w-12 h-12 rounded-lg overflow-hidden border border-[#263D2B]/20 shrink-0">
                            <MediaSlotVisual
                              src={getPrimaryProductImage(prod)}
                              alt={prod.name}
                              title={prod.name}
                              variant="product"
                              className="w-full h-full"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="font-serif text-sm font-medium text-[#263D2B] truncate">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-[#263D2B]/70 truncate">
                              {prod.categoryName} · <span className="font-mono">{prod.sku}</span>
                            </p>
                          </div>
                          <p className="text-xs sm:text-sm font-semibold text-[#A66A3F] tabular-nums shrink-0">
                            {priceSummary.displayText}
                          </p>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
