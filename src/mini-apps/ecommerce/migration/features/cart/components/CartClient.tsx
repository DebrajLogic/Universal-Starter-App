'use client';

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { notify } from "@/MainApp";
import { saveCart } from "../cart.actions";
import { ProductArt } from "../../catalog/components/ProductArt";
import type { CartLine } from "../../../shared/types";
import type { CartDetail } from "../cart.types";
import { money } from "../../../shared/lib/formatters";

export function CartClient({ initialCart, userId }: { initialCart: CartDetail[]; userId: string | null }) {
  const [details, setDetails] = useState(initialCart);
  const saveQueue = useRef(Promise.resolve());
  const subtotal = useMemo(() => details.reduce((sum, line) => sum + line.product.price * line.quantity, 0), [details]);
  const shipping = subtotal === 0 || subtotal >= 3000 ? 0 : 99;

  async function updateQuantity(productId: string, quantity: number) {
    const current = details;
    const target = current.find(line => line.product.id === productId);
    if (!target) return;
    if (quantity > target.product.stock) {
      notify.error("You have reached the available stock.");
      return;
    }
    const next = quantity <= 0
      ? current.filter(line => line.product.id !== productId)
      : current.map(line => line.product.id === productId ? { ...line, quantity } : line);
    setDetails(next);
    window.dispatchEvent(new CustomEvent("ecommerce-cart-change", {
      detail: { count: next.reduce((total, line) => total + line.quantity, 0) },
    }));
    const lines: CartLine[] = next.map(line => ({ product_id: line.product.id, quantity: line.quantity }));
    saveQueue.current = saveQueue.current.catch(() => undefined).then(() => saveCart(userId ?? "guest", lines));
    try {
      await saveQueue.current;
    } catch (error) {
      setDetails(current);
      notify.error(error instanceof Error ? error.message : "Could not update your bag.");
    }
  }

  return <section className="mx-auto max-w-4xl py-8">
    <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Your selection</p>
    <h1 className="mt-2 font-serif text-5xl">Shopping bag</h1>
    {details.length === 0 ? <div className="py-20 text-center"><ShoppingBag className="mx-auto mb-4 text-stone-300" size={42}/><p className="text-color_5">Your bag is waiting for something good.</p><Link href="/ecommerce" className="mt-6 inline-flex rounded-full bg-color_6 px-6 py-3 text-sm text-white">Explore the store</Link></div>
    : <div className="mt-10 grid gap-10 md:grid-cols-[1fr_300px]">
      <div className="space-y-5">{details.map(line => <div key={line.product.id} className="flex gap-4 border-b border-color_3 pb-5">
        <div className="w-28 shrink-0 overflow-hidden rounded-xl"><ProductArt product={line.product}/></div>
        <div className="min-w-0 flex-1"><Link href={"/ecommerce/product/" + line.product.id} className="font-medium hover:underline">{line.product.name}</Link><p className="mt-1 text-sm text-color_5">{money(line.product.price)}</p>
          <div className="mt-4 inline-flex items-center gap-3 rounded-full border border-color_3 px-3 py-1.5"><button onClick={() => void updateQuantity(line.product.id, line.quantity - 1)} aria-label="Decrease quantity"><Minus size={13}/></button><span className="text-sm tabular-nums">{line.quantity}</span><button onClick={() => void updateQuantity(line.product.id, line.quantity + 1)} aria-label="Increase quantity" disabled={line.quantity >= line.product.stock}><Plus size={13}/></button></div>
        </div>
        <div className="text-right"><p className="font-medium">{money(line.product.price * line.quantity)}</p><button onClick={() => void updateQuantity(line.product.id, 0)} className="mt-3 text-xs text-color_5 hover:text-red-600" aria-label={"Remove " + line.product.name}><Trash2 size={15}/></button></div>
      </div>)}</div>
      <aside className="h-fit rounded-2xl bg-color_2 p-6"><h2 className="font-semibold">Order summary</h2><div className="mt-5 space-y-3 text-sm"><div className="flex justify-between"><span className="text-color_5">Subtotal</span><span>{money(subtotal)}</span></div><div className="flex justify-between"><span className="text-color_5">Shipping</span><span>{shipping ? money(shipping) : "Free"}</span></div><div className="flex justify-between border-t border-color_3 pt-4 text-base font-semibold"><span>Total</span><span>{money(subtotal + shipping)}</span></div></div><Link href="/ecommerce/checkout" className="mt-6 flex items-center justify-center rounded-full bg-color_6 px-5 py-3.5 text-sm font-semibold text-white">Continue to checkout <ArrowRight size={15} className="ml-2"/></Link><p className="mt-4 text-center text-[11px] text-color_5">Shipping is free on orders over ₹3,000.</p></aside>
    </div>}
  </section>;
}
