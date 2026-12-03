import React, { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { AllProductsSection } from '../components/AllProductsSection';

export const CategoryPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();
  const { categories } = useStore();

  const category = categories.find((c) => c.slug === slug);

  useEffect(() => {
    document.title = category
      ? `${category.name} | DIVINE ORGANICS`
      : 'Category | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });
  }, [category]);

  if (!category) {
    return (
      <main className="min-h-[60vh] flex items-center justify-center p-6 bg-[#F5E3D8]">
        <div className="max-w-md w-full text-center bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-8">
          <h1 className="font-serif text-2xl text-[#F5E3D8]">Category Not Found</h1>
          <p className="mt-2 text-sm text-[#F5E3D8]/75">
            This category may have been moved or renamed.
          </p>
          <Link
            to="/products"
            className="inline-block mt-5 px-5 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630]"
          >
            View All Products
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[65vh] bg-[#F5E3D8]">
      <div className="bg-[#ECD4C5] border-b border-[#263D2B]/15 py-7 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav aria-label="Breadcrumb" className="text-xs text-[#A66A3F] mb-2">
            <Link to="/" className="hover:underline">Home</Link>
            <span className="mx-1.5">/</span>
            <Link to="/#shop-by-category" className="hover:underline">Categories</Link>
            <span className="mx-1.5">/</span>
            <span className="text-[#263D2B] font-medium">{category.name}</span>
          </nav>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#263D2B]">
            {category.name}
          </h1>
          {category.description && (
            <p className="mt-2 text-sm sm:text-[15px] text-[#263D2B]/75 max-w-2xl leading-relaxed">
              {category.description}
            </p>
          )}
        </div>
      </div>

      <AllProductsSection
        initialCount={12}
        loadStep={8}
        fixedCategorySlug={category.slug}
        heading={category.name}
        subheading={`Explore products under ${category.name} with live filtering and sorting.`}
      />
    </main>
  );
};
