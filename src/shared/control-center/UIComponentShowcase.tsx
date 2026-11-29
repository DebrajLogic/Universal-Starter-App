'use client';

import { useState } from "react";
import { ArrowRight, Box, CheckCircle2, Layers3, Palette, Star, Truck } from "lucide-react";
import { ActionButton } from "@/MainApp/ui/ActionButton";
import { Skeleton } from "@/MainApp/ui/Skeleton";
import { Breadcrumbs } from "@/MainApp/ui/Breadcrumbs";
import { useThemeMode } from "@/shared/themes/ThemeProvider";
import { ProductArt } from "@/mini-apps/ecommerce/migration/features/catalog/components/ProductArt";
import { ProductPrice } from "@/mini-apps/ecommerce/migration/features/catalog/components/ProductPrice";
import { ProductStockBadge } from "@/mini-apps/ecommerce/migration/features/products/components/ProductStockBadge";
import { MetricCard } from "@/mini-apps/ecommerce/migration/shared/components/MetricCard";
import { StatusPill } from "@/mini-apps/ecommerce/migration/features/orders/components/OrderStatus";
import { ReviewCard } from "@/mini-apps/ecommerce/migration/features/reviews/components/ReviewCard";
import { ContentCard } from "@/mini-apps/content-library/features/content/components/ContentCard";
import type { Product, Review } from "@/mini-apps/ecommerce/migration/shared/types";
import type { LibraryResource } from "@/mini-apps/content-library/features/content/content.types";

const sampleProduct: Product = {
  id: "showcase-product",
  name: "Everyday Runner",
  description: "A light, comfortable shoe for the daily miles.",
  category: "Footwear",
  price: 3499,
  compare_at_price: 4299,
  discount_percent: 19,
  stock: 12,
  active: true,
  featured: true,
};

const sampleReview: Review = {
  id: "showcase-review",
  product_id: sampleProduct.id,
  user_id: "mock-user",
  order_id: "mock-order",
  customer_name: "Aarav Mehta",
  rating: 5,
  body: "Comfortable from the first walk. The fit feels right and the finish looks great.",
  visible: true,
  verified_purchase: true,
  created_at: "2026-11-18T10:00:00.000Z",
};

