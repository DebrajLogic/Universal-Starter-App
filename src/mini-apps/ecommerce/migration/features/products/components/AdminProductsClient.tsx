"use client";
import { useState, type FormEvent } from "react";
import type { Product, SavedProductPrompt } from "../../../shared/types";
import { discountPercent } from "../../../shared/lib/formatters";
import { createProduct, updateProduct, deleteProduct, createProductCategory, createEcommercePrompt, updateEcommercePrompt, deleteEcommercePrompt } from "../products.actions";
import { ProductAdminRow } from "./ProductAdminRow";
import { ProductEditorFields, type ProductEditorValue } from "./ProductEditorFields";
import { CheckoutNotice } from "../../checkout/components/CheckoutNotice";
import { EmptyState } from "../../../shared/components/EmptyState";

const EMPTY_FORM: ProductEditorValue = { name: "", description: "", category: "", price: "1999", discount: "0", stock: "10", image: "" };
const DEFAULT_PROMPT = "Create one realistic product for each category in the list below. Use Indian rupee prices, clear product names, useful 60–100 word descriptions, stock values from 5 to 20, and 3–5 real image URLs per product. Return only valid JSON in this shape: { \"products\": [{ \"name\": \"\", \"description\": \"\", \"category\": \"\", \"price\": 1999, \"discount_percent\": 0, \"stock\": 10, \"images\": [], \"active\": true, \"featured\": false }] }.";
type ImportProduct = { name: string; description: string; category: string; price: number; discount_percent?: number; stock: number; image?: string; images?: string[]; active?: boolean; featured?: boolean };

