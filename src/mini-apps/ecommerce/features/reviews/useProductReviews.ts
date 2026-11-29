'use client';

// ============================================================================
// CUSTOMER PRODUCT REVIEWS
// Handles verified-purchase checks and create/update review writes.
// ============================================================================

import type { Dispatch, SetStateAction } from 'react';
import type { AuthUser } from '@/MainApp';
import type { Order, Product, Review } from '../../data/types';
import { createReview, updateReview } from '../../data/actions';
import { notify } from '@/MainApp';

type Args = {
  user: AuthUser | null;
  orders: Order[];
  reviews: Review[];
  reviewRating: number;
  reviewBody: string;
  setReviews: Dispatch<SetStateAction<Review[]>>;
  setBusy: Dispatch<SetStateAction<boolean>>;
};

export function useProductReviews({
  user,
  orders,
  reviews,
  reviewRating,
  reviewBody,
  setReviews,
  setBusy,
}: Args) {
  async function submitProductReview(product: Product) {
    if (!user) {
      notify.error('Sign in to write a review.');
      return;
    }

    const eligibleOrder = orders.find(order =>
      order.user_id === user.id &&
      order.status === 'delivered' &&
      order.items.some(item => item.product_id === product.id),
    );

    if (!eligibleOrder) {
      notify.error('You can review this product after its order is delivered.');
      return;
    }

    const existing = reviews.find(
      review => review.product_id === product.id && review.user_id === user.id,
    );
    const body = reviewBody.trim();

    if (body.length > 1000) {
      notify.error('Keep your review under 1,000 characters.');
      return;
    }

    setBusy(true);
    try {
      if (existing) {
        await updateReview(existing.id, {
          rating: reviewRating,
          body,
          customer_name: user.name,
        });
        setReviews(current =>
          current.map(review =>
            review.id === existing.id
              ? { ...review, rating: reviewRating, body, customer_name: user.name }
              : review,
          ),
        );
      } else {
        const saved = await createReview({
          product_id: product.id,
          user_id: user.id,
          order_id: eligibleOrder.id,
          customer_name: user.name,
          rating: reviewRating,
          body,
          visible: true,
          verified_purchase: true,
        });
        setReviews(current => [...current, saved as Review]);
      }

      notify.success(existing ? 'Your review was updated.' : 'Thanks for sharing your review.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not save your review.');
    } finally {
      setBusy(false);
    }
  }

  return { submitProductReview };
}
