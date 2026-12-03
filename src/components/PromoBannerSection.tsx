import React from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { isSafeDestinationUrl, isSafeMediaUrl } from '../lib/validation';
import { MediaSlotVisual } from './MediaSlotVisual';

export const PromoBannerSection: React.FC = () => {
  const { media } = useStore();
  const banner = media.promoBanner;

  if (!banner?.active) return null;

  const hasImage = isSafeMediaUrl(banner.imageUrl);
  const destination = isSafeDestinationUrl(banner.destinationUrl) ? banner.destinationUrl : '/products';
  const isExternal = destination.startsWith('http://') || destination.startsWith('https://');

  const content = (
    <div className="relative w-full aspect-[21/7] min-h-[150px] sm:min-h-[190px] max-h-[300px] rounded-xl overflow-hidden border border-[#263D2B]/20 bg-[#263D2B] group">
      {hasImage ? (
        <img
          src={banner.imageUrl}
          alt={banner.altText || 'Divine Organics Promotional Banner'}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover group-hover:scale-[1.015] transition-transform duration-500"
        />
      ) : (
        <MediaSlotVisual
          alt={banner.altText || 'Promotional Banner'}
          title="DIVINE ORGANICS · Featured Collection"
          subtitle="Dedicated promotional banner slot — upload artwork and link via Admin → Media Slots"
          slotTag={banner.id || 'PROMO-BANNER-01'}
          variant="banner"
          className="w-full h-full"
        />
      )}
    </div>
  );

  return (
    <section aria-label="Promotional feature" className="w-full py-6 sm:py-8 bg-[#F5E3D8] border-t border-[#263D2B]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {isExternal ? (
          <a href={destination} target="_blank" rel="noopener noreferrer" className="block">
            {content}
          </a>
        ) : (
          <Link to={destination} className="block">
            {content}
          </Link>
        )}
      </div>
    </section>
  );
};
