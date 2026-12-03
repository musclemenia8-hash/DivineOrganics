import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ProductCard } from './ProductCard';

export const BestSellersSection: React.FC = () => {
  const { products } = useStore();
  const [visibleCount, setVisibleCount] = useState(6);

  // Order the 6 signature best sellers first (Honey, Walnut, Saffron, Cardamom, Almond, Cashews) followed by any additional admin-flagged best sellers
  const bestSellers = useMemo(() => {
    const prioritySkus = [
      'HNY-ACA-043',
      'DRY-WAL-006',
      'SAF-KES-018',
      'SPC-GCR-053',
      'DRY-ALM-005',
      'DRY-KAJ-008',
    ];
    return products
      .filter((p) => p.status === 'active' && p.isBestSeller)
      .sort((a, b) => {
        const idxA = prioritySkus.indexOf(a.sku);
        const idxB = prioritySkus.indexOf(b.sku);
        if (idxA !== -1 && idxB !== -1) return idxA - idxB;
        if (idxA !== -1) return -1;
        if (idxB !== -1) return 1;
        return (a.serial ?? 999) - (b.serial ?? 999);
      });
  }, [products]);

  const visibleProducts = bestSellers.slice(0, visibleCount);
  const remaining = Math.max(0, bestSellers.length - visibleCount);

  return (
    <section className="w-full py-10 sm:py-14 bg-[#F5E3D8] border-t border-[#263D2B]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#263D2B]">
              Best Sellers
            </h2>
            <p className="mt-1.5 text-sm text-[#263D2B]/75">
              Signature Divine Organics selections — honey, walnuts, saffron, cardamom, almonds, and cashews.
            </p>
          </div>
          <Link
            to="/best-sellers"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-[#A66A3F] hover:text-[#8C5630] transition-colors whitespace-nowrap shrink-0"
          >
            <span>View All Best Sellers</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
          {visibleProducts.map((product) => (
            <ProductCard key={product.id} product={product} showBestSellerLabel />
          ))}
        </div>

        {remaining > 0 && (
          <div className="mt-7 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 5)}
              className="px-6 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630] transition-colors"
            >
              Load More Best Sellers ({Math.min(5, remaining)} more)
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
