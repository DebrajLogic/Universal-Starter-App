'use client';

// ============================================================================
// ORDER CONFIRMATION SCREEN
// Shows the result of checkout and links to the next customer actions.
// ============================================================================

import Link from 'next/link';
import type { Order } from '../../../data/types';
import { money } from '../../../lib/formatters';
import { OrderProgress, StatusPill } from '../../orders/OrderStatus';
import { Package, ShoppingBag, Check } from 'lucide-react';

type ThankYouScreenProps = {
  orders: Order[];
  ordersLoading?: boolean;
  orderId: string;
  userId?: string;
  withBreadcrumbContext: (href: string) => string;
};

export default function ThankYouScreen({
  orders,
  ordersLoading = false,
  orderId,
  userId,
  withBreadcrumbContext,
}: ThankYouScreenProps) {
  const confirmedOrder = orders.find(order => order.id === orderId && order.user_id === userId);

  return (
    <section className="mx-auto max-w-3xl py-12 sm:py-20">
                <div className="rounded-3xl border border-color_3 bg-color_2 px-6 py-10 text-center shadow-sm sm:px-12">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-300"><Check size={30}/></div>
                  <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-color_5">Order received</p>
                  <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Thank you for your order.</h1>
                  <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-color_5">{confirmedOrder ? 'Your order is saved. You can check its status and details any time from your order history.' : 'Your order has been placed. You can view its details in your order history.'}</p>
                  {ordersLoading && <div aria-busy="true" className="mx-auto mt-7 max-w-md animate-pulse rounded-2xl border border-color_3 bg-color_1 p-5 text-left"><div className="h-4 w-1/3 rounded bg-color_2"/><div className="mt-4 h-3 w-2/3 rounded bg-color_2"/><div className="mt-4 h-8 w-full rounded bg-color_2"/></div>}{confirmedOrder && <div className="mx-auto mt-7 max-w-md rounded-2xl border border-color_3 bg-color_1 p-5 text-left">
                    <div className="flex items-center justify-between gap-3"><span className="text-xs text-color_5">Order number</span><b className="font-mono text-sm">#{confirmedOrder.id.slice(0,8)}</b></div>
                    <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-color_5">Items</span><b className="text-sm">{confirmedOrder.items.reduce((sum,item) => sum + item.quantity,0)}</b></div>
                    <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-color_5">Order total</span><b className="text-lg">{money(confirmedOrder.total)}</b></div>
                    <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-color_5">Status</span><StatusPill status={confirmedOrder.status}/></div>{!['delivered', 'cancelled'].includes(confirmedOrder.status) && <OrderProgress status={confirmedOrder.status}/>}
                  </div>}
                  <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                    <Link href="/ecommerce" className="inline-flex items-center justify-center gap-2 rounded-full bg-color_6 px-6 py-3.5 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:opacity-90"><ShoppingBag size={16}/> Continue shopping</Link>
                    <Link href={withBreadcrumbContext('/ecommerce/orders')} className="inline-flex items-center justify-center gap-2 rounded-full border border-color_3 px-6 py-3.5 text-sm font-semibold transition hover:bg-color_3"><Package size={16}/> View my orders</Link>
                  </div>
                </div>
              </section>
  );
}
