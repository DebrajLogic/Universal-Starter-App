"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { money } from "../../../shared/lib/formatters";
import { useEcommerceCart } from "../../../shared/components/EcommerceStateProvider";
import { CheckoutDeliveryFields } from "./CheckoutDeliveryFields";
import type { CheckoutDeliveryDetails } from "../checkout.types";
import { CheckoutSummary } from "./CheckoutSummary";
import { CheckoutPlaceOrderButton } from "./CheckoutPlaceOrderButton";
import { DemoPaymentNotice } from "./DemoPaymentNotice";
import { CheckoutNotice } from "./CheckoutNotice";
import { placeEcommerceOrder } from "../checkout.actions";

const EMPTY_DETAILS: CheckoutDeliveryDetails = { name: "", phone: "", address: "", city: "", postal: "" };
type UnavailableCartItem = { productId: string; reason: string; availableStock: number | null };

export function CheckoutClient() {
  const router = useRouter();
  const { cart, flushCart, clearAfterCheckout, setQuantity } = useEcommerceCart();
  const [details, setDetails] = useState(EMPTY_DETAILS);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [unavailableItems, setUnavailableItems] = useState<UnavailableCartItem[]>([]);
  const subtotal = cart.reduce((sum, line) => sum + line.product.price * line.quantity, 0);
  const shipping = subtotal === 0 || subtotal >= 3000 ? 0 : 99;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setUnavailableItems([]);
    setBusy(true);
    try {
      if (!cart.length) throw new Error("Your bag is empty.");
      await flushCart();
      const order = await placeEcommerceOrder(
        details,
        cart.map(line => ({ product_id: line.product.id, quantity: line.quantity, expectedPrice: line.product.price })),
      );
      if ("unavailableItems" in order) {
        setUnavailableItems(order.unavailableItems);
        return;
      }
      clearAfterCheckout();
      router.push("/ecommerce/thank-you/" + order.id);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "We could not place your order. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!cart.length) return <section className="mx-auto max-w-5xl py-20 text-center"><h1 className="font-serif text-4xl">Your bag is empty</h1><p className="mt-3 text-sm text-color_5">Add a few products before you check out.</p><Link href="/ecommerce" className="mt-6 inline-flex rounded-full bg-color_6 px-6 py-3 text-sm text-white">Continue shopping</Link></section>;

  return <section className="mx-auto max-w-5xl py-8">
    <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Almost yours</p>
    <h1 className="mt-2 font-serif text-5xl">Checkout</h1>
    <div className="mt-10 grid gap-10 md:grid-cols-[1fr_340px]">
      <form onSubmit={submit} className="space-y-5 rounded-2xl bg-color_2 p-6 sm:p-8">
        <h2 className="text-lg font-semibold">Delivery details</h2>
        {error && <CheckoutNotice tone="warning"><span role="alert">{error}</span></CheckoutNotice>}
        {unavailableItems.length > 0 && <CheckoutNotice tone="warning"><div className="space-y-3"><div><p className="font-semibold">Some items are no longer available</p><p className="mt-1 text-xs">Remove these items from your bag before placing the order.</p></div>{unavailableItems.map(item => { const line = cart.find(entry => entry.product.id === item.productId); return <div key={item.productId} className="flex flex-wrap items-center justify-between gap-3 border-t border-color_3 pt-3"><div className="min-w-0 flex-1"><p className="text-sm font-semibold">{line?.product.name || "Unavailable product"}</p><p className="mt-1 text-xs">{item.reason}</p></div><button type="button" onClick={() => { if (line) setQuantity(line.product, 0); setUnavailableItems(current => current.filter(entry => entry.productId !== item.productId)); }} className="rounded-full border border-color_3 px-3 py-2 text-xs font-semibold">Remove item</button></div>; })}<Link href="/ecommerce" className="inline-flex text-xs font-semibold underline">Cancel order and go back to shop</Link></div></CheckoutNotice> }
        <CheckoutDeliveryFields value={details} onChange={setDetails} disabled={busy} />
        <DemoPaymentNotice />
        <CheckoutPlaceOrderButton busy={busy} label={"Place demo order · " + money(subtotal + shipping)} />
      </form>
      <CheckoutSummary items={cart.map(line => ({ id: line.product.id, name: line.product.name, quantity: line.quantity, lineTotal: line.product.price * line.quantity, image: line.product.images?.[0] || line.product.image }))} subtotal={subtotal} shipping={shipping} />
    </div>
  </section>;
}
