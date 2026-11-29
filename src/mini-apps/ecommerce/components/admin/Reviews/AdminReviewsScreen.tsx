'use client';

// ============================================================================
// ADMIN REVIEWS SCREEN
// Shows customer reviews and lets the admin hide or restore each review.
// ============================================================================

import { Check, Star } from 'lucide-react';
import type { Product, Review } from '../../../data/types';
import { formatReviewDate } from '../../../lib/formatters';
import { ProductArt } from '../../catalog/ProductArt';

type AdminReviewsScreenProps = {
  products: Product[];
  reviews: Review[];
  loading?: boolean;
  onToggleVisibility: (review: Review) => void | Promise<void>;
};

export default function AdminReviewsScreen({
  products,
  reviews,
  loading = false,
  onToggleVisibility,
}: AdminReviewsScreenProps) {
  return (
    <div className="mt-5 max-h-[min(68vh,760px)] overflow-y-auto overscroll-contain rounded-2xl bg-color_2">
      {loading ? <div aria-busy="true" className="space-y-4 p-5">{[0,1,2].map(index => <div key={index} className="flex animate-pulse gap-4 border-b border-color_3 pb-4"><div className="h-16 w-16 rounded-xl bg-color_3"/><div className="flex-1 space-y-2"><div className="h-4 w-1/2 rounded bg-color_3"/><div className="h-3 w-3/4 rounded bg-color_3"/><div className="h-3 w-1/3 rounded bg-color_3"/></div></div>)}</div> : reviews.length === 0 ? (
        <p className="p-10 text-center text-sm text-color_5">Customer reviews will appear here.</p>
      ) : (
        reviews.slice().sort((a, b) => (b.created_at || '').localeCompare(a.created_at || '')).map(review => (
          <article key={review.id} className="flex flex-wrap items-start justify-between gap-4 border-b border-color_3 p-5">
            <div className="flex min-w-0 flex-1 items-start gap-4">
              <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-color_3">
                <ProductArt
                  product={products.find(product => product.id === review.product_id) || {
                    id: review.product_id,
                    name: 'Deleted product',
                    description: '',
                    category: '',
                    price: 0,
                    stock: 0,
                    active: false,
                  } as Product}
                  square
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{products.find(product => product.id === review.product_id)?.name || 'Deleted product'}</p>
                <p className="mt-1 text-xs text-color_5">
                  {review.customer_name} · {formatReviewDate(review.created_at)} · Order #{review.order_id.slice(0, 8)}{' '}
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                    <Check size={12} /> Verified purchase
                  </span>
                </p>
                <div className="mt-2 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map(n => (
                    <Star key={n} size={13} className={n <= review.rating ? 'fill-amber-400 text-amber-500' : 'text-color_5'} />
                  ))}
                </div>
                {review.body && <p className="mt-2 whitespace-pre-wrap text-sm text-color_5">{review.body}</p>}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void onToggleVisibility(review)}
              className="rounded-full border border-color_3 px-3 py-2 text-xs font-semibold"
            >
              {review.visible === false ? 'Show review' : 'Hide review'}
            </button>
          </article>
        ))
      )}
    </div>
  );
}
