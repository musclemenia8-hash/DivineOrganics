import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MediaSlotVisual } from './MediaSlotVisual';

export const ShopByCategorySection: React.FC = () => {
  const { categories, products } = useStore();
  const [visibleCount, setVisibleCount] = useState(6);

  const activeCategories = categories.filter((c) => c.active);
  const visibleCategories = activeCategories.slice(0, visibleCount);
  const remainingCount = Math.max(0, activeCategories.length - visibleCount);

  return (
    <section
      id="shop-by-category"
      className="w-full py-10 sm:py-14 border-t border-[#263D2B]/15 bg-[#F5E3D8]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#263D2B]">
              Shop by Category
            </h2>
            <p className="mt-1.5 text-sm text-[#263D2B]/75">
              Curated directly from the Divine Organics master catalogue.
            </p>
          </div>
          <Link
            to="/products"
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-medium text-[#A66A3F] hover:text-[#8C5630] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Browse All</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 sm:gap-6">
          {visibleCategories.map((cat) => {
            const count = products.filter(
              (p) => p.status === 'active' && (p.categoryId === cat.id || p.categorySlug === cat.slug)
            ).length;

            return (
              <Link
                key={cat.id}
                to={`/categories/${cat.slug}`}
                className="group flex flex-col rounded-xl overflow-hidden bg-[#263D2B] border border-[#263D2B]/25 hover:border-[#A66A3F] transition-all duration-200 hover:-translate-y-0.5 shadow-sm"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#ECD4C5]">
                  <MediaSlotVisual
                    src={cat.imageUrl}
                    alt={cat.name}
                    title={cat.name}
                    subtitle={count > 0 ? `${count} items` : undefined}
                    variant="category"
                    className="w-full h-full"
                    imgClassName="w-full h-full object-cover group-hover:scale-[1.04] transition-transform duration-500"
                  />
                </div>
                <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between bg-[#263D2B] text-[#F5E3D8]">
                  <div>
                    <h3 className="font-serif text-base sm:text-lg font-medium text-[#F5E3D8] group-hover:text-[#F5E3D8]/90 transition-colors leading-snug">
                      {cat.name}
                    </h3>
                    {cat.description && (
                      <p className="mt-1 text-xs sm:text-sm text-[#F5E3D8]/75 line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    )}
                  </div>
                  <div className="mt-3 pt-2.5 border-t border-[#F5E3D8]/15 flex items-center justify-between text-xs text-[#F5E3D8]/80">
                    <span className="tabular-nums">{count} products</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#A66A3F] group-hover:translate-x-0.5 transition-transform">
                      Explore
                      <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {remainingCount > 0 && (
          <div className="mt-7 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 6)}
              className="px-6 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630] transition-colors"
            >
              Load More Categories ({remainingCount} remaining)
            </button>
          </div>
        )}
      </div>
    </section>
  );
};
