'use client';

// ============================================================================
// ADMIN ORDER AND REVIEW ACTIONS
// Keeps order status changes, order removal, and review moderation out of
// the main E-Commerce controller.
// ============================================================================

import type { Dispatch, SetStateAction } from 'react';
import type { Order, Review } from '../../data/types';
import { deleteOrder, updateOrder, updateReview } from '../../data/actions';
import { notifications, notify } from '@/MainApp';

type Args = {
  setOrders: Dispatch<SetStateAction<Order[]>>;
  setReviews: Dispatch<SetStateAction<Review[]>>;
};

export function useAdminOrderActions({ setOrders, setReviews }: Args) {
  async function toggleReviewVisibility(review: Review) {
    try {
      const visible = review.visible === false;
      await updateReview(review.id, { visible });
      setReviews(current =>
        current.map(item => item.id === review.id ? { ...item, visible } : item),
      );
      notify.success(visible ? 'Review is now public.' : 'Review hidden from the store.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update review.');
    }
  }

  async function changeOrderStatus(order: Order, status: Order['status']) {
    try {
      await updateOrder(order.id, { status });

      if (status !== order.status) {
        await notifications.create({
          user_id: order.user_id,
          title: status === 'cancelled'
            ? 'Order cancelled'
            : status === 'delivered'
              ? 'Order delivered'
              : status === 'shipped'
                ? 'Order shipped'
                : status === 'processing'
                  ? 'Order processing'
                  : 'Order placed',
          product_name: order.items[0]?.name,
          product_image: order.items[0]?.image,
          order_id: order.id,
          message: order.items.length > 1
            ? `${order.items[0]?.name || 'Your item'} and ${order.items.length - 1} more item(s) — ${status}.`
            : `${order.items[0]?.name || 'Your item'} — ${status}.`,
          href: '/ecommerce/orders',
        }).catch(() => undefined);
      }

      setOrders(current =>
        current.map(item => item.id === order.id ? { ...item, status } : item),
      );
      notify.success('Order status updated.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not update order.');
    }
  }

  async function removeOrderRecord(order: Order) {
    if (!window.confirm('Delete order #' + order.id.slice(0, 8) + '? This cannot be undone.')) return;

    try {
      await deleteOrder(order.id);
      setOrders(current => current.filter(item => item.id !== order.id));
      notify.success('Order deleted.');
    } catch (error) {
      notify.error(error instanceof Error ? error.message : 'Could not delete order.');
    }
  }

  return { toggleReviewVisibility, changeOrderStatus, removeOrderRecord };
}
