"use client";

// SA-CONTROL-CENTER-UI-COMPONENT-SHOWCASE
// Show reusable UI patterns without importing private mini-app components.

import { useState } from "react";
import {
  ArrowRight,
  Box,
  CheckCircle2,
  Layers3,
  Palette,
  Star,
  Truck,
} from "lucide-react";
import {
  ActionButton,
  Breadcrumbs,
  Skeleton,
  useThemeMode,
} from "@/MainApp";
import { EcommercePageMap, EcommerceComponentBlueprints } from "./EcommercePageMap";

const sampleProduct = {
  name: "Everyday Runner",
  category: "Footwear",
  price: 3499,
  compareAtPrice: 4299,
  stock: 12,
};

const sampleReview = {
  customer: "Aarav Mehta",
  rating: 5,
  body: "Comfortable from the first walk. The fit feels right and the finish looks great.",
};

const sampleArticle = {
  title: "A Simple Guide to Better Product Photos",
  description:
    "Five clear steps for making product images feel sharp, honest, and easy to scan.",
  tags: ["Design", "Photography", "Guide"],
};

const tokenLabels = [
  ["color_1", "Page background"],
  ["color_2", "Cards and panels"],
  ["color_3", "Borders"],
  ["color_4", "Main text"],
  ["color_5", "Muted text"],
  ["color_6", "Primary accent"],
  ["color_7", "Secondary accent"],
  ["color_8", "Danger"],
] as const;

const orderStatuses = [
  "Placed",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
] as const;

