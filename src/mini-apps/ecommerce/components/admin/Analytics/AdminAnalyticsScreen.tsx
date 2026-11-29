'use client';

// ============================================================================
// ADMIN ANALYTICS SCREEN
// Displays delivered sales, best sellers, category revenue, and order status.
// Calculations stay in the analytics and catalog feature hooks.
// ============================================================================

import type { Order } from '../../../data/types';
import type { BestSeller } from '../../../features/storefront/useStorefrontCatalog';
import { money } from '../../../lib/formatters';
import { ProductArt } from '../../catalog/ProductArt';

type CategorySale = { name: string; revenue: number };

type AdminAnalyticsScreenProps = {
  orders: Order[];
  bestSellers: BestSeller[];
  deliveredRevenue: number;
  deliveredOrders: Order[];
  deliveredUnits: number;
  averageOrderValue: number;
  categorySales: CategorySale[];
  loading?: boolean;
};

export default function AdminAnalyticsScreen({
  orders,
  bestSellers,
  deliveredRevenue,
  deliveredOrders,
  deliveredUnits,
  averageOrderValue,
  categorySales,
  loading = false,
}: AdminAnalyticsScreenProps) {
  if (loading) return <div aria-busy="true" className="mt-6 space-y-6"><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0,1,2,3].map(index => <div key={index} className="h-28 animate-pulse rounded-2xl bg-color_2"/>)}</div><div className="grid gap-5 lg:grid-cols-2"><div className="h-64 animate-pulse rounded-2xl bg-color_2"/><div className="h-64 animate-pulse rounded-2xl bg-color_2"/></div></div>;

  return (
    <div className="mt-6 space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl bg-color_2 p-5">
          <p className="text-xs text-color_5">Delivered revenue</p>
          <p className="mt-3 text-3xl font-semibold">{money(deliveredRevenue)}</p>
        </div>
        <div className="rounded-2xl bg-color_2 p-5">
          <p className="text-xs text-color_5">Delivered orders</p>
          <p className="mt-3 text-3xl font-semibold">{deliveredOrders.length}</p>
        </div>
        <div className="rounded-2xl bg-color_2 p-5">
          <p className="text-xs text-color_5">Units sold</p>
          <p className="mt-3 text-3xl font-semibold">{deliveredUnits}</p>
        </div>
        <div className="rounded-2xl bg-color_2 p-5">
          <p className="text-xs text-color_5">Average order value</p>
          <p className="mt-3 text-3xl font-semibold">{money(averageOrderValue)}</p>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-2xl bg-color_2 p-5">
          <h2 className="font-semibold">Best-selling products</h2>
          <p className="mt-1 text-xs text-color_5">Ranked by units in delivered orders</p>
          {bestSellers.length ? (
            <div className="mt-5 space-y-4">
              {bestSellers.map(({ product, units }) => (
                <div key={product.id} className="flex items-center gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-color_3">
                    <ProductArt product={product} square />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-3 text-sm">
                      <span className="truncate font-medium">{product.name}</span>
                      <b>{units}</b>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-color_3">
                      <div className="h-full rounded-full bg-emerald-600" style={{ width: (units / Math.max(...bestSellers.map(item => item.units)) * 100) + '%' }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-color_5">Best sellers appear after orders are delivered.</p>
          )}
        </section>

        <section className="rounded-2xl bg-color_2 p-5">
          <h2 className="font-semibold">Top categories</h2>
          <p className="mt-1 text-xs text-color_5">Based on delivered product revenue</p>
          {categorySales.length ? (
            <div className="mt-5 space-y-4">
              {categorySales.map((entry, index) => (
                <div key={entry.name}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span>{entry.name}{index === 0 ? ' · Top category' : ''}</span>
                    <b>{money(entry.revenue)}</b>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-color_3">
                    <div className="h-full rounded-full bg-color_6" style={{ width: (entry.revenue / Math.max(...categorySales.map(item => item.revenue)) * 100) + '%' }} />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-color_5">Category insights appear after deliveries.</p>
          )}
        </section>
      </div>

      <section className="rounded-2xl bg-color_2 p-5">
        <h2 className="font-semibold">Order status</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {(['placed', 'processing', 'shipped', 'delivered', 'cancelled'] as const).map(status => (
            <div key={status} className="rounded-xl bg-color_3 p-4">
              <p className="text-xs capitalize text-color_5">{status}</p>
              <p className="mt-2 text-2xl font-semibold">{orders.filter(order => order.status === status).length}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
