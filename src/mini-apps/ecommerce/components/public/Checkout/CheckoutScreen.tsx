'use client';

// ============================================================================
// CHECKOUT SCREEN
// Collects delivery details and shows the order summary.
// Order creation and validation are supplied by the app controller.
// ============================================================================

import type { FormEvent } from 'react';
import Link from 'next/link';
import { LoaderCircle } from 'lucide-react';
import type { CartLine, Product } from '../../../data/types';
import { money, salePrice } from '../../../lib/formatters';

type CartDetail = CartLine & { product: Product };

type CheckoutScreenProps = {
  cartDetails: CartDetail[];
  subtotal: number;
  shipping: number;
  isLoading?: boolean;
  busy: boolean;
  formError: string;
  checkoutName: string;
  setCheckoutName: (value: string) => void;
  checkoutPhone: string;
  setCheckoutPhone: (value: string) => void;
  checkoutAddress: string;
  setCheckoutAddress: (value: string) => void;
  checkoutCity: string;
  setCheckoutCity: (value: string) => void;
  checkoutPostal: string;
  setCheckoutPostal: (value: string) => void;
  onPlaceOrder: (event: FormEvent<HTMLFormElement>) => void;
};

export default function CheckoutScreen({
  cartDetails,
  subtotal,
  shipping,
  isLoading = false,
  busy,
  formError,
  checkoutName,
  setCheckoutName,
  checkoutPhone,
  setCheckoutPhone,
  checkoutAddress,
  setCheckoutAddress,
  checkoutCity,
  setCheckoutCity,
  checkoutPostal,
  setCheckoutPostal,
  onPlaceOrder,
}: CheckoutScreenProps) {
  return (
    <section className="mx-auto max-w-5xl py-8"><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Almost yours</p><h1 className="mt-2 font-serif text-5xl">Checkout</h1>{isLoading ? <div aria-busy="true" className="mt-10 grid gap-10 md:grid-cols-[1fr_340px]"><div className="h-[32rem] animate-pulse rounded-2xl bg-color_2"/><div className="h-72 animate-pulse rounded-2xl bg-color_2"/></div> : cartDetails.length === 0 ? <div className="py-16 text-center text-color_5">Your bag is empty. <Link className="underline" href="/ecommerce">Shop now</Link></div> : <div className="mt-10 grid gap-10 md:grid-cols-[1fr_340px]"><form onSubmit={onPlaceOrder} className="space-y-5 rounded-2xl bg-color_2 p-6 sm:p-8"><h2 className="text-lg font-semibold">Delivery details</h2>{formError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{formError}</p>}<label className="block text-sm">Full name<input required value={checkoutName} onChange={e => setCheckoutName(e.target.value)} className="mt-2 w-full rounded-lg border border-color_3 px-3 py-3 outline-none focus:border-color_6"/></label><label className="block text-sm">Phone number<input required value={checkoutPhone} onChange={e => setCheckoutPhone(e.target.value)} className="mt-2 w-full rounded-lg border border-color_3 px-3 py-3 outline-none focus:border-color_6" placeholder="Your contact number"/></label><label className="block text-sm">Street address<textarea required value={checkoutAddress} onChange={e => setCheckoutAddress(e.target.value)} rows={3} className="mt-2 w-full rounded-lg border border-color_3 px-3 py-3 outline-none focus:border-color_6"/></label><div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm">City<input required value={checkoutCity} onChange={e => setCheckoutCity(e.target.value)} className="mt-2 w-full rounded-lg border border-color_3 px-3 py-3 outline-none"/></label><label className="block text-sm">PIN code<input required value={checkoutPostal} onChange={e => setCheckoutPostal(e.target.value)} className="mt-2 w-full rounded-lg border border-color_3 px-3 py-3 outline-none"/></label></div><div className="rounded-lg bg-amber-50 p-3 text-xs leading-5 text-amber-800">Demo checkout only. No payment is collected. Your order is saved to this browser.</div><button disabled={busy} className="flex w-full items-center justify-center gap-2 rounded-full bg-color_6 px-5 py-4 text-sm font-semibold text-white disabled:opacity-50">{busy && <LoaderCircle className="animate-spin" size={16}/>}Place demo order · {money(subtotal + shipping)}</button></form><aside className="h-fit rounded-2xl bg-color_2 p-6"><h2 className="font-semibold">Your order</h2>{cartDetails.map(line => <div key={line.product.id} className="flex justify-between gap-3 border-b border-color_3 py-4 text-sm"><span>{line.product.name} × {line.quantity}</span><b>{money(salePrice(line.product) * line.quantity)}</b></div>)}<div className="mt-4 flex justify-between text-sm"><span>Shipping</span><span>{shipping ? money(shipping) : 'Free'}</span></div><div className="mt-4 flex justify-between border-t border-color_3 pt-4 font-semibold"><span>Total</span><span>{money(subtotal + shipping)}</span></div></aside></div>}</section>
  );
}
