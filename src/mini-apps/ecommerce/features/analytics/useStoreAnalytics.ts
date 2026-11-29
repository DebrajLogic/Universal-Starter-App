'use client';

// ============================================================================
// ANALYTICS FEATURE
// Owns sales calculations used by the admin analytics screen.
// Only delivered orders count toward revenue and sales totals.
// ============================================================================

import { useMemo } from 'react';
import type { Order, Product } from '../../data/types';

export function useStoreAnalytics(orders: Order[], products: Product[]) {
  const deliveredOrders = useMemo(
    () => orders.filter(order => order.status === 'delivered'),
    [orders]
  );

  const deliveredRevenue = useMemo(
    () => deliveredOrders.reduce((sum, order) => sum + order.total, 0),
    [deliveredOrders]
  );

  const deliveredUnits = useMemo(
    () => deliveredOrders.reduce(
      (sum, order) => sum + order.items.reduce((total, item) => total + item.quantity, 0),
      0
    ),
    [deliveredOrders]
  );

  const averageOrderValue = deliveredOrders.length ? deliveredRevenue / deliveredOrders.length : 0;

  const categorySales = useMemo(() => {
    const totals = new Map<string, number>();
    for (const order of deliveredOrders) {
      for (const item of order.items) {
        const category = item.category || products.find(product => product.id === item.product_id)?.category || 'Other';
        totals.set(category, (totals.get(category) || 0) + item.price * item.quantity);
      }
    }
    return [...totals.entries()]
      .map(([name, revenue]) => ({ name, revenue }))
      .sort((a, b) => b.revenue - a.revenue);
  }, [deliveredOrders, products]);

  return { deliveredOrders, deliveredRevenue, deliveredUnits, averageOrderValue, categorySales };
}
