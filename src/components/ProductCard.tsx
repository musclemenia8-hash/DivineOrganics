import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { getPrimaryProductImage, useStore } from '../context/StoreContext';
import { formatINR } from '../lib/validation';
import { Product } from '../types';
import { MediaSlotVisual } from './MediaSlotVisual';

interface ProductCardProps {
  product: Product;
  showBestSellerLabel?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  showBestSellerLabel = false,
}) => {
  const { addToCart, isWishlisted, toggleWishlist } = useStore();
  const primaryImage = getPrimaryProductImage(product);
  const variants = product.variants && product.variants.length > 0 ? product.variants : [];
  const [selectedVariantId, setSelectedVariantId] = useState<string>(variants[0]?.id || '');

  useEffect(() => {
    setSelectedVariantId(variants[0]?.id || '');
  }, [product.id, variants]);

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0];

  const effectivePrice =
    selectedVariant?.salePrice && selectedVariant.salePrice > 0
      ? selectedVariant.salePrice
      : selectedVariant?.price ?? null;

  const hasDiscount =
    Boolean(selectedVariant?.salePrice) &&
    Boolean(selectedVariant?.price) &&
    (selectedVariant?.salePrice ?? 0) < (selectedVariant?.price ?? 0);

  const wishlisted = isWishlisted(product.id);
  const outOfStock =
    product.availability === 'out_of_stock' ||
    (selectedVariant ? !selectedVariant.available : false);

  const availabilityLabel =
    product.availability === 'out_of_stock'
      ? 'Out of stock'
      : product.availability === 'enquiry_only'
        ? 'On enquiry'
        : 'Available';

  return (
    <article className="group h-full flex flex-col rounded-xl overflow-hidden border border-[#263D2B]/20 bg-[#263D2B] transition-transform duration-200 hover:-translate-y-0.5 shadow-xs">
      {/* Product Image Area — Natural undistorted image presentation */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#ECD4C5]">
        <Link to={`/products/${product.slug}`} className="block w-full h-full">
          <MediaSlotVisual
            src={primaryImage}
            alt={product.name}
            title={product.name}
            subtitle={product.categoryName}
            slotTag={product.sku}
            variant="product"
            className="w-full h-full"
            imgClassName="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
          />
        </Link>

        {/* Wishlist toggle — Nut Brown active/interactive */}
        <button
          type="button"
          onClick={() => toggleWishlist(product)}
          aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full flex items-center justify-center transition-colors shadow-xs ${
            wishlisted
              ? 'bg-[#A66A3F] text-[#F5E3D8]'
              : 'bg-[#F5E3D8]/95 text-[#A66A3F] hover:bg-[#A66A3F] hover:text-[#F5E3D8]'
          }`}
        >
          <Heart className="w-4 h-4" fill={wishlisted ? 'currentColor' : 'none'} strokeWidth={1.8} />
        </button>

        {/* Quiet Best Seller label */}
        {(showBestSellerLabel || product.isBestSeller) && (
          <div className="absolute top-2.5 left-2.5 bg-[#263D2B] text-[#F5E3D8] text-[12px] font-medium tracking-[0.05em] px-2.5 py-0.5 rounded">
            {product.bestSellerBadgeText || 'Best Seller'}
          </div>
        )}
      </div>

      {/* Product Information Section — Forest Green (#263D2B) with Cream (#F5E3D8) text & Nut Brown (#A66A3F) CTA */}
      <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between bg-[#263D2B] text-[#F5E3D8]">
        <div>
          <div className="flex items-center gap-1.5 text-[13px] text-[#F5E3D8]/75 truncate">
            <span className="truncate">{product.categoryName || 'Divine Organics'}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-[12px] text-[#F5E3D8]/65 shrink-0">{product.sku}</span>
          </div>

          <Link to={`/products/${product.slug}`} className="block mt-1">
            <h3 className="font-serif text-[18px] sm:text-base font-medium text-[#F5E3D8] group-hover:text-[#F5E3D8]/90 transition-colors leading-snug line-clamp-2 min-h-[2.9rem]">
              {product.name}
            </h3>
          </Link>

          {/* Exact Synchronized Price & MRP for Selected Weight */}
          <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5">
            <div className="flex flex-wrap items-baseline gap-1.5">
              <p className="text-sm sm:text-base font-semibold text-[#F5E3D8] tabular-nums">
                {formatINR(effectivePrice)}
              </p>
              {hasDiscount && selectedVariant?.price && (
                <span className="text-[13px] text-[#F5E3D8]/55 line-through tabular-nums">
                  {formatINR(selectedVariant.price)}
                </span>
              )}
            </div>
            <span
              className={`text-[13px] shrink-0 ${
                outOfStock ? 'text-[#F5E3D8]/55 line-through' : 'text-[#F5E3D8]/80'
              }`}
            >
              {availabilityLabel}
            </span>
          </div>

          {/* Interactive Weight Selector / Single Weight Label */}
          {variants.length > 1 ? (
            <div
              className="mt-2.5 flex flex-wrap gap-1.5"
              role="group"
              aria-label={`Select weight for ${product.name}`}
            >
              {variants.map((variant) => {
                const isSelected = variant.id === selectedVariant?.id;
                return (
                  <button
                    key={variant.id}
                    type="button"
                    disabled={!variant.available}
                    onClick={() => setSelectedVariantId(variant.id)}
                    className={`px-2 py-1 rounded text-[12px] sm:text-xs font-medium border transition-colors whitespace-nowrap ${
                      isSelected
                        ? 'bg-[#A66A3F] border-[#A66A3F] text-[#F5E3D8]'
                        : 'bg-[#1D3021] border-[#F5E3D8]/25 text-[#F5E3D8]/85 hover:border-[#A66A3F]'
                    } ${!variant.available ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    {variant.weight}
                  </button>
                );
              })}
            </div>
          ) : (
            selectedVariant?.weight && (
              <p className="text-[13px] text-[#F5E3D8]/75 mt-1.5">
                {selectedVariant.weight}
              </p>
            )
          )}
        </div>

        <div className="mt-3.5 pt-3 border-t border-[#F5E3D8]/15 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <button
            type="button"
            disabled={outOfStock}
            onClick={() => addToCart(product, selectedVariant, 1)}
            className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-semibold hover:bg-[#8C5630] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
          >
            <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
            <span>{outOfStock ? 'Unavailable' : 'Add to Cart'}</span>
          </button>

          <Link
            to={`/products/${product.slug}`}
            className="min-h-[38px] inline-flex items-center justify-center py-2 px-3 rounded-lg border border-[#F5E3D8]/35 text-[#F5E3D8] text-xs font-medium hover:bg-[#F5E3D8]/10 transition-colors whitespace-nowrap shrink-0"
          >
            Details
          </Link>
        </div>
      </div>
    </article>
  );
};
