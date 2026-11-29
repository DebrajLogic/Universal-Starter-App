// ============================================================================
// E-COMMERCE ACCOUNT CLEANUP
// Deletes only E-Commerce records owned by the account being removed.
// MainApp loads this module through the shared account-cleanup bootstrap.
// ============================================================================
import { db, registerAccountCleanup } from '@/MainApp';
import type { CartRecord, Order, Review } from './data/types';

// E-Commerce owns these records and registers their cleanup with shared AUTH.
registerAccountCleanup('ecommerce', async user => {
  const [orders, reviews, carts] = await Promise.all([
    db.getAll<Order>('ecom_orders'),
    db.getAll<Review>('ecom_reviews'),
    db.getAll<CartRecord>('ecom_carts'),
  ]);

  for (const order of orders.filter(item => item.user_id === user.id)) {
    await db.remove('ecom_orders', order.id);
  }
  for (const review of reviews.filter(item => item.user_id === user.id)) {
    await db.remove('ecom_reviews', review.id);
  }
  for (const cart of carts.filter(item => item.user_id === user.id)) {
    await db.remove('ecom_carts', cart.id);
  }
});
