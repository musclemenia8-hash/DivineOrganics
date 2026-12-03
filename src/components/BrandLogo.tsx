import React from 'react';
import { Link } from 'react-router-dom';
import { OFFICIAL_BRAND_LOGO_URL } from '../data/uploadedBatchCatalog';
import { isSafeMediaUrl } from '../lib/validation';

const OFFICIAL_BRAND_MARK_URL = '/assets/brand/divine-organics-mark.png';

export type BrandLogoVariant = 'navbar' | 'drawer' | 'footer' | 'admin' | 'admin-sidebar';

interface BrandLogoProps {
  logoUrl?: string;
  brandName?: string;
  variant?: BrandLogoVariant;
  clickable?: boolean;
  onNavigate?: () => void;
  showBrandWord?: boolean;
  className?: string;
}

/**
 * Unified DIVINE ORGANICS Brand Identity Lockup.
 * - Sized at an exact +10% scale over the previous dimensions while preserving aspect ratio.
 * - Renders the untouched high-resolution gold DIVINE Organics emblem paired with a razor-sharp,
 *   high-contrast rendering of the exact original tagline ("Flavoured with elegance" & "ESTD. 2020")
 *   directly underneath so it never appears blurry, dark, faded, or clipped on mobile, tablet, or desktop.
 * - Entire logo & tagline unit is clickable and navigates smoothly to the homepage.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  logoUrl,
  brandName = 'DIVINE ORGANICS',
  variant = 'navbar',
  clickable = true,
  onNavigate,
  showBrandWord = false,
  className = '',
}) => {
  const hasLogo = isSafeMediaUrl(logoUrl);
  const isOfficialAsset = !logoUrl || logoUrl.trim() === OFFICIAL_BRAND_LOGO_URL;

  const isFooter = variant === 'footer';
  const isAdminHero = variant === 'admin';
  const isDrawer = variant === 'drawer';
  const isAdminSidebar = variant === 'admin-sidebar';

  // Exact +10% height calibration from original sizes (42/50/52 -> 46/55/57; footer 56/64 -> 62/70)
  // Split cleanly between the cropped top wordmark (~72.5% of original lockup) + crisp tagline below
  const markSizeClass = isFooter
    ? 'h-[45px] sm:h-[51px] w-auto max-w-[242px]'
    : isAdminHero
      ? 'h-[46px] sm:h-[50px] w-auto max-w-[226px]'
      : isDrawer || isAdminSidebar
        ? 'h-[34px] w-auto max-w-[168px]'
        : 'h-[35px] sm:h-[41px] md:h-[43px] w-auto max-w-[180px] sm:max-w-[212px]';

  const customLogoSizeClass = isFooter
    ? 'h-[62px] sm:h-[70px] w-auto max-w-[242px]'
    : isAdminHero
      ? 'h-[62px] w-auto max-w-[226px]'
      : isDrawer || isAdminSidebar
        ? 'h-[46px] w-auto max-w-[168px]'
        : 'h-[46px] sm:h-[55px] md:h-[57px] w-auto max-w-[180px] sm:max-w-[212px]';

  const taglineTextClass = isFooter || isAdminHero
    ? 'text-[12.5px] sm:text-[13.5px] tracking-[0.06em]'
    : isDrawer || isAdminSidebar
      ? 'text-[10.5px] tracking-[0.05em]'
      : 'text-[10.5px] sm:text-[11.5px] md:text-[12px] tracking-[0.055em]';

  const showEstdLine = isFooter || isAdminHero;

  const handleLogoClick = () => {
    onNavigate?.();
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const lockupContent = (
    <span className={`inline-flex items-center gap-3 min-w-0 ${className}`}>
      {hasLogo ? (
        isOfficialAsset ? (
          <span className="inline-flex flex-col items-center shrink-0 select-none">
            <img
              src={OFFICIAL_BRAND_MARK_URL}
              alt="DIVINE ORGANICS Logo"
              decoding="sync"
              referrerPolicy="no-referrer"
              className={`${markSizeClass} object-contain shrink-0 [image-rendering:-webkit-optimize-contrast] contrast-[1.05] saturate-[1.04] drop-shadow-[0_1px_2px_rgba(29,48,33,0.48)]`}
            />
            <span
              className={`mt-[2px] inline-flex items-center justify-center gap-1.5 font-serif italic font-medium leading-none text-[#FFF6EE] whitespace-nowrap antialiased [text-shadow:0_1px_2px_rgba(24,41,28,0.72)] ${taglineTextClass}`}
            >
              <span
                aria-hidden="true"
                className="w-2.5 sm:w-3.5 h-[1px] bg-gradient-to-r from-transparent to-[#F2D58B]/90 shrink-0"
              />
              <span>Flavoured with elegance</span>
              <span
                aria-hidden="true"
                className="w-2.5 sm:w-3.5 h-[1px] bg-gradient-to-l from-transparent to-[#F2D58B]/90 shrink-0"
              />
            </span>
            {showEstdLine && (
              <span className="mt-1 inline-flex items-center justify-center gap-1.5 font-serif text-[10px] sm:text-[11px] font-semibold tracking-[0.18em] leading-none text-[#F2D58B] whitespace-nowrap [text-shadow:0_1px_1.5px_rgba(24,41,28,0.65)]">
                <span aria-hidden="true" className="w-2.5 h-[1px] bg-[#F2D58B]/75" />
                <span>ESTD. 2020</span>
                <span aria-hidden="true" className="w-2.5 h-[1px] bg-[#F2D58B]/75" />
              </span>
            )}
          </span>
        ) : (
          <img
            src={logoUrl}
            alt="DIVINE ORGANICS Logo"
            decoding="sync"
            referrerPolicy="no-referrer"
            className={`${customLogoSizeClass} object-contain shrink-0 [image-rendering:-webkit-optimize-contrast] contrast-[1.04] saturate-[1.03] drop-shadow-[0_1px_1.5px_rgba(29,48,33,0.45)]`}
          />
        )
      ) : (
        <span className="font-serif text-base sm:text-lg font-semibold tracking-[0.06em] text-[#F5E3D8]">
          {brandName}
        </span>
      )}

      {showBrandWord && (
        <span className="font-serif text-sm sm:text-base font-semibold tracking-[0.06em] text-[#F5E3D8] whitespace-nowrap truncate hidden lg:inline">
          {brandName}
        </span>
      )}
    </span>
  );

  if (!clickable) {
    return lockupContent;
  }

  return (
    <Link
      to="/"
      onClick={handleLogoClick}
      aria-label={`${brandName} — Go to Homepage`}
      className="inline-flex items-center py-1 min-w-0 rounded-md transition-all duration-200 ease-out hover:scale-[1.025] hover:brightness-105 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5E3D8]"
    >
      {lockupContent}
    </Link>
  );
};
