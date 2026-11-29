'use client';
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, Star } from "lucide-react";
import { notify } from "@/MainApp";
import { createReview, updateReview } from "../../reviews/reviews.actions";
import { useEcommerceCart } from "../../../shared/components/EcommerceStateProvider";
import { ProductArt } from "../../catalog/components/ProductArt";
import type { Review } from "../../../shared/types";
import { discountPercent, formatReviewDate, money } from "../../../shared/lib/formatters";

type Props = { productId: string; reviews: Review[]; eligibleOrderId: string | null; ownReview: Review | null; userId: string | null; customerName: string };

export function ProductDetailsClient({ productId, reviews: initialReviews, eligibleOrderId, ownReview: initialOwnReview, userId, customerName }: Props) {
  const router = useRouter();
  const { cart, products, setQuantity } = useEcommerceCart();
  const product = products.find(item => item.id === productId) ?? null;
  const [reviews, setReviews] = useState(initialReviews);
  const [ownReview, setOwnReview] = useState(initialOwnReview);
  const [imageIndex, setImageIndex] = useState(0);
  const [rating, setRating] = useState(initialOwnReview?.rating ?? 5);
  const [body, setBody] = useState(initialOwnReview?.body ?? "");
  const [busy, setBusy] = useState(false);
  if (!product) return <section className="py-24 text-center"><h1 className="font-serif text-3xl">Product not found</h1><a href="/ecommerce" className="mt-5 inline-block underline">Back to the store</a></section>;
  const images = product.images?.length ? product.images : product.image ? [product.image] : [];
  const productReviews = reviews.filter(review => review.product_id === product.id && review.visible !== false);
  const average = productReviews.length ? productReviews.reduce((sum, review) => sum + review.rating, 0) / productReviews.length : 0;
  const line = cart.find(item => item.product.id === product.id);

  function changeCart(quantity: number) {
    setQuantity(product, quantity);
  }

  async function submitReview() {
    if (!userId || (!eligibleOrderId && !ownReview)) return;
    setBusy(true);
    try {
      if (ownReview) {
        const updated = await updateReview(ownReview.id, { rating, body: body.trim() });
        const next = { ...ownReview, rating, body: body.trim(), ...(updated || {}) };
        setOwnReview(next);
        setReviews(current => current.map(item => item.id === ownReview.id ? next : item));
      } else {
        const created = await createReview({ product_id: product.id, user_id: userId, order_id: eligibleOrderId!, customer_name: customerName, rating, body: body.trim() });
        const next = { ...created, product_id: product.id, user_id: userId, order_id: eligibleOrderId!, customer_name: customerName, rating, body: body.trim(), visible: true } as Review;
        setOwnReview(next); setReviews(current => [next, ...current]);
      }
      notify.success("Review saved.");
    } catch (error) { notify.error(error instanceof Error ? error.message : "Could not save your review."); }
    finally { setBusy(false); }
  }

  return <>
    <div className="grid gap-10 py-8 md:grid-cols-2">
      <div className="space-y-3"><div className="overflow-hidden rounded-3xl"><ProductArt product={product} large imageOverride={images[imageIndex]} /></div>
        {images.length > 1 && <div className="grid grid-cols-4 gap-3">{images.map((image, index) => <button key={image + index} type="button" onClick={() => setImageIndex(index)} aria-label={"Show image " + (index + 1)} aria-pressed={index === imageIndex} className={"aspect-square overflow-hidden rounded-xl border-2 " + (index === imageIndex ? "border-color_6" : "border-color_3")}><img src={image} alt={product.name + " view " + (index + 1)} className="h-full w-full object-cover"/></button>)}</div>}
      </div>
      <div className="flex flex-col justify-center"><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">{product.category}</p><h1 className="mt-3 font-serif text-4xl sm:text-5xl">{product.name}</h1>
        <div className="mt-3 flex items-center gap-2 text-sm">{productReviews.length ? <><span className="flex items-center gap-0.5" aria-label={average.toFixed(1) + " out of 5 stars"}>{[1,2,3,4,5].map(n => <Star key={n} size={15} className={n <= Math.round(average) ? "fill-amber-400 text-amber-500" : "text-color_5"}/>)}</span><span className="font-semibold">{average.toFixed(1)}</span><a href="#product-reviews" className="text-color_5 underline">{productReviews.length} {productReviews.length === 1 ? "review" : "reviews"}</a></> : <span className="text-color_5">No reviews yet</span>}</div>
        <p className="mt-5 text-2xl">{money(product.price)} {discountPercent(product) > 0 && <><del className="ml-2 text-base text-color_5">{money(product.compare_at_price || product.price)}</del><span className="ml-2 text-xs font-semibold text-amber-800">{discountPercent(product)}% OFF</span></>}</p>
        <p className="mt-6 whitespace-pre-wrap leading-7 text-color_5">{product.description}</p>
        {product.stock > 0 ? (product.stock < 5 ? <div role="status" className="mt-6 flex max-w-sm items-center gap-3 rounded-xl border border-amber-500/50 bg-amber-500/10 px-4 py-3 text-amber-800 dark:text-amber-200"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-lg font-bold">{product.stock}</span><span><strong className="block text-sm">Only {product.stock} left</strong><span className="mt-0.5 block text-xs">Low stock — order soon before it sells out.</span></span></div> : <p className="mt-6 text-sm text-color_5">{product.stock} available</p>) : <div role="status" className="mt-6 max-w-sm rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300">Currently sold out</div>}
        {line ? <div className="mt-8 flex max-w-sm items-center justify-between rounded-full border border-color_3 bg-color_2 p-1.5"><button type="button" onClick={() => void changeCart(line.quantity - 1)} aria-label="Remove one"><Minus/></button><span>{line.quantity} in bag</span><button type="button" disabled={line.quantity >= product.stock} onClick={() => void changeCart(line.quantity + 1)} aria-label="Add one" className="disabled:opacity-40"><Plus/></button></div>
        : <button type="button" disabled={product.stock < 1} onClick={() => void changeCart(1)} className="mt-8 inline-flex max-w-sm items-center justify-center gap-2 rounded-full bg-color_6 px-6 py-4 text-sm font-semibold text-white disabled:opacity-40"><ShoppingBag size={17}/> Add to bag</button>}
        <button type="button" disabled={product.stock < 1} onClick={() => { if (!line) setQuantity(product, 1); router.push("/ecommerce/checkout"); }} className="mt-3 inline-flex w-full max-w-sm items-center justify-center rounded-full border border-color_3 px-6 py-4 text-sm font-semibold transition hover:border-color_6 disabled:cursor-not-allowed disabled:opacity-40">Buy now</button>
        <div className="mt-8 grid max-w-sm grid-cols-2 gap-4 border-t border-color_3 pt-6 text-xs text-color_5"><p>Free shipping<br/><b className="mt-1 inline-block text-color_4">Orders over ₹3,000</b></p><p>Easy support<br/><b className="mt-1 inline-block text-color_4">We're here to help</b></p></div>
      </div>
    </div>
    <section id="product-reviews" className="border-t border-color_3 py-12"><h2 className="font-serif text-3xl">Customer reviews</h2>
      <div className="mt-6 grid gap-8 lg:grid-cols-[minmax(0,1fr)_340px]"><div className="space-y-4">{productReviews.length ? productReviews.map(review => <article key={review.id} className="rounded-xl border border-color_3 bg-color_2 p-4"><div className="flex justify-between gap-3"><b>{review.customer_name}</b><span className="text-xs text-color_5">{formatReviewDate(review.created_at)}</span></div><div className="mt-2 flex">{[1,2,3,4,5].map(n => <Star key={n} size={14} className={n <= review.rating ? "fill-amber-400 text-amber-500" : "text-color_5"}/>)}</div><p className="mt-2 text-sm leading-6">{review.body || "Rating only"}</p></article>) : <p className="rounded-xl bg-color_2 p-6 text-sm text-color_5">No reviews yet.</p>}</div>
        <aside className="h-fit rounded-2xl bg-color_2 p-5"><h3 className="font-semibold">{ownReview ? "Edit your review" : "Write a review"}</h3>
          {eligibleOrderId || ownReview ? <><div className="mt-4 flex">{[1,2,3,4,5].map(n => <button key={n} type="button" onClick={() => setRating(n)} aria-label={n + " stars"}><Star className={n <= rating ? "fill-amber-400 text-amber-500" : "text-color_5"}/></button>)}</div><textarea value={body} onChange={event => setBody(event.target.value)} maxLength={1000} rows={5} className="mt-4 w-full rounded-lg border border-color_3 bg-color_1 p-3 text-sm" placeholder="What did you think of this product?"/><button type="button" disabled={busy || !body.trim()} onClick={() => void submitReview()} className="mt-3 w-full rounded-full bg-color_6 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : ownReview ? "Update review" : "Submit review"}</button></>
          : <p className="mt-2 text-sm text-color_5">{userId ? "You can review this product after delivery." : "Sign in and order this product to leave a review."}</p>}
        </aside>
      </div>
    </section>
  </>;
}
