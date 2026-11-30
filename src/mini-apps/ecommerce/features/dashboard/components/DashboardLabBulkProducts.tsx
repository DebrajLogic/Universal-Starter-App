"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { importProducts } from "@/mini-apps/ecommerce/features/products/products.actions";
import { notify } from "@/shared/plugins/toast/ToastPlugin";

const AI_PROMPT = `Create ecommerce product data as valid JSON only. Return an object with a "products" array. For every product include: name, description, category, price (number in INR), discount_percent (whole number from 0 to 90), stock (whole number), images (array of image URL strings), active (boolean), and featured (boolean). Use only the category names I provide. Do not add markdown fences or explanations.\n\nCategories: [PASTE MY STORE CATEGORIES HERE]\nNumber of products: [ENTER NUMBER]\nProduct theme/details: [DESCRIBE THE PRODUCTS]`;

const EXAMPLE = `{
  "products": [
    {
      "name": "Everyday Sneaker",
      "description": "A clean everyday sneaker.",
      "category": "Footwear",
      "price": 1999,
      "discount_percent": 0,
      "stock": 10,
      "images": ["https://example.com/product.jpg"],
      "active": true,
      "featured": false
    }
  ]
}`;

export function DashboardLabBulkProducts() {
  const router = useRouter();
  const [json, setJson] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleImport() {
    setError("");
    setMessage("");
    let parsed: unknown;
    try {
      parsed = JSON.parse(json.trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, ""));
    } catch {
      setError("That JSON is not valid. Check commas, quotes, and brackets.");
      notify.error("The product JSON is not valid.");
      return;
    }
    const entries = Array.isArray(parsed)
      ? parsed
      : parsed && typeof parsed === "object" && Array.isArray((parsed as { products?: unknown }).products)
        ? (parsed as { products: unknown[] }).products
        : null;
    if (!entries?.length) {
      setError('Paste a JSON array or an object with a "products" array.');
      return;
    }
    setBusy(true);
    try {
      const result = await importProducts(entries);
      if (result.errors.length) {
        const errorMessage = result.errors.map(item => "Product " + (item.index + 1) + ": " + item.message).join("\n");
        setError(errorMessage);
        notify.warning(result.errors.length + " product(s) need attention.");
      }
      if (result.created.length) {
        notify.success(result.created.length + " product(s) added.");
        setMessage(result.created.length + " product(s) added.");
        setJson("");
        router.refresh();
      }
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Import could not be completed.";
      setError(message);
      notify.error(message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section data-component-id="SA-PRODUCTS-BULK-IMPORT" className="mx-auto max-w-4xl space-y-5">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">Product workspace</p>
        <h2 className="mt-1 text-xl font-bold">Add products in bulk</h2>
        <p className="mt-1 text-sm text-color_5">Paste your product JSON once. The importer checks each product and reports any errors.</p>
      </div>
      <div data-component-id="SA-PRODUCT-BULK-FORM" className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-sm font-bold">Product JSON</h3>
          <div className="flex flex-wrap gap-2"><button type="button" onClick={() => { void navigator.clipboard.writeText(AI_PROMPT).then(() => notify.success("AI prompt copied."), () => notify.error("Could not copy the prompt.")); }} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Add with AI · Copy prompt</button>
          <button type="button" onClick={() => setJson(EXAMPLE)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Load example</button></div>
        </div>
        <textarea value={json} onChange={event => setJson(event.target.value)} rows={18} spellCheck={false} placeholder={EXAMPLE} className="mt-4 w-full rounded-xl border border-color_3 bg-color_1 p-4 font-mono text-xs leading-6" />
        {error && <pre role="alert" className="mt-3 whitespace-pre-wrap rounded-lg bg-red-500/10 p-3 text-xs text-red-600">{error}</pre>}
        {message && <p role="status" className="mt-3 rounded-lg bg-emerald-500/10 p-3 text-xs font-semibold text-emerald-700">{message}</p>}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-color_5">Use existing category names. Each product can include multiple image URLs.</p>
          <button type="button" onClick={() => void handleImport()} disabled={busy || !json.trim()} className="rounded-lg bg-color_6 px-5 py-2.5 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Importing…" : "Import products"}</button>
        </div>
      </div>
    </section>
  );
}
