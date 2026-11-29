import { db } from '@/DB';
import { notifications } from '@/shared/notifications';
import { registerAccountCleanup } from '@/AUTH';
import type { CartRecord, Order, Review } from './types';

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

  await notifications.deleteForUser(user.id);
});
