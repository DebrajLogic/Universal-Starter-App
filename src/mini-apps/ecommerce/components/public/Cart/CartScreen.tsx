'use client';

// ============================================================================
// CART SCREEN
// Owns the shopping bag layout and line-item controls.
// Cart persistence and quantity rules are supplied by the cart feature.
// ============================================================================

import Link from 'next/link';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import type { CartLine, Product } from '../../../data/types';
import { money, salePrice } from '../../../lib/formatters';
import { ProductArt } from '../../catalog/ProductArt';

type CartDetail = CartLine & { product: Product };

type CartScreenProps = {
  cartDetails: CartDetail[];
  subtotal: number;
  shipping: number;
  breadcrumbProductId: string | null;
  updateQuantity: (productId: string, quantity: number) => void;
  isLoading?: boolean;
};

export default function CartScreen({ cartDetails, subtotal, shipping, breadcrumbProductId, updateQuantity, isLoading = false }: CartScreenProps) {
  return (
    <section className="mx-auto max-w-4xl py-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Your selection</p><h1 className="mt-2 font-serif text-5xl">Shopping bag</h1>{isLoading ? <div aria-busy="true" className="mt-10 grid gap-10 md:grid-cols-[1fr_300px]"><div className="space-y-5">{[0,1,2].map(index => <div key={index} className="flex animate-pulse gap-4 border-b border-color_3 pb-5"><div className="h-28 w-28 shrink-0 rounded-xl bg-color_2"/><div className="flex-1 space-y-3 pt-2"><div className="h-4 w-2/3 rounded bg-color_2"/><div className="h-3 w-1/3 rounded bg-color_2"/><div className="h-8 w-24 rounded-full bg-color_2"/></div></div>)}</div><aside className="h-64 animate-pulse rounded-2xl bg-color_2"/></div> : cartDetails.length === 0 ? <div className="py-20 text-center"><ShoppingBag className="mx-auto mb-4 text-stone-300" size={42}/><p className="text-color_5">Your bag is waiting for something good.</p><Link href="/ecommerce" className="mt-6 inline-flex rounded-full bg-color_6 px-6 py-3 text-sm text-white">Explore the store</Link></div> : <div className="mt-10 grid gap-10 md:grid-cols-[1fr_300px]"><div className="space-y-5">{cartDetails.map(line => <div key={line.product.id} className="flex gap-4 border-b border-color_3 pb-5"><div className="w-28 shrink-0 overflow-hidden rounded-xl"><ProductArt product={line.product}/></div><div className="min-w-0 flex-1"><p className="font-medium">{line.product.name}</p><p className="mt-1 text-sm text-color_5">{money(salePrice(line.product))}</p><div className="mt-4 inline-flex items-center gap-3 rounded-full border border-color_3 px-3 py-1.5"><button onClick={() => updateQuantity(line.product.id, line.quantity - 1)} aria-label="Decrease quantity"><Minus size={13}/></button><span className="text-sm tabular-nums">{line.quantity}</span><button onClick={() => updateQuantity(line.product.id, line.quantity + 1)} aria-label="Increase quantity"><Plus size={13}/></button></div></div><div className="text-right"><p className="font-medium">{money(salePrice(line.product) * line.quantity)}</p><button onClick={() => updateQuantity(line.product.id, 0)} className="mt-3 text-xs text-color_5 hover:text-red-600"><Trash2 size={15}/></button></div></div>)}</div><aside className="h-fit rounded-2xl bg-color_2 p-6"><h2 className="font-semibold">Order summary</h2><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><span className="text-color_5">Subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between"><span className="text-color_5">Shipping</span><span>{shipping ? money(shipping) : 'Free'}</span></div><div className="flex justify-between border-t border-color_3 pt-4 text-base font-semibold"><span>Total</span><span>{money(subtotal + shipping)}</span></div></div><Link href={breadcrumbProductId ? '/ecommerce/checkout?fromProduct=' + encodeURIComponent(breadcrumbProductId) : '/ecommerce/checkout'} className="mt-6 flex items-center justify-center rounded-full bg-color_6 px-5 py-3.5 text-sm font-semibold text-white">Continue to checkout <ArrowRight size={15} className="ml-2"/></Link><p className="mt-4 text-center text-[11px] text-color_5">Shipping is free on orders over ₹3,000.</p></aside></div>}</section>
  );
}
