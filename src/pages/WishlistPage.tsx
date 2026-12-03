import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../context/StoreContext';
import { ProductCard } from '../components/ProductCard';

export const WishlistPage: React.FC = () => {
  const { wishlistIds, products } = useStore();

  useEffect(() => {
    document.title = 'Wishlist | DIVINE ORGANICS';
    window.scrollTo({ top: 0 });
  }, []);

  const savedProducts = products.filter(
    (p) => p.status === 'active' && wishlistIds.includes(p.id)
  );

  return (
    <main className="min-h-[65vh] bg-[#F5E3D8] py-8 sm:py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="mb-7">
          <h1 className="font-serif text-3xl font-medium text-[#263D2B]">Saved Wishlist</h1>
          <p className="mt-1 text-sm text-[#263D2B]/75">
            Your saved Divine Organics selections — synced to your account when signed in.
          </p>
        </div>

        {savedProducts.length === 0 ? (
          <div className="rounded-xl border border-[#263D2B]/20 bg-[#263D2B] text-[#F5E3D8] p-10 text-center max-w-xl mx-auto">
            <p className="font-serif text-xl text-[#F5E3D8]">No saved items yet</p>
            <p className="mt-2 text-sm text-[#F5E3D8]/75">
              Tap the heart icon on any product to keep it in your personal wishlist.
            </p>
            <Link
              to="/products"
              className="inline-block mt-6 px-6 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-sm font-medium hover:bg-[#8C5630]"
            >
              Explore Catalogue
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {savedProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
};
