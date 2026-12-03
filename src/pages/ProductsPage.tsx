import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AllProductsSection } from '../components/AllProductsSection';

interface ProductsPageProps {
  onlyBestSellers?: boolean;
}

export const ProductsPage: React.FC<ProductsPageProps> = ({ onlyBestSellers = false }) => {
  useEffect(() => {
    document.title = onlyBestSellers
      ? 'Best Sellers | DIVINE ORGANICS'
      : 'All Products | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });
  }, [onlyBestSellers]);

  return (
    <main className="min-h-[65vh] bg-[#F5E3D8]">
      <div className="bg-[#ECD4C5] border-b border-[#263D2B]/15 py-7 sm:py-9">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-[#A66A3F] mb-2">
            <Link to="/" className="hover:underline">Home</Link>
            <span className="mx-1.5">/</span>
            <span className="text-[#263D2B] font-medium">
              {onlyBestSellers ? 'Best Sellers' : 'All Products'}
            </span>
          </nav>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#263D2B]">
            {onlyBestSellers ? 'Best Sellers' : 'Complete Collection'}
          </h1>
          <p className="mt-2 text-sm text-[#263D2B]/75 max-w-2xl">
            {onlyBestSellers
              ? 'Customer-favourite selections from our Kashmir-inspired catalogue.'
              : 'Browse every product across our 9 official Divine Organics categories.'}
          </p>
        </div>
      </div>

      <AllProductsSection
        initialCount={12}
        loadStep={8}
        onlyBestSellers={onlyBestSellers}
        heading={onlyBestSellers ? 'Signature Selections' : 'Master Catalogue'}
        subheading="Filter by category, price range, availability, or search directly by name or SKU."
      />
    </main>
  );
};