export function AdminProductsClient({ initialProducts, initialCategories, initialPrompts = [] }: { initialProducts: Product[]; initialCategories: string[]; initialPrompts?: SavedProductPrompt[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories.length ? initialCategories : ["Footwear", "Bags", "Tech", "Accessories", "Clothing", "Home"]);
  const [form, setForm] = useState<ProductEditorValue>({ ...EMPTY_FORM, category: initialCategories[0] || "Footwear" });
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [productJson, setProductJson] = useState("");
  const [jsonError, setJsonError] = useState("");
  const [prompts, setPrompts] = useState(initialPrompts);
  const [promptName, setPromptName] = useState("My product prompt");
  const [promptBody, setPromptBody] = useState(DEFAULT_PROMPT);
  const [selectedPromptId, setSelectedPromptId] = useState<string | null>(null);
  const [promptBusy, setPromptBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  function startCreate() { setEditing(null); setForm({ ...EMPTY_FORM, category: categories[0] || "Footwear" }); setError(""); setShowForm(true); }
  function startEdit(product: Product) {
    setEditing(product);
    setForm({ name: product.name, description: product.description, category: product.category, price: String(product.compare_at_price ?? product.price), discount: String(discountPercent(product)), stock: String(product.stock), image: (product.images?.length ? product.images : product.image ? [product.image] : []).join("\n") });
    setError(""); setShowForm(true);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError("");
    const basePrice = Number(form.price), discount = Number(form.discount), stock = Number(form.stock);
    try {
      if (!form.name.trim() || !form.description.trim() || !form.category || !Number.isFinite(basePrice) || basePrice <= 0 || !Number.isInteger(discount) || discount < 0 || discount > 95 || !Number.isInteger(stock) || stock < 0) throw new Error("Enter valid product details. Discount must be a whole number from 0 to 95.");
      const images = form.image.split(/\r?\n/).map(url => url.trim()).filter(Boolean);
      const payload = { name: form.name.trim(), description: form.description.trim(), category: form.category, price: Math.round(basePrice * (1 - discount / 100)), compare_at_price: discount > 0 ? basePrice : null, discount_percent: discount, stock, image: images[0] || "", images };
      if (editing) { await updateProduct(editing.id, payload); setProducts(current => current.map(item => item.id === editing.id ? { ...item, ...payload } : item)); }
      else { const created = await createProduct({ ...payload, active: true }); setProducts(current => [{ ...payload, id: created.id, active: true }, ...current]); }
      setShowForm(false); setEditing(null); setForm(EMPTY_FORM);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save this product."); }
    finally { setBusy(false); }
  }
  async function importProducts() {
    setJsonError("");
    let parsed: unknown;
    try { parsed = JSON.parse(productJson.trim().replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, "")); }
    catch { setJsonError("That JSON is not valid. Check commas, quotes, and brackets."); return; }
    const entries = Array.isArray(parsed) ? parsed : parsed && typeof parsed === "object" && Array.isArray((parsed as { products?: unknown }).products) ? (parsed as { products: unknown[] }).products : null;
    if (!entries?.length) { setJsonError('Paste a JSON array or an object with a "products" array.'); return; }
    const validated: ImportProduct[] = [];
    for (let i = 0; i < entries.length; i++) {
      const item = entries[i];
      if (!item || typeof item !== "object" || Array.isArray(item)) { setJsonError("Product " + (i + 1) + " must be an object."); return; }
      const row = item as Record<string, unknown>;
      const discount = row.discount_percent === undefined ? 0 : row.discount_percent;
      const images = row.images === undefined ? [] : row.images;
      const name = typeof row.name === "string" ? row.name.trim() : "";
      const description = typeof row.description === "string" ? row.description.trim() : "";
      const categoryValue = typeof row.category === "string" ? row.category.trim() : "";
      if (!name || !description) { setJsonError("Product " + (i + 1) + " needs a name and description."); return; }
      if (!categoryValue || !categories.some(category => category.toLowerCase() === categoryValue.toLowerCase())) { setJsonError("Product " + (i + 1) + " has a category that is not in your store."); return; }
      if (typeof row.price !== "number" || !Number.isFinite(row.price) || row.price <= 0) { setJsonError("Product " + (i + 1) + " needs a price greater than zero."); return; }
      if (typeof row.stock !== "number" || !Number.isInteger(row.stock) || row.stock < 0) { setJsonError("Product " + (i + 1) + " needs a whole-number stock value."); return; }
      if (typeof discount !== "number" || !Number.isInteger(discount) || discount < 0 || discount > 95) { setJsonError("Product " + (i + 1) + " has an invalid discount."); return; }
      if (!Array.isArray(images) || images.some(url => typeof url !== "string")) { setJsonError("Product " + (i + 1) + " has an invalid images list."); return; }
      if (row.image !== undefined && typeof row.image !== "string") { setJsonError("Product " + (i + 1) + " has an invalid image URL."); return; }
      if (row.active !== undefined && typeof row.active !== "boolean") { setJsonError("Product " + (i + 1) + " has an invalid active value."); return; }
      if (row.featured !== undefined && typeof row.featured !== "boolean") { setJsonError("Product " + (i + 1) + " has an invalid featured value."); return; }
      const category = categories.find(value => value.toLowerCase() === categoryValue.toLowerCase())!;
      validated.push({ name, description, category, price: row.price, discount_percent: discount, stock: row.stock, images: images.map(url => (url as string).trim()).filter(Boolean), image: typeof row.image === "string" ? row.image.trim() : (images[0] as string | undefined), active: row.active !== false, featured: row.featured === true });
    }
    setBusy(true);
    try {
      const created: Product[] = [];
      for (const item of validated) {
        const price = Math.round(item.price * (1 - (item.discount_percent || 0) / 100));
        const result = await createProduct({ ...item, price, compare_at_price: (item.discount_percent || 0) > 0 ? item.price : null });
        created.push({ ...item, id: result.id, price, active: item.active !== false });
      }
      setProducts(current => [...created, ...current]); setProductJson("");
    } catch (cause) { setJsonError(cause instanceof Error ? cause.message : "Import stopped. Some earlier products may already have been added."); }
    finally { setBusy(false); }
  }
  async function savePrompt() {
    setPromptBusy(true);
    try {
      if (!promptName.trim() || !promptBody.trim()) throw new Error("Enter a prompt name and instructions.");
      if (selectedPromptId) { await updateEcommercePrompt(selectedPromptId, { name: promptName.trim(), body: promptBody.trim() }); setPrompts(current => current.map(item => item.id === selectedPromptId ? { ...item, name: promptName.trim(), body: promptBody.trim() } : item)); }
      else { const result = await createEcommercePrompt({ name: promptName.trim(), body: promptBody.trim() }); const saved = { id: result.id, name: promptName.trim(), body: promptBody.trim(), created_at: result.created_at }; setPrompts(current => [saved, ...current]); setSelectedPromptId(saved.id); }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not save prompt."); }
    finally { setPromptBusy(false); }
  }
  async function removePrompt(id: string) {
    const prompt = prompts.find(item => item.id === id);
    if (!prompt || !window.confirm('Delete "' + prompt.name + '"?')) return;
    setPromptBusy(true);
    try { await deleteEcommercePrompt(id); setPrompts(current => current.filter(item => item.id !== id)); if (selectedPromptId === id) { setSelectedPromptId(null); setPromptName("My product prompt"); setPromptBody(DEFAULT_PROMPT); } }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete prompt."); }
    finally { setPromptBusy(false); }
  }
  async function changeStock(product: Product, stock: number) {
    setBusyProductId(product.id); setError("");
    try { await updateProduct(product.id, { stock }); setProducts(current => current.map(item => item.id === product.id ? { ...item, stock } : item)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update stock."); }
    finally { setBusyProductId(null); }
  }
  async function toggleVisibility(product: Product) {
    setBusyProductId(product.id); setError("");
    try { await updateProduct(product.id, { active: !product.active }); setProducts(current => current.map(item => item.id === product.id ? { ...item, active: !item.active } : item)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not update visibility."); }
    finally { setBusyProductId(null); }
  }
  async function removeProduct(product: Product) {
    if (!window.confirm('Delete "' + product.name + '"? This cannot be undone.')) return;
    setBusyProductId(product.id); setError("");
    try { await deleteProduct(product.id); setProducts(current => current.filter(item => item.id !== product.id)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Could not delete this product."); }
    finally { setBusyProductId(null); }
  }
  async function addCategory() {
    const clean = newCategory.trim().replace(/\s+/g, " ");
    if (!clean) return;
    setBusy(true); setError("");
    try {
      if (categories.some(item => item.toLowerCase() === clean.toLowerCase())) throw new Error("That category already exists.");
      await createProductCategory(clean); setCategories(current => [...current, clean]); setForm(current => ({ ...current, category: clean })); setNewCategory("");
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Could not add category."); }
    finally { setBusy(false); }
  }

  return <section className="space-y-5 py-8">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Product workspace</p><h1 className="mt-2 font-serif text-4xl">Products</h1><p className="mt-2 text-sm text-color_5">Manage your catalog, stock, visibility, and imports.</p></div><button type="button" onClick={startCreate} className="rounded-full bg-color_6 px-5 py-3 text-sm font-semibold text-white">Add product</button></div>
    {error && <CheckoutNotice tone="warning"><span role="alert">{error}</span></CheckoutNotice>}
    {showForm && <form onSubmit={save} className="space-y-4 rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{editing ? "Edit product" : "Add a product"}</h2><button type="button" onClick={() => setShowForm(false)} className="text-xs underline">Close</button></div><ProductEditorFields value={form} categories={categories} onChange={setForm} disabled={busy} /><div className="flex justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="rounded-full border border-color_3 px-4 py-2 text-xs font-semibold">Cancel</button><button type="submit" disabled={busy} className="rounded-full bg-color_6 px-5 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create product"}</button></div></form>}
    <div className="grid gap-4 lg:grid-cols-2">
      <section className="space-y-3 rounded-2xl border border-color_3 bg-color_2 p-5"><div><h2 className="font-semibold">Bulk product import</h2><p className="mt-1 text-xs text-color_5">Paste a JSON array or an object with a products array. Categories must already exist.</p></div><textarea value={productJson} onChange={e => { setProductJson(e.target.value); setJsonError(""); }} rows={9} spellCheck={false} placeholder={'{ "products": [{ "name": "...", "description": "...", "category": "Footwear", "price": 1999, "stock": 10 }] }'} className="w-full rounded-xl border border-color_3 bg-color_1 p-3 font-mono text-xs" />{jsonError && <p className="text-xs text-red-600" role="alert">{jsonError}</p>}<button type="button" onClick={() => void importProducts()} disabled={busy || !productJson.trim()} className="rounded-full bg-color_6 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Importing…" : "Import products"}</button></section>
      <section className="space-y-3 rounded-2xl border border-color_3 bg-color_2 p-5"><div><h2 className="font-semibold">AI prompt library</h2><p className="mt-1 text-xs text-color_5">Save reusable instructions for generating product JSON.</p></div><input value={promptName} onChange={e => setPromptName(e.target.value)} maxLength={80} placeholder="Prompt name" className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm" /><textarea value={promptBody} onChange={e => setPromptBody(e.target.value)} rows={7} className="w-full rounded-xl border border-color_3 bg-color_1 p-3 text-xs" /><div className="flex flex-wrap gap-2"><button type="button" onClick={() => void savePrompt()} disabled={promptBusy || !promptName.trim() || !promptBody.trim()} className="rounded-full bg-color_6 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{promptBusy ? "Saving…" : selectedPromptId ? "Update prompt" : "Save prompt"}</button><button type="button" onClick={() => { void navigator.clipboard.writeText(promptBody).then(() => setCopied(true)).catch(() => setError("Clipboard access is blocked. Select and copy the prompt manually.")); }} className="rounded-full border border-color_3 px-4 py-2 text-xs font-semibold">{copied ? "Copied" : "Copy prompt"}</button><button type="button" onClick={() => { setSelectedPromptId(null); setPromptName("My product prompt"); setPromptBody(DEFAULT_PROMPT); }} className="rounded-full border border-color_3 px-4 py-2 text-xs">New prompt</button></div><div className="space-y-2">{prompts.map(item => <div key={item.id} className="flex items-center gap-2 rounded-lg border border-color_3 p-2"><button type="button" onClick={() => { setSelectedPromptId(item.id); setPromptName(item.name); setPromptBody(item.body); }} className="min-w-0 flex-1 truncate text-left text-xs font-medium">{item.name}</button><button type="button" onClick={() => void removePrompt(item.id)} disabled={promptBusy} className="text-xs text-red-600">Delete</button></div>)}</div></section>
    </div>
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-color_2 p-4"><label className="text-xs font-semibold">Add category</label><input value={newCategory} onChange={event => setNewCategory(event.target.value)} maxLength={60} placeholder="Category name" className="min-w-0 flex-1 rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm" /><button type="button" onClick={addCategory} disabled={busy || !newCategory.trim()} className="rounded-full border border-color_3 px-4 py-2 text-xs font-semibold disabled:opacity-50">Add</button></div>
    <div className="overflow-hidden rounded-2xl border border-color_3 bg-color_1">{products.length ? products.map(product => <ProductAdminRow key={product.id} product={product} busy={busyProductId === product.id} onStockChange={stock => changeStock(product, stock)} onToggleVisibility={() => toggleVisibility(product)} onEdit={() => startEdit(product)} onDelete={() => removeProduct(product)} />) : <EmptyState title="No products yet" description="Add your first product to start building the catalog." action={<button type="button" onClick={startCreate} className="underline">Add a product</button>} />}</div>
  </section>;
}
