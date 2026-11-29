"use client";
import { useState, type FormEvent } from "react";
import type { Product } from "../../../shared/types";
import { createProduct, updateProduct, deleteProduct, createProductCategory } from "../products.actions";
import { ProductAdminRow } from "./ProductAdminRow";
import { ProductEditorFields, type ProductEditorValue } from "./ProductEditorFields";
import { CheckoutNotice } from "../../checkout/components/CheckoutNotice";
import { EmptyState } from "../../../shared/components/EmptyState";

const EMPTY_FORM: ProductEditorValue = { name: "", description: "", category: "", price: "1999", discount: "0", stock: "10", image: "" };

export function AdminProductsClient({ initialProducts, initialCategories }: { initialProducts: Product[]; initialCategories: string[] }) {
  const [products, setProducts] = useState(initialProducts);
  const [categories, setCategories] = useState(initialCategories.length ? initialCategories : ["Footwear", "Bags", "Tech", "Accessories", "Clothing", "Home"]);
  const [form, setForm] = useState<ProductEditorValue>({ ...EMPTY_FORM, category: initialCategories[0] || "Footwear" });
  const [editing, setEditing] = useState<Product | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [newCategory, setNewCategory] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);
  const [error, setError] = useState("");

  function startCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, category: categories[0] || "Footwear" });
    setError("");
    setShowForm(true);
  }

  function startEdit(product: Product) {
    setEditing(product);
    setForm({
      name: product.name,
      description: product.description,
      category: product.category,
      price: String(product.compare_at_price ?? product.price),
      discount: String(product.discount_percent ?? 0),
      stock: String(product.stock),
      image: product.images?.[0] || product.image || "",
    });
    setError("");
    setShowForm(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const basePrice = Number(form.price);
    const discount = Number(form.discount);
    const stock = Number(form.stock);
    try {
      if (!form.name.trim() || !form.description.trim() || !form.category || !Number.isFinite(basePrice) || basePrice <= 0 || !Number.isInteger(discount) || discount < 0 || discount > 95 || !Number.isInteger(stock) || stock < 0) {
        throw new Error("Enter valid product details. Discount must be a whole number from 0 to 95.");
      }
      const images = form.image.trim() ? [form.image.trim()] : [];
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        category: form.category,
        price: Math.round(basePrice * (1 - discount / 100)),
        compare_at_price: discount > 0 ? basePrice : undefined,
        discount_percent: discount,
        stock,
        ...(images[0] ? { image: images[0] } : {}),
        images,
      };
      if (editing) {
        await updateProduct(editing.id, payload);
        setProducts(current => current.map(item => item.id === editing.id ? { ...item, ...payload } : item));
      } else {
        const created = await createProduct({ ...payload, active: true });
        setProducts(current => [{ ...payload, id: created.id, active: true }, ...current]);
      }
      setShowForm(false);
      setEditing(null);
      setForm(EMPTY_FORM);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save this product.");
    } finally {
      setBusy(false);
    }
  }

  async function changeStock(product: Product, stock: number) {
    setBusyProductId(product.id);
    setError("");
    try {
      await updateProduct(product.id, { stock });
      setProducts(current => current.map(item => item.id === product.id ? { ...item, stock } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update stock.");
    } finally {
      setBusyProductId(null);
    }
  }

  async function toggleVisibility(product: Product) {
    setBusyProductId(product.id);
    setError("");
    try {
      await updateProduct(product.id, { active: !product.active });
      setProducts(current => current.map(item => item.id === product.id ? { ...item, active: !item.active } : item));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not update product visibility.");
    } finally {
      setBusyProductId(null);
    }
  }

  async function removeProduct(product: Product) {
    if (!window.confirm('Delete "' + product.name + '"? This cannot be undone.')) return;
    setBusyProductId(product.id);
    setError("");
    try {
      await deleteProduct(product.id);
      setProducts(current => current.filter(item => item.id !== product.id));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete this product.");
    } finally {
      setBusyProductId(null);
    }
  }

  async function addCategory() {
    const clean = newCategory.trim().replace(/\s+/g, " ");
    if (!clean) return;
    setBusy(true);
    setError("");
    try {
      await createProductCategory(clean);
      setCategories(current => [...current, clean]);
      setForm(current => ({ ...current, category: clean }));
      setNewCategory("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not add this category.");
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-5 py-8">
    <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Product workspace</p><h1 className="mt-2 font-serif text-4xl">Products</h1><p className="mt-2 text-sm text-color_5">Manage your catalog, stock, and visibility.</p></div><button type="button" onClick={startCreate} className="rounded-full bg-color_6 px-5 py-3 text-sm font-semibold text-white">Add product</button></div>
    {error && <CheckoutNotice tone="warning"><span role="alert">{error}</span></CheckoutNotice>}
    {showForm && <form onSubmit={save} className="space-y-4 rounded-2xl border border-color_3 bg-color_2 p-5">
      <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">{editing ? "Edit product" : "Add a product"}</h2><button type="button" onClick={() => setShowForm(false)} className="text-xs underline">Close</button></div>
      <ProductEditorFields value={form} categories={categories} onChange={setForm} disabled={busy} />
      <div className="flex flex-wrap justify-end gap-2"><button type="button" onClick={() => setShowForm(false)} className="rounded-full border border-color_3 px-4 py-2 text-xs font-semibold">Cancel</button><button type="submit" disabled={busy} className="rounded-full bg-color_6 px-5 py-2 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : editing ? "Save changes" : "Create product"}</button></div>
    </form>}
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-color_2 p-4"><label className="text-xs font-semibold">Add category</label><input value={newCategory} onChange={event => setNewCategory(event.target.value)} maxLength={60} placeholder="Category name" className="min-w-0 flex-1 rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm" /><button type="button" onClick={addCategory} disabled={busy || !newCategory.trim()} className="rounded-full border border-color_3 px-4 py-2 text-xs font-semibold disabled:opacity-50">Add</button></div>
    <div className="overflow-hidden rounded-2xl border border-color_3 bg-color_1">
      {products.length ? products.map(product => <ProductAdminRow key={product.id} product={product} busy={busyProductId === product.id} onStockChange={stock => changeStock(product, stock)} onToggleVisibility={() => toggleVisibility(product)} onEdit={() => startEdit(product)} onDelete={() => removeProduct(product)} />) : <EmptyState title="No products yet" description="Add your first product to start building the catalog." action={<button type="button" onClick={startCreate} className="underline">Add a product</button>} />}
    </div>
  </section>;
}
