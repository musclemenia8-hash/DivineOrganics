import React from 'react';
import { useStore } from '../context/StoreContext';

export const AnnouncementStrip: React.FC = () => {
  const { storefront } = useStore();

  if (!storefront.announcementEnabled || !storefront.announcementMessages?.length) {
    return null;
  }

  const messages = storefront.announcementMessages.filter((m) => m.trim().length > 0);
  if (messages.length === 0) return null;

  // Duplicate messages cleanly so -50% translate creates an unbroken seamless loop
  const singleSet = [...messages, ...messages, ...messages];
  const duration = Math.max(12, Math.min(90, Number(storefront.announcementSpeedSec) || 34));

  const bg =
    storefront.announcementBg && storefront.announcementBg !== '#183D32'
      ? storefront.announcementBg
      : '#263D2B';
  const fg =
    storefront.announcementText && storefront.announcementText !== '#F7F2E8'
      ? storefront.announcementText
      : '#F5E3D8';

  return (
    <div
      className="divine-marquee-container w-full overflow-hidden border-b border-[#F5E3D8]/15"
      style={{
        backgroundColor: bg,
        color: fg,
      }}
      role="region"
      aria-label="Store announcements"
    >
      <div
        className="divine-marquee-track py-1.5 text-[12.5px] sm:text-xs font-medium tracking-[0.08em]"
        style={{ ['--marquee-duration' as string]: `${duration}s` }}
      >
        {[0, 1].map((dupIdx) => (
          <div key={dupIdx} className="flex items-center shrink-0" aria-hidden={dupIdx === 1}>
            {singleSet.map((msg, idx) => (
              <span key={`${dupIdx}-${idx}`} className="inline-flex items-center whitespace-nowrap">
                <span className="px-5">{msg}</span>
                <span className="text-[#A66A3F]" aria-hidden="true">
                  ·
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
};
