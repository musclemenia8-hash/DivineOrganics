import React, { useMemo, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { getProductPriceSummary } from '../lib/validation';
import { ProductCard } from './ProductCard';

interface AllProductsSectionProps {
  initialCount?: number;
  loadStep?: number;
  fixedCategorySlug?: string;
  onlyBestSellers?: boolean;
  heading?: string;
  subheading?: string;
}

type SortOption = 'default' | 'price_asc' | 'price_desc' | 'newest';
type PriceBand = 'all' | 'under_500' | '500_1500' | 'above_1500' | 'on_request';
type AvailabilityFilter = 'all' | 'in_stock' | 'enquiry_only' | 'out_of_stock';

export const AllProductsSection: React.FC<AllProductsSectionProps> = ({
  initialCount = 6,
  loadStep = 8,
  fixedCategorySlug,
  onlyBestSellers = false,
  heading = 'All Products',
  subheading = 'Explore the complete Divine Organics collection by category, SKU, price, and availability.',
}) => {
  const { products, categories } = useStore();
  const [visibleCount, setVisibleCount] = useState(initialCount);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(fixedCategorySlug || 'all');
  const [priceBand, setPriceBand] = useState<PriceBand>('all');
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [filtersExpanded, setFiltersExpanded] = useState(false);

  const activeCategories = categories.filter((c) => c.active);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const catFilter = fixedCategorySlug || selectedCategory;

    const list = products.filter((p) => {
      if (p.status !== 'active') return false;
      if (onlyBestSellers && !p.isBestSeller) return false;
      if (catFilter !== 'all' && p.categorySlug !== catFilter) return false;
      if (availability !== 'all' && p.availability !== availability) return false;

      if (q) {
        const hay = `${p.name} ${p.sku} ${p.categoryName || ''} ${p.origin || ''} ${p.shortDescription || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }

      if (priceBand !== 'all') {
        const summary = getProductPriceSummary(p.variants);
        if (priceBand === 'on_request') {
          if (summary.hasPrice) return false;
        } else {
          if (!summary.hasPrice || summary.minPrice === null) return false;
          if (priceBand === 'under_500' && summary.minPrice >= 500) return false;
          if (priceBand === '500_1500' && (summary.minPrice < 500 || summary.minPrice > 1500))
            return false;
          if (priceBand === 'above_1500' && summary.minPrice <= 1500) return false;
        }
      }

      return true;
    });

    if (sortBy === 'price_asc') {
      return [...list].sort((a, b) => {
        const pa = getProductPriceSummary(a.variants).minPrice ?? Number.MAX_SAFE_INTEGER;
        const pb = getProductPriceSummary(b.variants).minPrice ?? Number.MAX_SAFE_INTEGER;
        return pa - pb;
      });
    }
    if (sortBy === 'price_desc') {
      return [...list].sort((a, b) => {
        const pa = getProductPriceSummary(a.variants).maxPrice ?? -1;
        const pb = getProductPriceSummary(b.variants).maxPrice ?? -1;
        return pb - pa;
      });
    }
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => (b.serial ?? 0) - (a.serial ?? 0));
    }

    return list;
  }, [products, searchQuery, selectedCategory, fixedCategorySlug, onlyBestSellers, availability, priceBand, sortBy]);

  const visibleProducts = filteredProducts.slice(0, visibleCount);
  const remaining = Math.max(0, filteredProducts.length - visibleCount);
  const nextBatchSize = Math.min(loadStep, remaining);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    (!fixedCategorySlug && selectedCategory !== 'all') ||
    priceBand !== 'all' ||
    availability !== 'all' ||
    sortBy !== 'default';

  const resetFilters = () => {
    setSearchQuery('');
    if (!fixedCategorySlug) setSelectedCategory('all');
    setPriceBand('all');
    setAvailability('all');
    setSortBy('default');
    setVisibleCount(initialCount);
  };

  return (
    <section className="w-full py-10 sm:py-14 bg-[#F5E3D8] border-t border-[#263D2B]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#263D2B]">{heading}</h2>
            <p className="mt-1.5 text-sm text-[#263D2B]/75">{subheading}</p>
          </div>
          <p className="text-xs text-[#A66A3F] font-medium tabular-nums">
            Showing {visibleProducts.length} of {filteredProducts.length} products
          </p>
        </div>

        {/* Functional Search + Filter & Sort Bar */}
        <div className="mb-6 pb-5 border-b border-[#263D2B]/15 space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A66A3F] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(initialCount);
                }}
                placeholder="Search by product name or SKU (e.g., Saffron, DRY-ALM-005)..."
                aria-label="Filter products by name or SKU"
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] placeholder:text-[#263D2B]/55 focus:outline-none focus:border-[#A66A3F]"
              />
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setFiltersExpanded((v) => !v)}
                className="sm:hidden flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-[#263D2B]/20 bg-[#ECD4C5] text-xs font-medium text-[#263D2B]"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-[#A66A3F]" />
                <span>Filters</span>
              </button>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Sort products"
                className="flex-1 sm:flex-none px-3.5 py-2.5 text-xs sm:text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] focus:outline-none focus:border-[#A66A3F]"
              >
                <option value="default">Sort: Catalogue Order</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="newest">Newest Additions</option>
              </select>
            </div>
          </div>

          <div
            className={`${
              filtersExpanded ? 'grid' : 'hidden sm:grid'
            } grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1`}
          >
            {!fixedCategorySlug && (
              <select
                value={selectedCategory}
                onChange={(e) => {
                  setSelectedCategory(e.target.value);
                  setVisibleCount(initialCount);
                }}
                aria-label="Filter by category"
                className="px-3.5 py-2 text-xs sm:text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] focus:outline-none focus:border-[#A66A3F]"
              >
                <option value="all">All Categories ({activeCategories.length})</option>
                {activeCategories.map((cat) => (
                  <option key={cat.id} value={cat.slug}>
                    {cat.name}
                  </option>
                ))}
              </select>
            )}

            <select
              value={priceBand}
              onChange={(e) => {
                setPriceBand(e.target.value as PriceBand);
                setVisibleCount(initialCount);
              }}
              aria-label="Filter by price range"
              className="px-3.5 py-2 text-xs sm:text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] focus:outline-none focus:border-[#A66A3F]"
            >
              <option value="all">All Price Ranges</option>
              <option value="under_500">Under ₹500</option>
              <option value="500_1500">₹500 – ₹1,500</option>
              <option value="above_1500">Above ₹1,500</option>
              <option value="on_request">Price on Request</option>
            </select>

            <select
              value={availability}
              onChange={(e) => {
                setAvailability(e.target.value as AvailabilityFilter);
                setVisibleCount(initialCount);
              }}
              aria-label="Filter by availability"
              className="px-3.5 py-2 text-xs sm:text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] focus:outline-none focus:border-[#A66A3F]"
            >
              <option value="all">All Availability</option>
              <option value="in_stock">Available</option>
              <option value="enquiry_only">On Enquiry</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>

          {hasActiveFilters && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#A66A3F] hover:text-[#8C5630]"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear all filters</span>
              </button>
            </div>
          )}
        </div>

        {/* Product Grid or Clean Empty State */}
        {visibleProducts.length === 0 ? (
          <div className="py-12 px-6 text-center rounded-xl border border-[#263D2B]/20 bg-[#263D2B] text-[#F5E3D8]">
            <p className="font-serif text-lg text-[#F5E3D8]">No matching products found</p>
            <p className="mt-1 text-sm text-[#F5E3D8]/75">
              Try adjusting your search term, SKU, category, or price filter.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 px-5 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630]"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
            {visibleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}

        {/* Load More (+8 per click) */}
        {remaining > 0 && (
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + loadStep)}
              className="px-7 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630] transition-colors"
            >
              Load More ({nextBatchSize} more · {remaining} remaining)
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
