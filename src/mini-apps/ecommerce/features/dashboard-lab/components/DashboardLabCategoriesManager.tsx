"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createProductCategory, renameProductCategory } from "@/mini-apps/ecommerce/features/products/products.actions";
import { notify } from "@/shared/plugins/toast/ToastPlugin";

type CategoryProduct = { id: string; category: string; active: boolean; stock: number };

export function DashboardLabCategoriesManager({ categories, products }: { categories: string[]; products: CategoryProduct[] }) {
  const router = useRouter();
  const [newName, setNewName] = useState("");
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function addCategory() {
    setBusy(true); setError("");
    try {
      await createProductCategory(newName);
      notify.success("Category added.");
      setNewName("");
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not add category.";
      setError(message); notify.error(message);
    } finally { setBusy(false); }
  }

  async function saveCategory(oldName: string) {
    setBusy(true); setError("");
    try {
      await renameProductCategory(oldName, editValue);
      notify.success("Category updated.");
      setEditingName(null);
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Could not update category.";
      setError(message); notify.error(message);
    } finally { setBusy(false); }
  }

  return (
    <section className="space-y-4">
      <div><h2 className="text-lg font-bold">Product categories</h2><p className="mt-1 text-sm text-color_5">Add categories or rename one. Renaming also updates products in that category.</p></div>
      <div className="flex flex-wrap gap-2 rounded-xl border border-color_3 bg-color_2 p-4">
        <input value={newName} onChange={event => setNewName(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); void addCategory(); } }} placeholder="New category name" className="min-w-[220px] flex-1 rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm" />
        <button type="button" disabled={busy || !newName.trim()} onClick={() => void addCategory()} className="rounded-lg bg-color_6 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{busy ? "Saving…" : "Add category"}</button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-600">{error}</p>}
      {categories.length ? <div className="overflow-hidden rounded-2xl border border-color_3 bg-color_2">
        {categories.map(name => {
          const linked = products.filter(product => product.category.toLowerCase() === name.toLowerCase());
          return <div key={name} className="flex flex-wrap items-center justify-between gap-3 border-b border-color_3 px-4 py-4 last:border-0 sm:px-5">
            <div className="min-w-0 flex-1">
              {editingName === name ? <input autoFocus value={editValue} onChange={event => setEditValue(event.target.value)} className="w-full max-w-sm rounded-lg border border-color_3 bg-color_1 px-3 py-2 text-sm" /> : <p className="text-sm font-semibold">{name}</p>}
              <p className="mt-1 text-xs text-color_5">{linked.length} products · {linked.filter(product => product.active).length} active · {linked.reduce((sum, product) => sum + product.stock, 0)} units in stock</p>
            </div>
            {editingName === name ? <div className="flex gap-2"><button type="button" disabled={busy || !editValue.trim()} onClick={() => void saveCategory(name)} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Save</button><button type="button" onClick={() => setEditingName(null)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">Cancel</button></div> : <button type="button" onClick={() => { setEditingName(name); setEditValue(name); setError(""); }} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_1">Edit</button>}
          </div>;
        })}
      </div> : <div className="rounded-xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">No categories yet. Add your first category above.</div>}
    </section>
  );
}
