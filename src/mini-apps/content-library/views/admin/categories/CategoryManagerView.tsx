"use client";

// =============================================================================
// CATEGORY MANAGER (Keep topics tidy and easy to discover)
// =============================================================================
import { useState } from "react";
import { Plus, Tags, Trash2, Pencil } from "lucide-react";
import { createCategory, deleteCategory, updateCategory } from "../../../features/categories/category.actions";

type Category = { id: string; name: string; description: string; color: string };

export function CategoryManagerView({
  categories,
  resourceCounts,
}: {
  categories: Category[];
  resourceCounts: Record<string, number>;
}) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  // Add a category so editors can group related resources.
  async function addCategory() {
    setBusy(true);
    setMessage("");
    try {
      await createCategory({ name, description, color: "indigo" });
      setName("");
      setDescription("");
      setMessage("Category created.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create category.");
    } finally {
      setBusy(false);
    }
  }

  // Rename a category while keeping its existing resource links intact.
  async function renameCategory(category: Category) {
    const nextName = window.prompt("Rename category", category.name);
    if (!nextName || nextName.trim().length < 2) return;
    setBusy(true);
    try {
      await updateCategory(category.id, {
        name: nextName.trim(),
        description: category.description,
        color: category.color,
      });
      setMessage("Category updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update category.");
    } finally {
      setBusy(false);
    }
  }

  // Keep category deletion safe when resources still use it.
  async function removeCategory(id: string) {
    if (!window.confirm("Delete this category?")) return;
    setBusy(true);
    try {
      await deleteCategory(id);
      setMessage("Category deleted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete category.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div data-inspector-name="INDEX-ADMIN-CATEGORY-MANAGER" data-component="CategoryManagerView">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Studio / Organization</p>
      <h1 className="mt-2 text-3xl font-semibold">Categories</h1>
      <p className="mt-2 text-sm text-color_5">Give readers a clear path through your content.</p>
      <section className="mt-7 rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex items-center gap-2"><Plus size={18} className="text-color_6" /><h2 className="font-semibold">Add a category</h2></div>
        <div className="mt-4 grid gap-3 md:grid-cols-[1fr_1.5fr_auto]">
          <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Category name" className="h-11 rounded-xl border border-color_3 bg-color_1 px-3 text-sm outline-none focus:border-color_6" />
          <input value={description} onChange={(event) => setDescription(event.target.value)} placeholder="A short description (optional)" className="h-11 rounded-xl border border-color_3 bg-color_1 px-3 text-sm outline-none focus:border-color_6" />
          <button type="button" onClick={() => void addCategory()} disabled={busy || name.trim().length < 2} className="inline-flex items-center justify-center gap-2 rounded-xl bg-color_6 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"><Plus size={15} /> Add</button>
        </div>
        {message && <p role="status" className="mt-3 text-sm text-color_5">{message}</p>}
      </section>
      <section className="mt-6 overflow-hidden rounded-2xl border border-color_3 bg-color_2">
        <div className="flex items-center justify-between border-b border-color_3 p-5"><h2 className="font-semibold">All categories</h2><span className="text-xs text-color_5">{categories.length} total</span></div>
        {categories.map((category) => (
          <div key={category.id} className="flex items-center gap-3 border-b border-color_3 p-4 last:border-0 sm:p-5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6/10 text-color_6"><Tags size={18} /></span>
            <div className="min-w-0 flex-1"><p className="font-semibold">{category.name}</p><p className="mt-1 text-xs text-color_5">{category.description || "No description"} · {resourceCounts[category.id] || 0} resources</p></div>
            <button type="button" onClick={() => void renameCategory(category)} disabled={busy} aria-label={"Rename " + category.name} className="rounded-lg p-2 text-color_5 hover:bg-color_3 disabled:opacity-50"><Pencil size={15} /></button>
            <button type="button" onClick={() => void removeCategory(category.id)} disabled={busy} aria-label={"Delete " + category.name} className="rounded-lg p-2 text-color_5 hover:bg-red-500/10 hover:text-red-500 disabled:opacity-50"><Trash2 size={16} /></button>
          </div>
        ))}
        {!categories.length && <p className="p-10 text-center text-sm text-color_5">Add your first category above.</p>}
      </section>
    </div>
  );
}
