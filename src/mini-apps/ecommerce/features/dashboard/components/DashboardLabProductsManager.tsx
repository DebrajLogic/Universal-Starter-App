"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { createProduct, updateProduct, deleteProduct } from "@/mini-apps/ecommerce/features/products/products.actions";
import { notify } from "@/shared/plugins/toast/ToastPlugin";

type LabProduct = {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  compareAtPrice: number | null;
  discountPercent: number;
  stock: number;
  active: boolean;
  image: string;
  images: string[];
};

type ProductForm = {
  name: string; description: string; category: string; price: string; discount: string;
  stock: string; image: string; active: boolean;
};

const EMPTY_FORM: ProductForm = {
  name: "", description: "", category: "", price: "", discount: "0", stock: "0", image: "", active: true,
};

const money = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(amount);

export function DashboardLabProductsManager({ initialProducts, initialMode = "list" }: { initialProducts: LabProduct[]; initialMode?: "list" | "add" }) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts);
  const [form, setForm] = useState<ProductForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<LabProduct | null>(null);
  const [open, setOpen] = useState(initialMode === "add");
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  function updateImageUrl(index: number, value: string) {
    const urls = form.image.split(/\r?\n/);
    urls[index] = value;
    setForm({ ...form, image: urls.join("\n") });
  }


  function startCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setOpen(true);
  }

  function startEdit(product: LabProduct) {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description || "",
      category: product.category,
      price: String(product.compareAtPrice ?? product.price),
      discount: String(product.discountPercent || 0),
      stock: String(product.stock),
      image: (product.images.length ? product.images : product.image ? [product.image] : []).join("\n"),
      active: product.active,
    });
    setError("");
    setOpen(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const price = Number(form.price);
      const stock = Number(form.stock);
      const discount = Number(form.discount);
      if (!form.name.trim() || !form.category.trim() || !Number.isFinite(price) || price <= 0 || !Number.isInteger(discount) || discount < 0 || discount > 90 || !Number.isInteger(stock) || stock < 0) {
        throw new Error("Enter a product name, category, valid price, and whole stock number.");
      }
      const images = form.image.split(/\r?\n/).map((value) => value.trim()).filter(Boolean);
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category.trim(),
        price: Math.round(price * (1 - discount / 100)),
        compare_at_price: discount > 0 ? price : null,
        discount_percent: discount,
        stock,
        image: images[0] || "",
        images,
        active: form.active,
      };
      if (editingId) {
        await updateProduct(editingId, payload);
        notify.success("Product updated.");
        setProducts((current) => current.map((item) => item.id === editingId
          ? { ...item, ...payload, compareAtPrice: discount > 0 ? price : null, discountPercent: discount, image: images[0] || "", images }
          : item));
      } else {
        const created = await createProduct({ ...payload, featured: false });
        notify.success("Product created.");
        setProducts((current) => [{ ...payload, id: created.id, compareAtPrice: discount > 0 ? price : null, discountPercent: discount, image: images[0] || "", images }, ...current]);
      }
      setOpen(false);
      setEditingId(null);
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not save this product.";
      setError(message);
      notify.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function remove(product: LabProduct) {
    if (!window.confirm('Delete "' + product.name + '"? This cannot be undone.')) return;
    setBusyId(product.id);
    setError("");
    try {
      await deleteProduct(product.id);
      notify.success("Product deleted.");
      setProducts((current) => current.filter((item) => item.id !== product.id));
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not delete this product.";
      setError(message);
      notify.error(message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section data-component-id={initialMode === "add" ? "SA-PRODUCT-ADD-VIEW" : "SA-PRODUCTS-LIST"} className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold">{initialMode === "add" ? "Add a product" : "Products"}</h2>
          <p className="mt-1 text-sm text-color_5">{initialMode === "add" ? "Create a new product for your store." : "Manage your live catalog and stock levels."}</p>
        </div>
        {(initialMode !== "add" || !open) && <button type="button" onClick={startCreate} className="rounded-lg bg-color_6 px-4 py-2.5 text-xs font-semibold text-white">{initialMode === "add" ? "Open form" : "Add product"}</button>}
      </div>

      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600">{error}</p>}

      {open && (
        <form data-component-id={editingId ? "SA-PRODUCT-EDIT-FORM" : "SA-PRODUCT-CREATE-FORM"} onSubmit={save} className="space-y-4 rounded-2xl border border-color_3 bg-color_2 p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-bold">{editingId ? "Edit product" : "Add a product"}</h3>
            <button type="button" onClick={() => setOpen(false)} className="text-xs text-color_5 underline">Close</button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">Product name
              <input required maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="space-y-1 text-xs font-semibold">Category
              <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="space-y-1 text-xs font-semibold">Price (INR)
              <input required type="number" min="1" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="space-y-1 text-xs font-semibold">Discount (%)
              <input type="number" min="0" max="90" step="1" value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="space-y-1 text-xs font-semibold">Stock
              <input required type="number" min="0" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal" />
            </label>
            <div className="space-y-3 sm:col-span-2">
              <div><p className="text-xs font-semibold">Product images</p><p className="mt-1 text-[11px] text-color_5">Paste one URL per box. The large box is the main product image. No file uploads.</p></div>
              <div className="grid gap-3 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                <div className="space-y-2">
                  <div className="aspect-[4/3] overflow-hidden rounded-xl border border-dashed border-color_3 bg-color_1">
                    {form.image.split(/\r?\n/)[0]?.trim() ? <img src={form.image.split(/\r?\n/)[0].trim()} alt="Main product preview" className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-xs text-color_5">Main image preview</div>}
                  </div>
                  <label className="block text-[11px] font-semibold text-color_5">Main image URL<input value={form.image.split(/\r?\n/)[0] || ""} onChange={event => updateImageUrl(0, event.target.value)} placeholder="https://example.com/main.jpg" className="mt-1 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-xs font-normal" /></label>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: 4 }, (_, slot) => {
                    const index = slot + 1;
                    const url = form.image.split(/\r?\n/)[index] || "";
                    return <div key={index} className="min-w-0 space-y-1.5">
                      <div className="aspect-square overflow-hidden rounded-lg border border-dashed border-color_3 bg-color_1">{url.trim() ? <img src={url.trim()} alt={"Product image " + (index + 1)} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-[10px] text-color_5">Image {index + 1}</div>}</div>
                      <input aria-label={"Image " + (index + 1) + " URL"} value={url} onChange={event => updateImageUrl(index, event.target.value)} placeholder={"Image " + (index + 1) + " URL"} className="w-full min-w-0 rounded-lg border border-color_3 bg-color_1 px-2 py-2 text-[10px] font-normal" />
                    </div>;
                  })}
                </div>
              </div>
            </div>
            <label className="space-y-1 text-xs font-semibold sm:col-span-2">Description
              <textarea rows={4} maxLength={3000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal" />
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold sm:col-span-2">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Active in storefront
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-color_3 px-4 py-2 text-xs font-semibold">Cancel</button>
            <button type="submit" disabled={busy} className="rounded-lg bg-color_6 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editingId ? "Save changes" : "Create product"}</button>
          </div>
        </form>
      )}

      {selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onClick={() => setSelectedProduct(null)}>
          <section data-component-id="SA-PRODUCT-DETAIL-MODAL" role="dialog" aria-modal="true" aria-labelledby="lab-product-detail-title" className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-color_3 bg-color_1 p-5 shadow-2xl" onClick={event => event.stopPropagation()}>
            <div className="flex items-start justify-between gap-4">
              <div><p className="text-[10px] font-bold uppercase tracking-[0.16em] text-color_5">Product details</p><h3 id="lab-product-detail-title" className="mt-1 text-xl font-bold">{selectedProduct.name}</h3></div>
              <button type="button" onClick={() => setSelectedProduct(null)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Close</button>
            </div>
            <div className="mt-5 grid gap-5 md:grid-cols-2">
              <div className="space-y-2">
                <div className="aspect-square overflow-hidden rounded-xl border border-color_3 bg-color_2">{selectedProduct.image ? <img src={selectedProduct.image} alt={selectedProduct.name} className="h-full w-full object-cover"/> : <div className="flex h-full items-center justify-center text-sm text-color_5">No product image</div>}</div>
                {selectedProduct.images.length > 1 && <div className="grid grid-cols-4 gap-2">{selectedProduct.images.map((image,index)=><div key={image+index} className="aspect-square overflow-hidden rounded-lg border border-color_3"><img src={image} alt={selectedProduct.name+" image "+(index+1)} className="h-full w-full object-cover"/></div>)}</div>}
              </div>
              <div className="space-y-4">
                <div><p className="text-xs text-color_5">Category</p><p className="mt-1 text-sm font-semibold">{selectedProduct.category}</p></div>
                <div><p className="text-xs text-color_5">Price</p><p className="mt-1 text-xl font-bold">{money(selectedProduct.price)}</p></div>
                <div><p className="text-xs text-color_5">Stock</p><p className="mt-1 text-sm font-semibold">{selectedProduct.stock} units</p></div>
                <div><p className="text-xs text-color_5">Visibility</p><p className="mt-1 text-sm font-semibold">{selectedProduct.active ? "Active" : "Hidden"}</p></div>
                <div><p className="text-xs text-color_5">Description</p><p className="mt-1 whitespace-pre-line text-sm leading-6">{selectedProduct.description || "No description added."}</p></div>
                <button type="button" onClick={() => { startEdit(selectedProduct); setSelectedProduct(null); }} className="rounded-lg bg-color_6 px-4 py-2.5 text-xs font-semibold text-white">Edit product</button>
              </div>
            </div>
          </section>
        </div>
      )}
      {initialMode !== "add" && (
      products.length ? (
        <div className="overflow-x-auto rounded-xl border border-color_3">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="bg-color_2 text-[10px] uppercase tracking-wide text-color_5"><tr>
              <th className="px-3 py-3">Product</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Price</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Visibility</th><th className="px-3 py-3">Actions</th>
            </tr></thead>
            <tbody>{products.map((product) => (
              <tr key={product.id} data-component-id="SA-PRODUCT-CARD" className="border-t border-color_3 transition-colors hover:bg-color_2/70">
                <td className="px-3 py-3"><div className="flex items-center gap-2 font-semibold"><div className="h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_3">{product.image ? <img src={product.image} alt={product.name} className="h-full w-full object-cover" /> : <span className="flex h-full w-full items-center justify-center text-xs font-bold text-color_5">{product.name.slice(0, 1)}</span>}</div><button type="button" onClick={() => setSelectedProduct(product)} className="text-left font-semibold hover:text-color_6 hover:underline">{product.name}</button></div></td>
                <td className="px-3 py-3 text-color_5">{product.category}</td>
                <td className="px-3 py-3">{money(product.price)}</td>
                <td className="px-3 py-3"><span className={product.stock <= 5 ? "font-semibold text-amber-600" : ""}>{product.stock}</span></td>
                <td className="px-3 py-3"><span className={"rounded-full px-2 py-1 text-[10px] font-semibold " + (product.active ? "bg-emerald-500/10 text-emerald-600" : "bg-color_3 text-color_5")}>{product.active ? "Active" : "Hidden"}</span></td>
                <td className="px-3 py-3"><div className="flex items-center justify-end gap-1.5"><button type="button" onClick={() => startEdit(product)} disabled={busy || busyId === product.id} aria-label={"Edit " + product.name} title="Edit product" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-color_3 bg-color_2 text-color_5 transition hover:border-color_6 hover:text-color_4 disabled:opacity-50"><Pencil size={15}/></button><button type="button" onClick={() => void remove(product)} disabled={busy || busyId === product.id} aria-label={"Delete " + product.name} title={busyId === product.id ? "Deleting product" : "Delete product"} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-500/20 bg-red-500/5 text-red-600 transition hover:bg-red-500/10 disabled:opacity-50">{busyId === product.id ? <span className="text-[10px]">…</span> : <Trash2 size={15}/>}</button></div></td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <div className="rounded-xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">No products found. Add your first product.</div>
      )}
    </section>
  );
}