export function UIComponentShowcase({ appId }: { appId: string }) {
  const [loading, setLoading] = useState(false);
  const [actionCount, setActionCount] = useState(0);
  const [previewTab, setPreviewTab] = useState<"components" | "pages">("components");
  const { mode, theme } = useThemeMode();

  async function runSampleAction() {
    await new Promise((resolve) => setTimeout(resolve, 900));
    setActionCount((count) => count + 1);
  }

  return (
    <div className="mt-8 space-y-8">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-color_3 p-2">
        <button
          type="button"
          onClick={() => setPreviewTab("components")}
          aria-pressed={previewTab === "components"}
          className={
            "rounded-lg px-4 py-2 text-xs font-semibold transition " +
            (previewTab === "components"
              ? "border border-color_5 text-color_4"
              : "text-color_5")
          }
        >
          Component blueprints
        </button>
        {appId === "ecommerce" && (
          <button
            type="button"
            onClick={() => setPreviewTab("pages")}
            aria-pressed={previewTab === "pages"}
            className={
              "rounded-lg px-4 py-2 text-xs font-semibold transition " +
              (previewTab === "pages"
                ? "border border-color_5 text-color_4"
                : "text-color_5")
            }
          >
            Page blueprints · 12 views
          </button>
        )}
      </div>

      {previewTab === "pages" && appId === "ecommerce" ? (
        <EcommercePageMap />
      ) : appId === "ecommerce" ? (
        <EcommerceComponentBlueprints />
      ) : (
        <>
          <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Layers3 size={18} />
                  <h2 className="text-lg font-semibold">MainApp primitives</h2>
                </div>
                <p className="mt-1 text-xs leading-5 text-color_5">
                  Real shared components. Try the controls; every action stays inside this preview.
                </p>
              </div>
              <span className="rounded-full border border-color_3 px-3 py-1 text-[10px] font-semibold text-color_5">
                Live preview
              </span>
            </div>

            <div className="mt-5 grid gap-5 lg:grid-cols-2">
              <div className="rounded-xl border border-color_3 bg-color_1 p-4">
                <h3 className="text-sm font-semibold">ActionButton</h3>
                <p className="mt-1 font-mono text-[10px] text-color_5">
                  src/MainApp/ui/ActionButton.tsx
                </p>
                <p className="mt-1 text-xs text-color_5">
                  Idle, automatic async spinner, controlled loading, and disabled states.
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <ActionButton
                    className="rounded-lg bg-color_6 px-4 py-2 text-xs font-semibold text-white"
                    onClick={runSampleAction}
                  >
                    Run sample action
                  </ActionButton>
                  <ActionButton
                    className="rounded-lg border border-color_3 px-4 py-2 text-xs font-semibold"
                    isLoading={loading}
                    onClick={() => undefined}
                  >
                    {loading ? "Loading preview" : "Controlled loading"}
                  </ActionButton>
                  <button
                    type="button"
                    onClick={() => setLoading((value) => !value)}
                    className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_2"
                  >
                    {loading ? "Stop loading" : "Show loading"}
                  </button>
                  <ActionButton
                    disabled
                    className="rounded-lg bg-color_3 px-4 py-2 text-xs font-semibold text-color_5"
                  >
                    Disabled
                  </ActionButton>
                </div>
                <p className="mt-3 text-[11px] text-color_5">
                  Sample actions completed:{" "}
                  <strong className="text-color_4">{actionCount}</strong>
                </p>
              </div>

              <div className="rounded-xl border border-color_3 bg-color_1 p-4">
                <h3 className="text-sm font-semibold">Skeleton</h3>
                <p className="mt-1 font-mono text-[10px] text-color_5">
                  src/MainApp/ui/Skeleton.tsx
                </p>
                <p className="mt-1 text-xs text-color_5">
                  The shared shimmer primitive, shown at common content sizes.
                </p>
                <div className="mt-4 flex gap-3">
                  <Skeleton width="3rem" height="3rem" rounded="rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton width="42%" height="0.75rem" />
                    <Skeleton height="0.65rem" />
                    <Skeleton width="72%" height="0.65rem" />
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-color_3 bg-color_1 p-4">
              <h3 className="text-sm font-semibold">Breadcrumbs</h3>
              <p className="mt-1 font-mono text-[10px] text-color_5">
                src/MainApp/ui/Breadcrumbs.tsx
              </p>
              <div className="mt-3 rounded-lg border border-color_3 bg-color_2 p-3">
                <Breadcrumbs
                  items={[
                    { label: "Main App", href: "/" },
                    { label: "Control Center", href: "/control-center" },
                    { label: "UI Preview" },
                  ]}
                />
              </div>
            </div>

            <div className="mt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">Theme tokens</h3>
                  <p className="mt-1 text-xs text-color_5">
                    Live CSS variables from the active theme: {theme.name} · {mode}
                  </p>
                </div>
                <span className="text-[10px] text-color_5">
                  Switch theme or mode in the app to see these update.
                </span>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {tokenLabels.map(([token, label]) => (
                  <div
                    key={token}
                    className="overflow-hidden rounded-xl border border-color_3 bg-color_1"
                  >
                    <div
                      className="h-10 border-b border-color_3"
                      style={{
                        backgroundColor: `var(--color-color_${token.slice(-1)})`,
                      }}
                    />
                    <div className="p-2">
                      <p className="font-mono text-[10px] font-semibold">{token}</p>
                      <p className="mt-0.5 text-[10px] text-color_5">{label}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Box size={18} />
              <h2 className="text-lg font-semibold">Ecommerce UI patterns</h2>
            </div>
            <p className="mt-1 text-xs text-color_5">
              Static examples show common product, order, and review patterns without coupling MainApp to mini-app code.
            </p>

            <div className="mt-5 grid gap-4 lg:grid-cols-2">
              <article className="overflow-hidden rounded-2xl border border-color_3 bg-color_1">
                <p className="px-4 pt-4 font-mono text-[10px] text-color_5">
                  Product card preview
                </p>
                <div className="flex aspect-[16/9] items-center justify-center bg-gradient-to-br from-color_3 to-color_2">
                  <div className="rounded-full border border-color_4/20 bg-color_1/80 p-8 shadow-lg">
                    <Box size={42} className="text-color_5" />
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-color_5">
                    {sampleProduct.category}
                  </p>
                  <h3 className="mt-1 font-semibold">{sampleProduct.name}</h3>
                  <p className="mt-2 text-sm font-semibold">
                    ₹{sampleProduct.price.toLocaleString("en-IN")}{" "}
                    <span className="ml-1 text-xs font-normal text-color_5 line-through">
                      ₹{sampleProduct.compareAtPrice.toLocaleString("en-IN")}
                    </span>
                  </p>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="rounded-full border border-color_3 px-2.5 py-1 text-[10px] font-semibold">
                      {sampleProduct.stock} in stock
                    </span>
                    <span className="text-[10px] text-color_5">Mock catalog item</span>
                  </div>
                </div>
              </article>

              <div className="space-y-3">
                <div className="rounded-2xl border border-color_3 bg-color_1 p-4">
                  <p className="text-xs text-color_5">Delivered revenue</p>
                  <p className="mt-1 text-2xl font-semibold">₹48,920</p>
                  <div className="mt-3 flex items-center gap-2 text-xs text-color_5">
                    <Truck size={17} /> Orders delivered
                  </div>
                </div>
                <div className="rounded-2xl border border-color_3 bg-color_1 p-4">
                  <h3 className="text-sm font-semibold">Order statuses</h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {orderStatuses.map((status) => (
                      <span
                        key={status}
                        className="rounded-full border border-color_3 px-2.5 py-1 text-[10px] font-semibold"
                      >
                        {status}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-2xl border border-color_3 bg-color_1 p-4">
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({ length: sampleReview.rating }, (_, index) => (
                  <Star key={index} size={14} fill="currentColor" />
                ))}
              </div>
              <p className="mt-2 text-sm leading-6">{sampleReview.body}</p>
              <p className="mt-2 text-xs text-color_5">
                {sampleReview.customer} · Verified purchase
              </p>
            </div>
          </section>

          <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Palette size={18} />
              <h2 className="text-lg font-semibold">Content Library card pattern</h2>
            </div>
            <p className="mt-1 text-xs text-color_5">
              A static article preview, built with shared styles instead of a private mini-app component.
            </p>
            <article className="mt-4 max-w-xl rounded-2xl border border-color_3 bg-color_1 p-4">
              <div className="flex items-center gap-2 text-xs text-color_5">
                <CheckCircle2 size={14} /> Published guide
              </div>
              <h3 className="mt-3 font-semibold">{sampleArticle.title}</h3>
              <p className="mt-1 text-sm leading-6 text-color_5">
                {sampleArticle.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {sampleArticle.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-color_3 px-2.5 py-1 text-[10px] font-semibold text-color_5"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <a
                href="#showcase"
                className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-color_4"
              >
                Preview article <ArrowRight size={14} />
              </a>
            </article>
          </section>
        </>
      )}
    </div>
  );
}