const sampleArticle: LibraryResource = {
  id: "showcase-article",
  title: "A Simple Guide to Better Product Photos",
  description: "Five clear steps for making product images feel sharp, honest, and easy to scan.",
  type: "article",
  url: "https://example.com/product-photography-guide",
  tags: ["Design", "Photography", "Guide"],
  isPublished: true,
  createdBy: "showcase",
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
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-color_3 bg-color_2 p-2">
        <button type="button" onClick={() => setPreviewTab("components")} aria-pressed={previewTab === "components"}
          className={"rounded-lg px-4 py-2 text-xs font-semibold transition " + (previewTab === "components" ? "bg-color_6 text-white" : "text-color_5 hover:bg-color_3")}>
          Component previews
        </button>
        {appId === "ecommerce" && <button type="button" onClick={() => setPreviewTab("pages")} aria-pressed={previewTab === "pages"}
          className={"rounded-lg px-4 py-2 text-xs font-semibold transition " + (previewTab === "pages" ? "bg-color_6 text-white" : "text-color_5 hover:bg-color_3")}>
          Full page previews · 12 views
        </button>}
      </div>
      {previewTab === "pages" && appId === "ecommerce" ? (
        <section className="overflow-hidden rounded-2xl border border-color_3 bg-color_2">
          <div className="border-b border-color_3 p-5">
            <h2 className="text-lg font-semibold">Ecommerce page compositions</h2>
            <p className="mt-1 text-xs leading-5 text-color_5">All 12 views, with each page name, component names, and source paths. These are static source-based previews; the live component tab above renders the actual React components.</p>
          </div>
          <iframe title="Ecommerce full page and component gallery" src="/previews/ecommerce-ui-gallery.html" loading="lazy"
            className="block w-full bg-white" style={{ height: "min(82vh, 1100px)", minHeight: "720px", border: 0 }} />
          <div className="border-t border-color_3 px-5 py-3 text-xs text-color_5">
            <a className="font-semibold text-color_6 underline" href="/previews/ecommerce-ui-gallery.html" target="_blank" rel="noreferrer">Open the gallery in a new tab</a>
          </div>
        </section>
      ) : (
      <>
      <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2"><Layers3 size={18}/><h2 className="text-lg font-semibold">MainApp primitives</h2></div>
            <p className="mt-1 text-xs leading-5 text-color_5">Real shared components. Try the controls; every action stays inside this preview.</p>
          </div>
          <span className="rounded-full border border-color_3 px-3 py-1 text-[10px] font-semibold text-color_5">Live preview</span>
        </div>

        <div className="mt-5 grid gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-color_3 bg-color_1 p-4">
            <h3 className="text-sm font-semibold">ActionButton</h3><p className="mt-1 font-mono text-[10px] text-color_5">src/MainApp/ui/ActionButton.tsx</p>
            <p className="mt-1 text-xs text-color_5">Idle, automatic async spinner, controlled loading, and disabled states.</p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <ActionButton className="rounded-lg bg-color_6 px-4 py-2 text-xs font-semibold text-white" onClick={runSampleAction}>Run sample action</ActionButton>
              <ActionButton className="rounded-lg border border-color_3 px-4 py-2 text-xs font-semibold" isLoading={loading} onClick={() => {}}> {loading ? "Loading preview" : "Controlled loading"} </ActionButton>
              <button type="button" onClick={() => setLoading((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_2">{loading ? "Stop loading" : "Show loading"}</button>
              <ActionButton disabled className="rounded-lg bg-color_3 px-4 py-2 text-xs font-semibold text-color_5">Disabled</ActionButton>
            </div>
            <p className="mt-3 text-[11px] text-color_5">Sample actions completed: <strong className="text-color_4">{actionCount}</strong></p>
          </div>

          <div className="rounded-xl border border-color_3 bg-color_1 p-4">
            <h3 className="text-sm font-semibold">Skeleton</h3><p className="mt-1 font-mono text-[10px] text-color_5">src/MainApp/ui/Skeleton.tsx</p>
            <p className="mt-1 text-xs text-color_5">The shared shimmer primitive, shown at common content sizes.</p>
            <div className="mt-4 flex gap-3">
              <Skeleton width="3rem" height="3rem" rounded="rounded-xl"/>
              <div className="flex-1 space-y-2"><Skeleton width="42%" height="0.75rem"/><Skeleton height="0.65rem"/><Skeleton width="72%" height="0.65rem"/></div>
            </div>
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-color_3 bg-color_1 p-4">
          <h3 className="text-sm font-semibold">Breadcrumbs</h3><p className="mt-1 font-mono text-[10px] text-color_5">src/MainApp/ui/Breadcrumbs.tsx</p>
          <div className="mt-3 rounded-lg border border-color_3 bg-color_2 p-3">
            <Breadcrumbs items={[{ label: "Main App", href: "/" }, { label: "Control Center", href: "/control-center" }, { label: "UI Preview" }]} />
          </div>
        </div>

        <div className="mt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div><h3 className="text-sm font-semibold">Theme tokens</h3><p className="mt-1 text-xs text-color_5">Live CSS variables from the active theme: {theme.name} · {mode}</p></div>
            <span className="text-[10px] text-color_5">Switch theme or mode in the app to see these update.</span>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {tokenLabels.map(([token, label]) => (
              <div key={token} className="overflow-hidden rounded-xl border border-color_3 bg-color_1">
                <div className="h-10 border-b border-color_3" style={{ backgroundColor: `var(--color-color_${token.slice(-1)})` }}/>
                <div className="p-2"><p className="font-mono text-[10px] font-semibold">{token}</p><p className="mt-0.5 text-[10px] text-color_5">{label}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
        <div className="flex items-center gap-2"><Box size={18}/><h2 className="text-lg font-semibold">Ecommerce cards and widgets</h2></div>
        <p className="mt-1 text-xs text-color_5">These previews use the same components as the storefront and admin screens.</p>
        <div className="mt-5 grid gap-4 lg:grid-cols-2">
          <article className="overflow-hidden rounded-2xl border border-color_3 bg-color_1">
            <p className="px-4 pt-4 font-mono text-[10px] text-color_5">ProductArt · src/mini-apps/ecommerce/migration/features/catalog/components/ProductArt.tsx</p><ProductArt product={sampleProduct} large/>
            <div className="p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-color_5">{sampleProduct.category}</p>
              <h3 className="mt-1 font-semibold">{sampleProduct.name}</h3><p className="mt-1 font-mono text-[10px] text-color_5">ProductPrice · src/mini-apps/ecommerce/migration/features/catalog/components/ProductPrice.tsx</p>
              <div className="mt-2"><ProductPrice product={sampleProduct}/></div>
              <div className="mt-3 flex items-center justify-between gap-2"><span><ProductStockBadge stock={sampleProduct.stock}/><span className="mt-1 block font-mono text-[9px] text-color_5">ProductStockBadge · features/products/components/ProductStockBadge.tsx</span></span><span className="text-[10px] text-color_5">Mock catalog item</span></div>
            </div>
          </article>
          <div className="space-y-3">
            <div><p className="mb-1 font-mono text-[10px] text-color_5">MetricCard · src/mini-apps/ecommerce/migration/shared/components/MetricCard.tsx</p><MetricCard label="Delivered revenue" value="₹48,920" icon={<Truck size={19}/>}/></div>
            <div className="rounded-2xl border border-color_3 bg-color_1 p-4">
              <h3 className="text-sm font-semibold">StatusPill (OrderStatus)</h3><p className="mt-1 font-mono text-[10px] text-color_5">src/mini-apps/ecommerce/migration/features/orders/components/OrderStatus.tsx</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <StatusPill status="placed"/><StatusPill status="processing"/><StatusPill status="shipped"/><StatusPill status="delivered"/><StatusPill status="cancelled"/>
              </div>
            </div>
          </div>
        </div>
        <div className="mt-4 overflow-hidden rounded-2xl border border-color_3 bg-color_1">
          <div className="border-b border-color_3 px-4 py-3"><h3 className="text-sm font-semibold">ReviewCard + StarRating</h3><p className="mt-1 font-mono text-[10px] text-color_5">src/mini-apps/ecommerce/migration/features/reviews/components/ReviewCard.tsx · StarRating.tsx</p></div>
          <ReviewCard review={sampleReview} product={sampleProduct}/>
        </div>
      </section>

      <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
        <div className="flex items-center gap-2"><Palette size={18}/><h2 className="text-lg font-semibold">Content Library</h2></div>
        <p className="mt-1 text-xs text-color_5">The current article card component, rendered with local sample content.</p>
        <p className="mt-2 font-mono text-[10px] text-color_5">ContentCard · src/mini-apps/content-library/features/content/components/ContentCard.tsx</p><div className="mt-4 max-w-xl"><ContentCard item={sampleArticle}/></div>
        <p className="mt-3 flex items-center gap-2 text-[11px] text-color_5"><CheckCircle2 size={14}/> BookmarkButton is not present in the current Content Library component tree, so no fake bookmark control is shown.</p>
      </section>
      </>
      )}
    </div>
  );
}
