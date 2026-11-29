// ============================================================================
 // CUSTOMER ORDERS SCREEN
 // Order history, order details, and verified-purchase reviews.
 // ============================================================================
'use client';

import type { Dispatch, SetStateAction } from 'react';
import { ChevronDown, Star } from 'lucide-react';
import type { Order, Product, Review } from '../../../data/types';
import { money } from '../../../lib/formatters';
import { ProductArt } from '../../catalog/ProductArt';
import { OrderProgress, StatusPill } from '../../orders/OrderStatus';
import { notify } from '@/MainApp';

type Props = {
  orders: Order[];
  userId: string;
  products: Product[];
  reviews: Review[];
  expandedOrderId: string | null;
  setExpandedOrderId: Dispatch<SetStateAction<string | null>>;
  orderReviewProductId: string | null;
  setOrderReviewProductId: Dispatch<SetStateAction<string | null>>;
  reviewRating: number;
  setReviewRating: Dispatch<SetStateAction<number>>;
  reviewBody: string;
  setReviewBody: Dispatch<SetStateAction<string>>;
  busy: boolean;
  onSubmitReview: (product: Product) => Promise<void>;
};

export default function CustomerOrdersScreen({
  orders,
  userId,
  products,
  reviews,
  expandedOrderId,
  setExpandedOrderId,
  orderReviewProductId,
  setOrderReviewProductId,
  reviewRating,
  setReviewRating,
  reviewBody,
  setReviewBody,
  busy,
  onSubmitReview,
}: Props) {
  return (
    <div className="max-h-[min(72vh,760px)] overflow-y-auto overscroll-contain rounded-2xl bg-color_2 p-6"><div className="mb-5"><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Order history</p><h2 className="mt-2 font-serif text-3xl">Your orders</h2></div>{orders.filter(o => o.user_id === userId).length === 0 ? <p className="py-12 text-center text-sm text-color_5">No orders yet. Your next favourite is waiting.</p> : orders.filter(o => o.user_id === userId).slice().sort((a,b) => (b.created_at || '').localeCompare(a.created_at || '')).map(order => <article key={order.id} className={'mb-3 rounded-2xl border p-4 transition-colors last:mb-0 sm:p-5 ' + (expandedOrderId === order.id ? 'border-color_6/40 bg-color_2/80 shadow-sm ring-1 ring-color_6/10' : 'border-color_3/70 bg-color_2/35 hover:bg-color_2/60')}><button type="button" onClick={() => setExpandedOrderId(current => current === order.id ? null : order.id)} aria-expanded={expandedOrderId === order.id} className="flex w-full flex-wrap items-center justify-between gap-3 text-left"><div className="min-w-0 flex-1"><p className="font-semibold">Order #{order.id.slice(0,8)}</p><p className="mt-1 text-xs text-color_5">{new Date(order.created_at || Date.now()).toLocaleString()} · {order.items.reduce((sum,item) => sum + item.quantity,0)} items</p><div className="mt-3 flex items-center gap-2">{order.items.slice(0,4).map(item => <div key={item.product_id} className="h-12 w-12 overflow-hidden rounded-lg border border-color_3 bg-color_3" title={item.name}><ProductArt product={products.find(product => product.id === item.product_id) || {id:item.product_id,name:item.name,description:'',category:item.category || '',price:item.price,stock:0,active:true,image:item.image} as Product} square/></div>)}{order.items.length > 4 && <span className="flex h-12 min-w-12 items-center justify-center rounded-lg bg-color_3 px-2 text-xs font-semibold text-color_5">+{order.items.length - 4} more</span>}</div></div><div className="flex shrink-0 items-center gap-3"><StatusPill status={order.status}/><b>{money(order.total)}</b><ChevronDown size={17} className={'transition-transform ' + (expandedOrderId === order.id ? 'rotate-180' : '')}/></div></button>{!['delivered', 'cancelled'].includes(order.status) && <OrderProgress status={order.status}/>}{expandedOrderId === order.id && <div className="mt-4 border-t border-color_3 pt-4"><h3 className="text-sm font-semibold">Order details</h3><div className="mt-3 space-y-3">{order.items.map(item => <><div key={item.product_id} className="flex items-center gap-3"><div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-color_2"><ProductArt product={products.find(product => product.id === item.product_id) || {id:item.product_id,name:item.name,description:'',category:item.category || '',price:item.price,stock:0,active:true,image:item.image} as Product} square/></div><div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.name}</p><p className="mt-1 text-xs text-color_5">Qty {item.quantity} · {money(item.price)} each</p>{(() => { const ownReview = reviews.find(review => review.product_id === item.product_id && review.user_id === userId); return ownReview ? <div className="mt-2 flex items-center gap-2"><span className="inline-flex items-center gap-0.5" aria-label={'Your rating: ' + ownReview.rating + ' out of 5'}>{[1,2,3,4,5].map(n => <Star key={n} size={12} className={n <= ownReview.rating ? 'fill-amber-400 text-amber-500' : 'text-color_5'}/>)}</span><span className="text-[10px] text-color_5">Your review</span></div> : null; })()}</div><b className="text-sm">{money(item.price * item.quantity)}</b></div>{order.status === 'delivered' && <div className="ml-[68px] mt-2"><button type="button" onClick={() => { const product = products.find(p => p.id === item.product_id); if (!product) return notify.error('This product is no longer in the catalog.'); const own = reviews.find(r => r.product_id === item.product_id && r.user_id === userId); setOrderReviewProductId(current => current === item.product_id ? null : item.product_id); setReviewRating(own?.rating ?? 5); setReviewBody(own?.body ?? ''); }} className="text-xs font-semibold text-color_6 underline">{reviews.some(r => r.product_id === item.product_id && r.user_id === userId) ? 'Edit review' : 'Write a review'}</button>{orderReviewProductId === item.product_id && <div className="mt-3 rounded-xl border border-color_3 bg-color_1 p-4"><p className="text-sm font-semibold">Review {item.name}</p><div className="mt-3 flex gap-1" role="group" aria-label="Choose rating">{[1,2,3,4,5].map(n => <button key={n} type="button" onClick={() => setReviewRating(n)} aria-label={n + ' stars'}><Star size={21} className={n <= reviewRating ? 'fill-amber-400 text-amber-500' : 'text-color_5'}/></button>)}</div><textarea value={reviewBody} onChange={e => setReviewBody(e.target.value)} maxLength={1000} rows={3} placeholder="Share your experience..." className="mt-3 w-full rounded-lg border border-color_3 bg-color_2 p-3 text-sm"/><div className="mt-3 flex justify-end gap-2"><button type="button" onClick={() => setOrderReviewProductId(null)} className="rounded-full border border-color_3 px-4 py-2 text-xs">Cancel</button><button type="button" disabled={busy} onClick={() => { const product = products.find(p => p.id === item.product_id); if (product) void onSubmitReview(product).then(() => setOrderReviewProductId(null)); }} className="rounded-full bg-color_6 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{reviews.some(r => r.product_id === item.product_id && r.user_id === userId) ? 'Update review' : 'Submit review'}</button></div></div>}</div>}</>)} </div><div className="mt-4 border-t border-color_3 pt-3 text-sm"><div className="flex justify-between"><span className="text-color_5">Subtotal</span><span>{money(order.subtotal)}</span></div><div className="mt-2 flex justify-between"><span className="text-color_5">Shipping</span><span>{order.shipping ? money(order.shipping) : 'Free'}</span></div><div className="mt-2 flex justify-between font-semibold"><span>Total</span><span>{money(order.total)}</span></div></div><p className="mt-4 text-xs leading-5 text-color_5">Deliver to: {order.address}</p></div>}</article>)}</div>}</div>
  );
}
