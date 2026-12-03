import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Star, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { submitCustomerReview } from '../lib/storeService';

interface CustomerReviewsSectionProps {
  productId?: string;
  productSku?: string;
  productName?: string;
  heading?: string;
}

export const CustomerReviewsSection: React.FC<CustomerReviewsSectionProps> = ({
  productId,
  productSku,
  productName,
  heading = 'Customer Reviews',
}) => {
  const { reviews, user, showToast } = useStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [customerName, setCustomerName] = useState(user?.displayName || '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [slideIndex, setSlideIndex] = useState(0);

  // Strictly display ONLY admin-approved real reviews — never fabricate testimonials
  const approvedReviews = useMemo(() => {
    return reviews.filter((r) => {
      if (r.status !== 'approved') return false;
      if (productId) return r.productId === productId;
      return true;
    });
  }, [reviews, productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (customerName.trim().length < 2) {
      setErrorMsg('Please enter your name (at least 2 characters).');
      return;
    }
    if (comment.trim().length < 5) {
      setErrorMsg('Please share a brief note about your experience.');
      return;
    }

    setSubmitting(true);
    try {
      await submitCustomerReview({
        customerName: customerName.trim(),
        rating,
        comment: comment.trim(),
        productId,
        productSku,
        productName,
        userId: user?.emailVerified ? user.uid : undefined,
        status: 'pending',
      });
      setModalOpen(false);
      setComment('');
      showToast('Thank you. Your review has been submitted for moderation.');
    } catch {
      setErrorMsg('Unable to submit review right now. Please try again shortly.');
    } finally {
      setSubmitting(false);
    }
  };

  const maxSlide = Math.max(0, approvedReviews.length - 1);

  return (
    <section className="w-full py-10 sm:py-14 bg-[#F5E3D8] border-t border-[#263D2B]/15">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#263D2B]">{heading}</h2>
            <p className="mt-1 text-sm text-[#263D2B]/75">
              Verified customer feedback published after moderation by Divine Organics.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="self-start sm:self-auto px-4 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium hover:bg-[#8C5630] transition-colors whitespace-nowrap"
          >
            Write a Review
          </button>
        </div>

        {approvedReviews.length === 0 ? (
          <div className="rounded-xl border border-[#263D2B]/20 bg-[#263D2B] text-[#F5E3D8] px-6 py-10 text-center max-w-2xl mx-auto">
            <p className="font-serif text-lg text-[#F5E3D8]">
              No published reviews yet{productName ? ` for ${productName}` : ''}
            </p>
            <p className="mt-1.5 text-sm text-[#F5E3D8]/75">
              We publish only genuine customer experiences approved by our team. Be the first to share yours.
            </p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs sm:text-sm font-medium hover:bg-[#8C5630] transition-colors"
            >
              Share Your Experience
            </button>
          </div>
        ) : (
          <div className="relative">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
              {approvedReviews.slice(slideIndex, slideIndex + 3).map((rev) => (
                <article
                  key={rev.id}
                  className="bg-[#263D2B] text-[#F5E3D8] border border-[#263D2B]/25 rounded-xl p-5 flex flex-col justify-between shadow-sm"
                >
                  <div>
                    <div className="flex items-center gap-1 text-[#A66A3F]" aria-label={`${rev.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className="w-3.5 h-3.5"
                          fill={star <= rev.rating ? 'currentColor' : 'none'}
                        />
                      ))}
                    </div>
                    <p className="mt-3 text-sm text-[#F5E3D8]/90 leading-relaxed">“{rev.comment}”</p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#F5E3D8]/15 flex items-center justify-between text-xs text-[#F5E3D8]/75">
                    <span className="font-medium text-[#F5E3D8]">{rev.customerName}</span>
                    {rev.productName && (
                      <span className="truncate max-w-[160px] text-[#A66A3F]">{rev.productName}</span>
                    )}
                  </div>
                </article>
              ))}
            </div>

            {approvedReviews.length > 3 && (
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={slideIndex === 0}
                  onClick={() => setSlideIndex((i) => Math.max(0, i - 1))}
                  aria-label="Previous reviews"
                  className="w-9 h-9 rounded-lg bg-[#A66A3F] text-[#F5E3D8] disabled:opacity-40 flex items-center justify-center hover:bg-[#8C5630]"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={slideIndex >= maxSlide - 2}
                  onClick={() => setSlideIndex((i) => Math.min(maxSlide, i + 1))}
                  aria-label="Next reviews"
                  className="w-9 h-9 rounded-lg bg-[#A66A3F] text-[#F5E3D8] disabled:opacity-40 flex items-center justify-center hover:bg-[#8C5630]"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Submit Review Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1D3021]/60 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Submit a customer review"
        >
          <div className="w-full max-w-md bg-[#F5E3D8] border border-[#263D2B]/20 rounded-xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-serif text-xl text-[#263D2B]">Write a Review</h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close review form"
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#A66A3F] hover:bg-[#ECD4C5]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {productName && (
              <p className="text-xs text-[#263D2B]/75 mb-4">
                Reviewing: <span className="font-medium text-[#263D2B]">{productName}</span>
              </p>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1.5">Your Name</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] placeholder:text-[#263D2B]/50 focus:outline-none focus:border-[#A66A3F]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1.5">Rating</label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => setRating(num)}
                      aria-label={`Rate ${num} stars`}
                      className="p-1 text-[#A66A3F]"
                    >
                      <Star className="w-6 h-6" fill={num <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#263D2B] mb-1.5">Your Review</label>
                <textarea
                  required
                  rows={4}
                  maxLength={1500}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share honest feedback on freshness, aroma, packaging, or delivery..."
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg bg-[#ECD4C5] border border-[#263D2B]/20 text-[#263D2B] placeholder:text-[#263D2B]/50 focus:outline-none focus:border-[#A66A3F]"
                />
              </div>

              {errorMsg && <p className="text-xs font-medium text-[#A66A3F]">{errorMsg}</p>}

              <p className="text-[11px] text-[#263D2B]/70">
                Reviews appear on the storefront after approval in the Divine Organics Admin Dashboard.
              </p>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#263D2B]/25 text-xs font-medium text-[#263D2B] hover:bg-[#ECD4C5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-lg bg-[#A66A3F] text-[#F5E3D8] text-xs font-medium hover:bg-[#8C5630] disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </section>
  );
};
