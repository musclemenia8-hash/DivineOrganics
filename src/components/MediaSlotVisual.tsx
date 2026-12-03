import React, { useEffect, useState } from 'react';
import { isSafeMediaUrl } from '../lib/validation';

interface MediaSlotVisualProps {
  src?: string;
  alt: string;
  title?: string;
  subtitle?: string;
  slotTag?: string;
  className?: string;
  imgClassName?: string;
  imgStyle?: React.CSSProperties;
  variant?: 'product' | 'hero' | 'collage' | 'banner' | 'category' | 'circle';
  priority?: boolean;
}

export const MediaSlotVisual: React.FC<MediaSlotVisualProps> = ({
  src,
  alt,
  title,
  subtitle,
  slotTag,
  className = '',
  imgClassName = 'w-full h-full object-cover',
  imgStyle,
  variant = 'product',
  priority = false,
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  const validUrl = !failed && isSafeMediaUrl(src);

  if (validUrl && src) {
    return (
      <div className={`relative overflow-hidden bg-[#ECD4C5] ${className}`}>
        <img
          src={src}
          alt={alt}
          loading={priority ? 'eager' : 'lazy'}
          decoding={priority ? 'sync' : 'async'}
          fetchPriority={priority ? 'high' : 'auto'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          style={imgStyle}
          className={imgClassName}
        />
      </div>
    );
  }

  // Circle category icon neutral botanical monogram
  if (variant === 'circle') {
    const initials = (title || alt)
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');
    return (
      <div
        className={`relative flex items-center justify-center bg-[#ECD4C5] text-[#263D2B] select-none ${className}`}
        aria-label={alt}
      >
        <svg
          viewBox="0 0 64 64"
          className="absolute inset-0 w-full h-full text-[#A66A3F]/30"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="32" cy="32" r="26" stroke="currentColor" strokeWidth="1" strokeDasharray="2 3" />
          <path d="M32 10 L35 16 L32 22 L29 16 Z" fill="currentColor" />
        </svg>
        <span className="relative font-serif text-lg font-medium tracking-wide text-[#263D2B]">
          {initials}
        </span>
      </div>
    );
  }

  const isDarkSurface = variant === 'hero' || variant === 'banner';

  return (
    <div
      className={`relative overflow-hidden flex flex-col items-center justify-center text-center p-5 select-none ${
        isDarkSurface
          ? 'bg-gradient-to-br from-[#263D2B] to-[#1D3021] text-[#F5E3D8]'
          : 'bg-gradient-to-br from-[#F5E3D8] to-[#ECD4C5] text-[#263D2B]'
      } ${className}`}
      aria-label={alt}
    >
      {/* Subtle Kashmir chinar-inspired archival geometry */}
      <svg
        viewBox="0 0 240 240"
        className={`absolute inset-0 w-full h-full pointer-events-none ${
          isDarkSurface ? 'text-[#A66A3F]/20' : 'text-[#263D2B]/12'
        }`}
        fill="none"
        aria-hidden="true"
      >
        <rect x="14" y="14" width="212" height="212" stroke="currentColor" strokeWidth="0.75" />
        <path
          d="M120 34 C132 58, 158 70, 186 76 C158 92, 146 116, 142 146 C128 134, 120 120, 120 104 C120 120, 112 134, 98 146 C94 116, 82 92, 54 76 C82 70, 108 58, 120 34 Z"
          stroke="currentColor"
          strokeWidth="0.9"
        />
        <circle cx="120" cy="120" r="82" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 5" />
      </svg>

      <div className="relative z-10 max-w-sm px-2">
        {slotTag && (
          <p
            className={`font-mono text-[11px] tracking-[0.14em] mb-2 ${
              isDarkSurface ? 'text-[#F5E3D8]/75' : 'text-[#A66A3F]'
            }`}
          >
            {slotTag}
          </p>
        )}
        <p
          className={`font-serif leading-snug ${
            variant === 'hero'
              ? 'text-2xl sm:text-3xl md:text-4xl text-[#F5E3D8]'
              : variant === 'banner'
                ? 'text-xl sm:text-2xl text-[#F5E3D8]'
                : 'text-base sm:text-lg text-[#263D2B]'
          }`}
        >
          {title || alt}
        </p>
        {subtitle && (
          <p
            className={`mt-1.5 text-xs sm:text-sm leading-relaxed ${
              isDarkSurface ? 'text-[#F5E3D8]/80' : 'text-[#263D2B]/75'
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};
