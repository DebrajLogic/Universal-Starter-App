'use client';

// ============================================================================
// CUSTOMER DASHBOARD SCREEN
// Account overview, orders, notifications, and customer settings.
// ============================================================================

import Link from 'next/link';
import { UserRound, Package, Truck, Check } from 'lucide-react';
import { AccountSecurity, AuthSignOutButton, ThemeStudio, notify } from '@/MainApp';
import { money } from '../../../lib/formatters';
import type { Order, Product, Review } from '../../../data/types';
import { OrderProgress, StatusPill } from '../../orders/OrderStatus';
import CustomerOrdersScreen from '../Orders/CustomerOrdersScreen';

type Props = Record<string, any>;

export default function CustomerDashboardScreen(props: Props) {
  const {
    accountNotifications,
    accountTab,
    adminHref,
    busy,
    expandedOrderId,
    isAdmin,
    mode,
    orderReviewProductId,
    orders: rawOrders,
    ordersLoading = false,
    page,
    products: rawProducts,
    reviewBody,
    reviewRating,
    reviews: rawReviews,
    router,
    setAccountTab,
    setExpandedOrderId,
    setOrderReviewProductId,
    setReviewBody,
    setReviewRating,
    submitProductReview,
    toggleMode,
    user,
    withBreadcrumbContext,
  } = props;

  const orders = rawOrders as Order[];
  const products = rawProducts as Product[];
  const reviews = rawReviews as Review[];

  return (
    <section className="py-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Your space</p><h1 className="mt-2 font-serif text-5xl">Hello, {user?.name.split(' ')[0]}.</h1><p className="mt-3 text-color_5">Your orders, your details, all in one place.</p><div className="mt-10 grid gap-6 lg:grid-cols-[260px_1fr]"><aside className="h-fit rounded-2xl bg-color_2 p-5"><div className="flex items-center gap-3 border-b border-color_3 pb-5"><div className="flex h-11 w-11 items-center justify-center rounded-full bg-color_3"><UserRound/></div><div><p className="font-medium">{user?.name}</p><p className="text-xs text-color_5">{user?.email}</p></div></div><nav className="mt-4 space-y-1 text-sm"><button type="button" onClick={() => { setAccountTab('overview'); router.push(withBreadcrumbContext('/ecommerce/dashboard')); }} className={'block w-full rounded-lg px-3 py-2.5 text-left ' + (accountTab === 'overview' ? 'bg-color_3 font-medium' : 'hover:bg-color_3')}>Overview</button><button type="button" onClick={() => { setAccountTab('orders'); router.push(withBreadcrumbContext('/ecommerce/orders')); }} className={'block w-full rounded-lg px-3 py-2.5 text-left ' + (accountTab === 'orders' ? 'bg-color_3 font-medium' : 'hover:bg-color_3')}>My orders</button><button type="button" onClick={() => { setAccountTab('notifications'); router.push(withBreadcrumbContext('/ecommerce/dashboard/notifications')); }} className={'flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left ' + (accountTab === 'notifications' ? 'bg-color_3 font-medium' : 'hover:bg-color_3')}><span>Notifications</span>{accountNotifications.filter(item => !item.read_at).length > 0 && <span className="rounded-full bg-color_6 px-2 py-0.5 text-[10px] font-bold text-white">{accountNotifications.filter(item => !item.read_at).length}</span>}</button><button type="button" onClick={() => { setAccountTab('settings'); router.push(withBreadcrumbContext('/ecommerce/dashboard/settings')); }} className={'block w-full rounded-lg px-3 py-2.5 text-left ' + (accountTab === 'settings' ? 'bg-color_3 font-medium' : 'hover:bg-color_3')}>Settings</button>{isAdmin && <Link href={adminHref} className="block rounded-lg px-3 py-2.5 hover:bg-color_3">Admin panel</Link>}<AuthSignOutButton onError={message => notify.error(message)} redirectTo="/login?next=%2Fecommerce" className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-red-600 hover:bg-red-50" /></nav></aside><div className="min-w-0">{accountTab === 'notifications' ? <section className="rounded-2xl bg-color_2 p-6"><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Your updates</p><h2 className="mt-2 font-serif text-3xl">Notifications</h2><p className="mt-2 text-sm text-color_5">Order updates and important account messages.</p></div>{accountNotifications.length === 0 ? <p className="py-12 text-center text-sm text-color_5">You’re all caught up. New updates will show up here.</p> : <div className="divide-y divide-color_3">{accountNotifications.map(item => <article key={item.id} className={'flex items-start gap-4 py-4 ' + (item.read_at ? 'opacity-[0.55]' : '')}><div className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-color_3 bg-color_3">{item.product_image ? <img src={item.product_image} alt={item.product_name || 'Product'} className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center text-color_5"><Package size={20}/></div>}</div><div className="min-w-0 flex-1"><p className="font-semibold">{item.title}</p><p className="mt-1 text-sm leading-6 text-color_5">{item.product_name ? item.product_name + ' · ' : ''}{item.message.replace(/order #[a-f0-9]{8}/i, 'order')}</p><p className="mt-1 text-xs text-color_5">{item.created_at ? new Date(item.created_at).toLocaleString() : 'Just now'}</p>{item.href && <Link href={item.href} className="mt-2 inline-block text-xs font-semibold text-color_6 hover:underline">Open</Link>}</div><div className="flex shrink-0 gap-1">{!item.read_at && <button type="button" onClick={async () => { await import('@/shared/notifications').then(({ notifications }) => notifications.markRead(item.id)); }} className="rounded-lg border border-color_3 px-3 py-2 text-xs hover:bg-color_3">Mark read</button>}<button type="button" onClick={async () => { await import('@/shared/notifications').then(({ notifications }) => notifications.remove(item.id)); }} className="rounded-lg border border-color_3 px-3 py-2 text-xs text-red-500 hover:bg-red-500/10">Delete</button></div></article>)}</div>}</section>  : accountTab === 'settings' ? <section className="rounded-2xl bg-color_2 p-6">
  <div><p className="text-xs font-bold uppercase tracking-[0.22em] text-color_5">Your preferences</p><h2 className="mt-2 font-serif text-3xl">Settings</h2><p className="mt-2 text-sm text-color_5">Set the look and feel of your store.</p></div>
  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-b border-color_3 pb-5">
    <div><h3 className="text-sm font-semibold">Color mode</h3><p className="mt-1 text-xs text-color_5">Choose light or dark mode.</p></div>
    <button type="button" onClick={toggleMode} className="inline-flex items-center gap-2 rounded-full border border-color_3 px-4 py-2.5 text-sm font-semibold hover:bg-color_3">{mode === 'dark' ? 'Dark mode · Switch to light' : 'Light mode · Switch to dark'}</button>
  </div>
  <div className="mt-6"><ThemeStudio /></div>
</section> : accountTab === 'overview' ? <><div className="grid gap-4 sm:grid-cols-3"><div className="rounded-2xl bg-color_2 p-5"><Package className="text-color_5"/><p className="mt-4 text-3xl font-semibold">{ordersLoading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-color_3"/> : orders.filter(o => o.user_id === user?.id).length}</p><p className="text-xs text-color_5">Total orders</p></div><div className="rounded-2xl bg-color_2 p-5"><Truck className="text-color_5"/><p className="mt-4 text-3xl font-semibold">{ordersLoading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-color_3"/> : orders.filter(o => o.user_id === user?.id && ['placed','processing','shipped'].includes(o.status)).length}</p><p className="text-xs text-color_5">On the way</p></div><div className="rounded-2xl bg-color_2 p-5"><Check className="text-color_5"/><p className="mt-4 text-3xl font-semibold">{ordersLoading ? <span className="inline-block h-8 w-12 animate-pulse rounded bg-color_3"/> : orders.filter(o => o.user_id === user?.id && o.status === 'delivered').length}</p><p className="text-xs text-color_5">Delivered</p></div></div><AccountSecurity redirectTo="/ecommerce" onNotice={(type, message) => type === 'success' ? notify.success(message) : notify.error(message)} /><div className="mt-8 rounded-2xl bg-color_2 p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Recent orders</h2><button type="button" onClick={() => { setAccountTab('orders'); if (page !== 'orders') router.push('/ecommerce/orders'); }} className="text-sm underline">View all</button></div>{ordersLoading ? <div aria-busy="true" className="space-y-3 py-4">{[0,1,2].map(index => <div key={index} className="flex animate-pulse items-center justify-between gap-4 border-b border-color_3 py-4"><div className="space-y-2"><div className="h-4 w-40 rounded bg-color_3"/><div className="h-3 w-28 rounded bg-color_3"/></div><div className="h-5 w-20 rounded bg-color_3"/></div>)}</div> : orders.filter(o => o.user_id === user?.id).length === 0 ? <p className="py-12 text-center text-sm text-color_5">Your first order will show up here.</p> : orders.filter(o => o.user_id === user?.id).slice().sort((a,b) => (b.created_at || '').localeCompare(a.created_at || '')).slice(0,5).map(order => <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-color_3 py-4 text-sm"><div><p className="font-medium">{order.items[0]?.name || 'Order'}{order.items.length > 1 ? ` + ${order.items.length - 1} more` : ''}</p><p className="mt-1 text-xs text-color_5">{new Date(order.created_at || Date.now()).toLocaleDateString()} · {order.items.length} items</p>{!['delivered', 'cancelled'].includes(order.status) && <OrderProgress status={order.status}/>}</div><div className="flex items-center gap-4"><StatusPill status={order.status}/><b>{money(order.total)}</b></div></div>)}</div></> : <CustomerOrdersScreen
          orders={orders}
          loading={ordersLoading}
          userId={user?.id || ''}
          products={products}
          reviews={reviews}
          expandedOrderId={expandedOrderId}
          setExpandedOrderId={setExpandedOrderId}
          orderReviewProductId={orderReviewProductId}
          setOrderReviewProductId={setOrderReviewProductId}
          reviewRating={reviewRating}
          setReviewRating={setReviewRating}
          reviewBody={reviewBody}
          setReviewBody={setReviewBody}
          busy={busy}
          onSubmitReview={submitProductReview}
        />}</div></div></section>
  );
}
