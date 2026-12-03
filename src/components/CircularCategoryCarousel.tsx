import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { MediaSlotVisual } from './MediaSlotVisual';

export const CircularCategoryCarousel: React.FC = () => {
  const { categories } = useStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  const activeCategories = categories.filter((c) => c.active);
  if (activeCategories.length === 0) return null;

  const scrollByPage = (dir: -1 | 1) => {
    const el = scrollRef.current;
    if (!el) return;
    const step = Math.max(240, el.clientWidth * 0.85);
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  };

  return (
    <section
      aria-label="Browse categories"
      className="w-full bg-[#263D2B] text-[#F5E3D8] border-b border-[#A66A3F]/35"
    >
      <div className="max-w-5xl mx-auto px-3 sm:px-10 py-4 sm:py-5 relative">
        {/* Left slider button */}
        {activeCategories.length > 4 && (
          <button
            type="button"
            onClick={() => scrollByPage(-1)}
            aria-label="Previous categories"
            className="hidden sm:flex absolute left-1.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 items-center justify-center rounded-full bg-[#A66A3F] text-[#F5E3D8] hover:bg-[#8C5630] transition-colors shadow-sm"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        )}

        {/* Exactly FOUR circular categories visible at once; remaining categories accessible via smooth slider */}
        <div
          ref={scrollRef}
          className="grid grid-flow-col auto-cols-[calc((100%-2.25rem)/4)] sm:auto-cols-[calc((100%-3.75rem)/4)] md:auto-cols-[calc((100%-4.5rem)/4)] gap-3 sm:gap-5 md:gap-6 overflow-x-auto no-scrollbar snap-x snap-mandatory touch-pan-x py-0.5"
        >
          {activeCategories.map((cat, idx) => (
            <Link
              key={cat.id}
              to={`/categories/${cat.slug}`}
              className="group snap-start flex flex-col items-center text-center focus-visible:outline-2 focus-visible:outline-[#F5E3D8] rounded-xl px-0.5"
            >
              <div className="w-[68px] h-[68px] sm:w-[80px] sm:h-[80px] md:w-[88px] md:h-[88px] aspect-square rounded-full p-[3px] bg-[#F5E3D8] border-2 border-[#A66A3F]/75 group-hover:border-[#F5E3D8] transition-colors duration-200 overflow-hidden shadow-xs shrink-0">
                <MediaSlotVisual
                  src={cat.iconUrl || cat.imageUrl}
                  alt={cat.name}
                  title={cat.name}
                  variant="circle"
                  priority={idx < 4}
                  className="w-full h-full rounded-full"
                  imgClassName="w-full h-full object-cover rounded-full group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <span className="mt-2 text-[12.5px] sm:text-xs font-medium text-[#F5E3D8] group-hover:text-[#F2D58B] leading-snug line-clamp-2 transition-colors">
                {cat.name}
              </span>
            </Link>
          ))}
        </div>

        {/* Right slider button */}
        {activeCategories.length > 4 && (
          <button
            type="button"
            onClick={() => scrollByPage(1)}
            aria-label="More categories"
            className="hidden sm:flex absolute right-1.5 top-1/2 -translate-y-1/2 z-10 w-8 h-8 items-center justify-center rounded-full bg-[#A66A3F] text-[#F5E3D8] hover:bg-[#8C5630] transition-colors shadow-sm"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </section>
  );
};
