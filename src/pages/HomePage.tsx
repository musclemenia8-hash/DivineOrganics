import React, { useEffect } from 'react';
import { CircularCategoryCarousel } from '../components/CircularCategoryCarousel';
import { HeroMediaSlider } from '../components/HeroMediaSlider';
import { KashmirCollage } from '../components/KashmirCollage';
import { ShopByCategorySection } from '../components/ShopByCategorySection';
import { PromoBannerSection } from '../components/PromoBannerSection';
import { BestSellersSection } from '../components/BestSellersSection';
import { AllProductsSection } from '../components/AllProductsSection';
import { CustomerReviewsSection } from '../components/CustomerReviewsSection';
import { VideoShowcaseSection } from '../components/VideoShowcaseSection';

export const HomePage: React.FC = () => {
  useEffect(() => {
    document.title = 'DIVINE ORGANICS — Pure Kashmir-Inspired Natural Products';
  }, []);

  // Exact Section 34 Homepage Order (following Top Announcement Strip + Main Navbar in layout)
  return (
    <main>
      {/* Section 03 — Circular Category Carousel */}
      <CircularCategoryCarousel />

      {/* Section 04 — Hero Media Slider (5 Videos -> 5 Images) + Short Brand Hero Text */}
      <HeroMediaSlider />

      {/* Section 05 — Kashmir-Inspired 2x2 Square Collage */}
      <KashmirCollage />

      {/* Section 06 — Shop by Category (6 initial + Load More) */}
      <ShopByCategorySection />

      {/* Section 07 — Promotional Banner (PROMO-BANNER-01) */}
      <PromoBannerSection />

      {/* Section 08 — Best Sellers (6 initial + Load More) */}
      <BestSellersSection />

      {/* Section 09 — All Products (6 initial + Load More +8 with Filters & Sorting) */}
      <AllProductsSection initialCount={6} loadStep={8} />

      {/* Section 10 — Customer Reviews (Approved Only) */}
      <CustomerReviewsSection />

      {/* Section 11 — Video Showcase (Reuses Selected Hero Video) */}
      <VideoShowcaseSection />
    </main>
  );
};
