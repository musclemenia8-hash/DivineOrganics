import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Mail, Phone, Youtube } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { isSafeMediaUrl } from '../lib/validation';
import { resolveAdaptiveVideoUrl, useInViewOnce, useLightweightVideo } from '../lib/videoDelivery';
import { BrandLogo } from './BrandLogo';
import { MediaSlotVisual } from './MediaSlotVisual';

export const Footer: React.FC = () => {
  const { storefront, media, isAdmin } = useStore();
  const { ref: mediaStripRef, inView: mediaStripInView } = useInViewOnce('240px');
  const lightweightVideo = useLightweightVideo();

  return (
    <footer className="w-full bg-[#263D2B] text-[#F5E3D8] border-t border-[#A66A3F]/30 pb-mobile-nav">
      {/* Footer Media Carousel / Horizontal Strip: 1 Kashmir image, 2 product images, 1 lazy-loaded video */}
      <div ref={mediaStripRef} className="border-b border-[#F5E3D8]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-7">
          <div className="flex items-center justify-between mb-4">
            <p className="font-serif text-base sm:text-lg text-[#F5E3D8]">
              Inside DIVINE ORGANICS
            </p>
            <span className="text-xs text-[#F5E3D8]/75">Kashmir Heritage · Product Gallery</span>
          </div>
          <div className="flex md:grid md:grid-cols-4 gap-3.5 overflow-x-auto no-scrollbar snap-x snap-mandatory">
            {media.footerMedia.slice(0, 4).map((item) => {
              const hasReal = isSafeMediaUrl(item.url);
              const adaptiveSrc =
                item.slotType === 'video' && hasReal
                  ? resolveAdaptiveVideoUrl(item.url)
                  : item.url;
              return (
                <div
                  key={item.id}
                  className="snap-start shrink-0 w-[68vw] sm:w-[240px] md:w-auto aspect-[4/3] rounded-lg overflow-hidden border border-[#F5E3D8]/15 bg-[#1D3021]"
                >
                  {item.slotType === 'video' && hasReal ? (
                    mediaStripInView ? (
                      <video
                        key={`${item.id}-${lightweightVideo ? 'mob' : 'hd'}`}
                        src={adaptiveSrc}
                        poster={isSafeMediaUrl(item.posterUrl) ? item.posterUrl : undefined}
                        muted
                        playsInline
                        controls
                        preload="none"
                        className="w-full h-full object-cover"
                      />
                    ) : isSafeMediaUrl(item.posterUrl) ? (
                      <img
                        src={item.posterUrl}
                        alt={item.label}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <MediaSlotVisual
                        alt={item.label}
                        title={item.label}
                        slotTag={item.id}
                        variant="hero"
                        className="w-full h-full"
                      />
                    )
                  ) : hasReal ? (
                    <img
                      src={item.url}
                      alt={item.label}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <MediaSlotVisual
                      alt={item.label}
                      title={item.label}
                      slotTag={item.id}
                      variant="hero"
                      className="w-full h-full"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Footer Grid */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {/* Brand Column */}
        <div className="space-y-3.5">
          <BrandLogo
            logoUrl={storefront.logoUrl}
            brandName={storefront.brandName || 'DIVINE ORGANICS'}
            variant="footer"
          />
          <p className="text-xs sm:text-sm text-[#F5E3D8]/80 leading-relaxed max-w-xs">
            {storefront.footerDescription}
          </p>
          <div className="pt-1 flex items-center gap-3">
            {storefront.instagramUrl && (
              <a
                href={storefront.instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Divine Organics on Instagram"
                className="w-9 h-9 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] flex items-center justify-center text-[#F5E3D8] transition-colors"
              >
                <Instagram className="w-4 h-4" />
              </a>
            )}
            {storefront.facebookUrl && (
              <a
                href={storefront.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Divine Organics on Facebook"
                className="w-9 h-9 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] flex items-center justify-center text-[#F5E3D8] transition-colors"
              >
                <Facebook className="w-4 h-4" />
              </a>
            )}
            {storefront.youtubeUrl && (
              <a
                href={storefront.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Divine Organics on YouTube"
                className="w-9 h-9 rounded-lg bg-[#A66A3F] hover:bg-[#8C5630] flex items-center justify-center text-[#F5E3D8] transition-colors"
              >
                <Youtube className="w-4 h-4" />
              </a>
            )}
          </div>
        </div>

        {/* Quick Links */}
        <div>
          <h3 className="font-serif text-base text-[#F5E3D8] mb-3.5">Quick Links</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-[#F5E3D8]/80">
            <li><Link to="/" className="hover:text-[#F5E3D8] transition-colors">Home</Link></li>
            <li><Link to="/products" className="hover:text-[#F5E3D8] transition-colors">All Products</Link></li>
            <li><Link to="/best-sellers" className="hover:text-[#F5E3D8] transition-colors">Best Sellers</Link></li>
            <li><Link to="/my-orders" className="hover:text-[#F5E3D8] transition-colors">My Orders</Link></li>
            <li><Link to="/#shop-by-category" className="hover:text-[#F5E3D8] transition-colors">Shop by Category</Link></li>
            <li><Link to="/about" className="hover:text-[#F5E3D8] transition-colors">About Us</Link></li>
            <li><Link to="/contact" className="hover:text-[#F5E3D8] transition-colors">Contact Us</Link></li>
            <li><Link to="/spin-and-win" className="hover:text-[#F5E3D8] transition-colors">Spin &amp; Win</Link></li>
          </ul>
        </div>

        {/* Customer Support */}
        <div>
          <h3 className="font-serif text-base text-[#F5E3D8] mb-3.5">Customer Support</h3>
          <ul className="space-y-2 text-xs sm:text-sm text-[#F5E3D8]/80">
            <li><Link to="/faq" className="hover:text-[#F5E3D8] transition-colors">FAQs</Link></li>
            <li><Link to="/policies/shipping-policy" className="hover:text-[#F5E3D8] transition-colors">Shipping Policy</Link></li>
            <li><Link to="/policies/privacy-policy" className="hover:text-[#F5E3D8] transition-colors">Privacy Policy</Link></li>
            <li><Link to="/policies/returns-refunds" className="hover:text-[#F5E3D8] transition-colors">Returns &amp; Refund Policy</Link></li>
            <li><Link to="/terms-and-conditions" className="hover:text-[#F5E3D8] transition-colors">Terms &amp; Conditions</Link></li>
            {isAdmin && (
              <li>
                <Link
                  to="/admin"
                  className="text-[#F5E3D8] underline decoration-[#A66A3F] underline-offset-4 hover:opacity-90 transition-opacity"
                >
                  Admin Dashboard
                </Link>
              </li>
            )}
          </ul>
        </div>

        {/* Contact Details */}
        <div>
          <h3 className="font-serif text-base text-[#F5E3D8] mb-3.5">Contact Us</h3>
          <div className="space-y-3 text-xs sm:text-sm text-[#F5E3D8]/85">
            <a
              href={`tel:${storefront.businessMobile.replace(/\s+/g, '')}`}
              className="flex items-center gap-2.5 hover:text-[#F5E3D8] transition-colors"
            >
              <Phone className="w-4 h-4 text-[#A66A3F] shrink-0" />
              <span>{storefront.businessMobile} (Mobile / WhatsApp)</span>
            </a>
            <a
              href={`mailto:${storefront.businessEmail}`}
              className="flex items-center gap-2.5 hover:text-[#F5E3D8] transition-colors break-all"
            >
              <Mail className="w-4 h-4 text-[#A66A3F] shrink-0" />
              <span>{storefront.businessEmail}</span>
            </a>
            <p className="text-xs text-[#F5E3D8]/70 pt-1">
              Instagram: {storefront.instagramHandle} · India (₹ / INR)
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar with responsive clearance so hosted badges never overlap footer text */}
      <div className="border-t border-[#F5E3D8]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-4 pb-10 sm:pb-12 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#F5E3D8]/70">
          <p>© {new Date().getFullYear()} DIVINE ORGANICS. All rights reserved.</p>
          <p>Pan India Delivery · WhatsApp Order Assistance</p>
        </div>
      </div>
    </footer>
  );
};
