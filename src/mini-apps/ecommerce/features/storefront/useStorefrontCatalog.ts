'use client';

// ============================================================================
// STOREFRONT FEATURE — CATALOG STATE
// Owns storefront search, category filters, sorting, arrivals, and best sellers.
// This keeps catalog behavior out of the app-level route coordinator.
// ============================================================================

import { useMemo, useState } from 'react';
import type { Order, Product } from '../../data/types';

export type BestSeller = { product: Product; units: number };

export function useStorefrontCatalog(products: Product[], orders: Order[], userId?: string) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('featured');

  const activeProducts = useMemo(() => {
    let result = products.filter(product => product.active);
    if (category !== 'All') result = result.filter(product => product.category === category);
    if (query.trim()) {
      const search = query.toLowerCase();
      result = result.filter(product =>
        (product.name + ' ' + product.description + ' ' + product.category).toLowerCase().includes(search)
      );
    }
    if (sort === 'price-low') result.sort((a, b) => a.price - b.price);
    if (sort === 'price-high') result.sort((a, b) => b.price - a.price);
    if (sort === 'newest') result.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
    if (sort === 'featured') result.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
    return result;
  }, [products, category, query, sort]);

  const bestSellers = useMemo(() => {
    const sold = new Map<string, number>();
    for (const order of orders) {
      if (order.status !== 'delivered') continue;
      for (const item of order.items) sold.set(item.product_id, (sold.get(item.product_id) || 0) + item.quantity);
    }
    return products.filter(product => product.active)
      .map(product => ({ product, units: sold.get(product.id) || 0 }))
      .filter(entry => entry.units > 0)
      .sort((a, b) => b.units - a.units)
      .slice(0, 5);
  }, [orders, products]);

  const purchasedProductIds = useMemo(() => new Set(
    orders
      .filter(order => order.status !== 'cancelled' && order.user_id === userId)
      .flatMap(order => order.items.map(item => item.product_id))
  ), [orders, userId]);

  const newArrivals = useMemo(() => products
    .filter(product => product.active && product.created_at && Date.now() - new Date(product.created_at).getTime() <= 30 * 24 * 60 * 60 * 1000)
    .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
    .slice(0, 10), [products]);

  const categories = useMemo(() => [
    'All',
    ...Array.from(new Set(products.filter(product => product.active).map(product => product.category))),
  ], [products]);

  return {
    query, setQuery, category, setCategory, sort, setSort,
    activeProducts, bestSellers, purchasedProductIds, newArrivals, categories,
  };
}
