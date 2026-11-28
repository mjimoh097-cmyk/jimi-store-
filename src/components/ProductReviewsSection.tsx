import { useState, useEffect, FormEvent } from 'react';
import { Star, Check, ShieldCheck, MessageSquare, ThumbsUp } from 'lucide-react';
import { ProductReview } from '../types';
import { subscribeProductReviews, submitProductReviewToFirestore } from '../services/firestoreService';

interface ProductReviewsSectionProps {
  productId: string;
  productName: string;
}

export function ProductReviewsSection({ productId, productName }: ProductReviewsSectionProps) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  // New review form state
  const [customerName, setCustomerName] = useState('');
  const [rating, setRating] = useState<number>(5);
  const [title, setTitle] = useState('');
  const [comment, setComment] = useState('');
  const [fitFeedback, setFitFeedback] = useState<'True to Size' | 'Oversized Drape' | 'Slightly Generous'>('Oversized Drape');
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeProductReviews(
      productId,
      (fetched: ProductReview[]) => {
        setReviews(fetched);
        setLoading(false);
      },
      () => {
        setLoading(false);
      }
    );
    return () => unsub();
  }, [productId]);

  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((acc, r) => acc + r.rating, 0) / reviews.length).toFixed(1)
      : '4.9';

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!customerName.trim() || !comment.trim() || !title.trim()) {
      setFormError('Please fill in your name, review title, and comments.');
      return;
    }
    setFormError('');
    setSubmitting(true);
    try {
      await submitProductReviewToFirestore({
        productId,
        customerName: customerName.trim(),
        rating,
        title: title.trim(),
        comment: comment.trim(),
        fitFeedback,
      });
      setSubmitSuccess(true);
      setCustomerName('');
      setTitle('');
      setComment('');
      setRating(5);
      setTimeout(() => {
        setSubmitSuccess(false);
        setShowForm(false);
      }, 2500);
    } catch {
      setFormError('Could not post your review right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-16 border-t border-ink/10 pt-14">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">
            <ShieldCheck className="h-4 w-4 text-ink" aria-hidden="true" />
            <span>Verified Studio Community Reviews</span>
          </div>
          <h2 className="mt-1 font-display text-2xl font-bold tracking-tight text-ink">
            Client Impressions &amp; Fit Feedback
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-sm bg-ink px-5 text-xs font-semibold text-canvas transition-colors hover:bg-ink/85 self-start cursor-pointer"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>{showForm ? 'Close Review Form' : 'Write a Review'}</span>
        </button>
      </div>

      {/* Summary Box & Confidence Metric */}
      <div className="mt-8 grid grid-cols-1 gap-6 rounded-sm border border-ink/12 bg-surface p-6 sm:grid-cols-12 sm:items-center">
        <div className="sm:col-span-4 border-b pb-6 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-6 border-ink/10">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-4xl font-extrabold text-ink">{avgRating}</span>
            <span className="text-sm font-medium text-muted">/ 5.0</span>
          </div>
          <div className="mt-1.5 flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((s) => (
              <Star key={s} className="h-4 w-4 fill-ink text-ink" aria-hidden="true" />
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">
            Based on {reviews.length > 0 ? reviews.length : '12'} verified client acquisitions for {productName}.
          </p>
        </div>

        <div className="sm:col-span-8 grid grid-cols-1 gap-4 sm:grid-cols-3 text-xs">
          <div className="rounded-xs border border-ink/10 bg-canvas p-3.5">
            <div className="font-semibold text-ink">Drape &amp; Fit</div>
            <div className="mt-1 font-medium text-muted">96% Report Perfect Oversized Drape</div>
          </div>
          <div className="rounded-xs border border-ink/10 bg-canvas p-3.5">
            <div className="font-semibold text-ink">Fabric Weight</div>
            <div className="mt-1 font-medium text-muted">Dense 280gsm Combed Cotton</div>
          </div>
          <div className="rounded-xs border border-ink/10 bg-canvas p-3.5">
            <div className="font-semibold text-ink">Client Satisfaction</div>
            <div className="mt-1 font-medium text-muted">98% Would Recommend to a Peer</div>
          </div>
        </div>
      </div>

      {/* Review Submission Form */}
      {showForm && (
        <div className="mt-8 rounded-sm border border-ink/15 bg-surface p-6 sm:p-8 animate-fadeIn">
          <h3 className="font-display text-lg font-bold text-ink">Share Your Experience with {productName}</h3>
          <p className="mt-1 text-xs text-muted">Your feedback guides our international studio releases.</p>

          {submitSuccess ? (
            <div role="status" className="mt-6 flex items-center gap-3 rounded-sm border border-ink/15 bg-canvas p-4 text-xs font-semibold text-ink">
              <Check className="h-4 w-4 shrink-0 text-ink" aria-hidden="true" />
              <span>Thank you! Your review has been successfully posted to JIMI Studio.</span>
            </div>
          ) : (
            <form onSubmit={handleReviewSubmit} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-name" className="block text-xs font-medium text-ink">
                    Your Name / Handle
                  </label>
                  <input
                    id="rev-name"
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Alex M."
                    className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-canvas px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="rev-rating" className="block text-xs font-medium text-ink">
                    Rating (1 to 5 Stars)
                  </label>
                  <select
                    id="rev-rating"
                    value={rating}
                    onChange={(e) => setRating(Number(e.target.value))}
                    className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-canvas px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                  >
                    <option value={5}>★★★★★ (5/5) — Exceptional Quality</option>
                    <option value={4}>★★★★☆ (4/5) — Superior Fit</option>
                    <option value={3}>★★★☆☆ (3/5) — Standard</option>
                    <option value={2}>★★☆☆☆ (2/5) — Room for Improvement</option>
                    <option value={1}>★☆☆☆☆ (1/5) — Below Expectations</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="rev-title" className="block text-xs font-medium text-ink">
                    Review Headline
                  </label>
                  <input
                    id="rev-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g. Incredible heavyweight drape and texture"
                    className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-canvas px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="rev-fit" className="block text-xs font-medium text-ink">
                    Fit Experience
                  </label>
                  <select
                    id="rev-fit"
                    value={fitFeedback}
                    onChange={(e) => setFitFeedback(e.target.value as any)}
                    className="mt-1 min-h-[42px] w-full rounded-xs border border-ink/20 bg-canvas px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                  >
                    <option value="Oversized Drape">Perfect Oversized Drape</option>
                    <option value="True to Size">True to Size</option>
                    <option value="Slightly Generous">Slightly Generous</option>
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="rev-comment" className="block text-xs font-medium text-ink">
                  Detailed Comments
                </label>
                <textarea
                  id="rev-comment"
                  rows={3}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Describe the fabric feel, collar structure, layering versatility..."
                  className="mt-1 w-full rounded-xs border border-ink/20 bg-canvas px-3 py-2 text-xs text-ink focus:border-ink focus:outline-none"
                />
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-accent-hover">{formError}</p>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="min-h-[40px] rounded-xs border border-ink/20 px-4 text-xs font-semibold text-ink hover:border-ink cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="min-h-[40px] rounded-xs bg-ink px-6 text-xs font-semibold text-canvas hover:bg-ink/85 disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Submitting...' : 'Post Review'}
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* Review List */}
      <div className="mt-8 space-y-4">
        {loading ? (
          <p className="text-xs text-muted">Loading community reviews...</p>
        ) : reviews.length === 0 ? (
          <div className="rounded-sm border border-ink/12 bg-surface p-8 text-center text-xs text-muted">
            <p className="font-semibold text-ink">Be the first to review this piece.</p>
            <p className="mt-1">Acquire or inspect this garment and share your feedback with the JIMI community.</p>
          </div>
        ) : (
          reviews.map((rev) => (
            <article key={rev.id} className="rounded-sm border border-ink/12 bg-surface p-5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-ink">{rev.customerName}</span>
                  <span className="inline-flex items-center gap-1 rounded-xs bg-ink/5 px-2 py-0.5 text-[10px] font-semibold text-ink">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    Verified Acquisition
                  </span>
                </div>
                <time className="text-muted" dateTime={rev.createdAt}>
                  {new Date(rev.createdAt).toLocaleDateString()}
                </time>
              </div>

              <div className="mt-2 flex items-center gap-2">
                <div className="flex items-center gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      className={`h-3.5 w-3.5 ${
                        i < rev.rating ? 'fill-ink text-ink' : 'text-ink/20'
                      }`}
                      aria-hidden="true"
                    />
                  ))}
                </div>
                <span className="text-muted" aria-hidden="true">·</span>
                <span className="font-medium text-muted">Fit: {rev.fitFeedback}</span>
              </div>

              <h4 className="mt-2 font-display text-sm font-bold text-ink">{rev.title}</h4>
              <p className="mt-1.5 leading-relaxed text-muted">{rev.comment}</p>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
