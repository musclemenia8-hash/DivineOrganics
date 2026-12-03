import React from 'react';
import { useStore } from '../context/StoreContext';
import { MediaSlotVisual } from './MediaSlotVisual';

export const KashmirCollage: React.FC = () => {
  const { media, storefront } = useStore();
  const tiles = media.collageImages.slice(0, 4);

  return (
    <section className="w-full py-9 sm:py-14 border-t border-[#263D2B]/15 bg-[#F5E3D8]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <div className="text-center max-w-xl mx-auto mb-7 sm:mb-9">
          {/* Delicate Kashmiri-inspired thin hairline motif with subtle breathing space */}
          <div className="flex items-center justify-center gap-3 mb-3.5" aria-hidden="true">
            <span className="h-px w-12 sm:w-16 bg-[#A66A3F]/50" />
            <svg
              viewBox="0 0 28 14"
              className="w-7 h-3.5 text-[#A66A3F] shrink-0"
              fill="none"
            >
              <path
                d="M14 1.5 L20 7 L14 12.5 L8 7 Z"
                stroke="currentColor"
                strokeWidth="0.85"
              />
              <circle cx="14" cy="7" r="1.4" stroke="currentColor" strokeWidth="0.75" />
              <circle cx="3" cy="7" r="0.9" fill="currentColor" fillOpacity="0.65" />
              <circle cx="25" cy="7" r="0.9" fill="currentColor" fillOpacity="0.65" />
            </svg>
            <span className="h-px w-12 sm:w-16 bg-[#A66A3F]/50" />
          </div>

          <h2 className="font-serif text-xl sm:text-2xl font-medium text-[#263D2B]">
            {storefront.collageHeading}
          </h2>
          <p className="mt-2 text-sm text-[#263D2B]/75 leading-relaxed">
            {storefront.collageDescription}
          </p>
        </div>

        {/* Refined Kashmiri-inspired double thin hairline frame with subtle, consistent breathing space */}
        <div className="max-w-2xl mx-auto border border-[#A66A3F]/45 p-[5px] sm:p-[6px] bg-[#F5E3D8]">
          <div className="border border-[#263D2B]/20 p-[4px] sm:p-[5px] bg-[#F5E3D8]">
            <div className="grid grid-cols-2 grid-rows-2 gap-[4px] sm:gap-[5px] leading-none bg-[#F5E3D8]">
              {tiles.map((tile, idx) => (
                <div
                  key={tile.id || `collage-${idx}`}
                  className="aspect-square w-full h-full border border-[#263D2B]/15 overflow-hidden block leading-none bg-[#ECD4C5]"
                >
                  <MediaSlotVisual
                    src={tile.url}
                    alt={tile.title || `Kashmir Heritage ${idx + 1}`}
                    title={tile.title}
                    subtitle={tile.caption}
                    slotTag={`KASHMIR-0${idx + 1}`}
                    variant="collage"
                    className="w-full h-full block"
                    imgClassName="w-full h-full block object-cover hover:scale-[1.03] transition-transform duration-500"
                    imgStyle={{ objectPosition: tile.objectPosition || '50% 50%' }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Subtle closing thin decorative line */}
        <div className="mt-6 flex items-center justify-center gap-2.5" aria-hidden="true">
          <span className="h-px w-10 sm:w-14 bg-[#263D2B]/25" />
          <span className="w-1.5 h-1.5 rotate-45 border border-[#A66A3F]/65" />
          <span className="h-px w-10 sm:w-14 bg-[#263D2B]/25" />
        </div>
      </div>
    </section>
  );
};
