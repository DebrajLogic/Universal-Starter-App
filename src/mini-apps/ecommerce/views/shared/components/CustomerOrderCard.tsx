"use client";

import { useState } from "react";
import { ChevronDown, Star } from "lucide-react";
import { notify } from "@/MainApp";
import { createReview, updateReview } from "../../../features/reviews/reviews.actions";
import type { Review } from "../../../shared/types";
import type { OrderRecord, OrderItem } from "../../../shared/types";
import { money } from "../../../shared/lib/formatters";
import { ProductArt } from "../../../shared/components/ProductArt";
import { OrderProgress, StatusPill } from "../../../features/orders/components/OrderStatus";

export function CustomerOrderCard({
  order,
  reviews,
  userId,
  customerName,
  compactRows = false,
  expanded = false,
  onToggle,
  onReviewSaved,
}: {
  order: OrderRecord;
  reviews: Review[];
  userId: string;
  customerName: string;
  compactRows?: boolean;
  expanded?: boolean;
  onToggle: () => void;
  onReviewSaved: (review: Review) => void;
}) {
  const [openReviewKey, setOpenReviewKey] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  function ownReviewFor(item: OrderItem) {
    return reviews.find(review => review.product_id === item.product_id && review.user_id === userId);
  }

  function toggleReview(item: OrderItem) {
    const ownReview = ownReviewFor(item);
    const key = order.id + ":" + item.product_id;
    setOpenReviewKey(current => current === key ? null : key);
    setRating(ownReview?.rating ?? 5);
    setBody(ownReview?.body ?? "");
  }

  async function submitReview(item: OrderItem) {
    if (!userId || order.status !== "delivered") return;
    const ownReview = ownReviewFor(item);
    setBusy(true);
    try {
      const reviewData = {
        product_id: item.product_id,
        user_id: userId,
        order_id: ownReview?.order_id || order.id,
        customer_name: ownReview?.customer_name || customerName,
        rating,
        body: body.trim(),
      };

      if (ownReview) {
        const saved = await updateReview(ownReview.id, {
          rating: reviewData.rating,
          body: reviewData.body,
        });
        onReviewSaved({ ...ownReview, ...reviewData, ...(saved || {}) } as Review);
      } else {
        const saved = await createReview(reviewData);
        onReviewSaved({
          ...reviewData,
          ...(saved || {}),
          id: (saved as Review | undefined)?.id || "pending-" + item.product_id,
          visible: true,
          verified_purchase: true,
        } as Review);
      }

      notify.success("Review saved.");
      setOpenReviewKey(null);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : "Could not save your review.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article
      className={
        "mb-3 overflow-hidden rounded-2xl border transition " +
        (expanded ? "border-color_6/50 bg-color_2" : "border-color_3 bg-color_2/60")
      }
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={"flex w-full flex-col gap-3 text-left transition-colors hover:bg-color_1/60 " + (compactRows ? "p-3" : "p-4 sm:p-5")}
      >
        <div className="min-w-0 w-full">
          <p className="font-semibold">Order #{order.id.slice(0, 8)}</p>
          <p className="mt-1 text-xs text-color_5">
            {order.created_at ? new Date(order.created_at).toLocaleString() : "Date unavailable"}
            {" · "}
            {order.items.reduce((sum, item) => sum + item.quantity, 0)} items
          </p>
        </div>

        <div className="flex w-full flex-wrap items-center gap-3">
          <div className="order-1 flex shrink-0 items-center gap-2">
            {order.items.slice(0, 3).map((item, index) => (
              <div
                key={item.product_id + index}
                className="h-10 w-10 overflow-hidden rounded-lg border border-color_3 bg-color_3 sm:h-12 sm:w-12"
                title={item.name}
              >
                <ProductArt
                  product={{
                    id: item.product_id,
                    name: item.name,
                    description: "",
                    category: item.category || "",
                    price: item.price,
                    stock: 0,
                    active: true,
                    image: item.image,
                  }}
                  square
                />
              </div>
            ))}
            {order.items.length > 3 && (
              <span className="flex h-10 min-w-10 items-center justify-center rounded-lg bg-color_3 px-2 text-xs font-semibold text-color_5 sm:h-12 sm:min-w-12">
                +{order.items.length - 3}
              </span>
            )}
          </div>

          <div className="order-2 ml-auto flex shrink-0 items-center gap-3 sm:ml-0 sm:order-3">
            <StatusPill status={order.status} />
            <strong className="whitespace-nowrap text-sm">{money(order.total)}</strong>
            <ChevronDown size={17} className={"text-color_5 transition-transform " + (expanded ? "rotate-180" : "")} />
          </div>

          {order.status !== "delivered" && (
            <div className="order-3 flex w-full justify-center sm:order-2 sm:min-w-0 sm:flex-1 sm:w-auto">
              <div className="w-full max-w-[360px] sm:mx-auto">
                <OrderProgress status={order.status} />
              </div>
            </div>
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-color_3 px-4 py-4 sm:px-5">
          <h3 className="text-xs font-bold uppercase tracking-wide text-color_5">Items in this order</h3>
          <div className="mt-3 divide-y divide-color_3">
            {order.items.map((item, index) => {
              const ownReview = ownReviewFor(item);
              const hasReview = Boolean(ownReview);
              const reviewKey = order.id + ":" + item.product_id;
              const isReviewOpen = openReviewKey === reviewKey;

              return (
                <div key={item.product_id + index}>
                  <div className="flex items-center gap-3 py-3">
                    <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-color_2">
                      <ProductArt
                        product={{
                          id: item.product_id,
                          name: item.name,
                          description: "",
                          category: item.category || "",
                          price: item.price,
                          stock: 0,
                          active: true,
                          image: item.image,
                        }}
                        square
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="mt-1 text-xs text-color_5">Qty {item.quantity} · {money(item.price)} each</p>
                      {ownReview && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="inline-flex items-center gap-0.5" aria-label={"Your rating: " + ownReview.rating + " out of 5"}>
                            {[1, 2, 3, 4, 5].map(number => (
                              <Star
                                key={number}
                                size={12}
                                className={number <= ownReview.rating ? "fill-amber-400 text-amber-500" : "text-color_5"}
                              />
                            ))}
                          </span>
                          <span className="text-[10px] text-color_5">Your review</span>
                        </div>
                      )}
                    </div>
                    <strong className="text-sm">{money(item.price * item.quantity)}</strong>
                  </div>

                  {order.status === "delivered" && (
                    <div className="ml-[68px] mt-2">
                      <button
                        type="button"
                        onClick={() => toggleReview(item)}
                        className="text-xs font-semibold text-color_6 underline"
                      >
                        {hasReview ? "Edit review" : "Write a review"}
                      </button>

                      {isReviewOpen && (
                        <div className="mt-3 rounded-xl border border-color_3 bg-color_1 p-4">
                          <p className="text-sm font-semibold">Review {item.name}</p>
                          <div className="mt-3 flex gap-1" role="group" aria-label="Choose rating">
                            {[1, 2, 3, 4, 5].map(number => (
                              <button
                                key={number}
                                type="button"
                                disabled={busy}
                                onClick={() => setRating(number)}
                                aria-label={number + " stars"}
                              >
                                <Star
                                  size={21}
                                  className={number <= rating ? "fill-amber-400 text-amber-500" : "text-color_5"}
                                />
                              </button>
                            ))}
                          </div>
                          <textarea
                            value={body}
                            onChange={event => setBody(event.target.value)}
                            maxLength={1000}
                            rows={3}
                            disabled={busy}
                            placeholder="Share your experience..."
                            className="mt-3 w-full rounded-lg border border-color_3 bg-color_2 p-3 text-sm"
                          />
                          <div className="mt-3 flex justify-end gap-2">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => setOpenReviewKey(null)}
                              className="rounded-full border border-color_3 px-4 py-2 text-xs"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void submitReview(item)}
                              className="rounded-full bg-color_6 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50"
                            >
                              {busy ? "Saving…" : hasReview ? "Update review" : "Submit review"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="mt-4 border-t border-color_3 pt-3 text-sm">
            <div className="flex justify-between"><span className="text-color_5">Subtotal</span><span>{money(order.subtotal)}</span></div>
            <div className="mt-2 flex justify-between"><span className="text-color_5">Shipping</span><span>{order.shipping ? money(order.shipping) : "Free"}</span></div>
            <div className="mt-2 flex justify-between font-semibold"><span>Total</span><span>{money(order.total)}</span></div>
          </div>
          <p className="mt-4 text-xs leading-5 text-color_5">Deliver to: {order.address}</p>
        </div>
      )}
    </article>
  );
}
