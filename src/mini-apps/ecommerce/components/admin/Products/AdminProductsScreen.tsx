'use client';

// ============================================================================
// ADMIN PRODUCTS SCREEN
// Product creation, bulk import, category setup, and catalog management.
// Screen layout stays here; shared product actions stay in the feature hook.
// ============================================================================

import Link from 'next/link';
import type { Dispatch, SetStateAction } from 'react';
import { notify } from '@/MainApp';
import { updateProduct as updateEcommerceProduct, deleteProduct as deleteEcommerceProduct, createEcommercePrompt, updateEcommercePrompt, deleteEcommercePrompt } from '../../../features/products/products.actions';
import type { Product } from '../../../data/types';
import {
  Package, Plus, Minus, Trash2, Pencil, Check, Eye, EyeOff,
  FilePlus2, UploadCloud, List, X,
} from 'lucide-react';
import { money, discountPercent, salePrice } from '../../../lib/formatters';
import { ProductArt } from '../../catalog/ProductArt';

type ProductForm = { name: string; description: string; category: string; price: string; discount: string; stock: string; image: string; images: string[] };
type SavedPrompt = { id: string; name: string; body: string; created_at?: string };
type Props = Record<string, any> & {
  allProductCategories: string[];
  products: Product[];
  listedProducts: Product[];
  savedPrompts: SavedPrompt[];
  productForm: ProductForm;
  setProducts: Dispatch<SetStateAction<Product[]>>;
  setProductForm: Dispatch<SetStateAction<ProductForm>>;
  setSavedPrompts: Dispatch<SetStateAction<SavedPrompt[]>>;
  setEditing: Dispatch<SetStateAction<Product | null>>;
  setSelectedAdminProductId: Dispatch<SetStateAction<string | null>>;
  setShowCreateCategory: Dispatch<SetStateAction<boolean>>;
};

function formatReviewDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleDateString();
}

export default function AdminProductsScreen(props: Props) {
  const {
  aiProductPrompt,
  aiPromptCopied,
  allProductCategories,
  busy,
  categoryBusy,
  categoryFilter,
  createProductCategory,
  editing,
  importProductsFromJson,
  jsonError,
  listedProducts,
  newCategoryName,
  productForm,
  productJson,
  productView,
  products,
  productsLoading = false,
  promptBusy,
  promptDraft,
  promptEditBody,
  promptEditId,
  promptEditName,
  promptName,
  saveProduct,
  savedPrompts,
  selectedAdminProductId,
  selectedProductImage,
  selectedPromptId,
  setAiPromptCopied,
  setCategoryFilter,
  setEditing,
  setJsonError,
  setNewCategoryName,
  setPreviewAdminImageIndex,
  setPreviewAdminProductId,
  setProductForm,
  setProductJson,
  setProducts,
  setPromptBusy,
  setPromptDraft,
  setPromptEditBody,
  setPromptEditId,
  setPromptEditName,
  setPromptName,
  setSavedPrompts,
  setSelectedAdminProductId,
  setSelectedProductImage,
  setSelectedPromptId,
  setShowCreateCategory,
  showCreateCategory
  } = props;

  // Product actions stay in this screen and use the shared client DB facade.
  async function changeProductStock(product: Product, change: number) {
    const stock = Math.max(0, product.stock + change);
    await updateEcommerceProduct(product.id, { stock });
    setProducts(current => current.map(item => item.id === product.id ? { ...item, stock } : item));
  }

  async function setProductStock(product: Product, stockValue: number) {
    const stock = Math.max(0, Math.min(99999, Math.floor(Number(stockValue) || 0)));
    await updateEcommerceProduct(product.id, { stock });
    setProducts(current => current.map(item => item.id === product.id ? { ...item, stock } : item));
    notify.success('Stock updated.');
  }

  function startEdit(product: Product) {
    const basePrice = product.compare_at_price ?? product.price;
    const discount = product.discount_percent ?? (product.compare_at_price ? Math.round((1 - product.price / product.compare_at_price) * 100) : 0);
    setEditing(product);
    setProductForm({
      name: product.name,
      description: product.description,
      category: product.category,
      price: String(basePrice),
      discount: String(discount),
      stock: String(product.stock),
      image: product.image ?? product.images?.[0] ?? '',
      images: product.images?.length ? [...product.images] : [product.image ?? ''],
    });
  }

  async function toggleProduct(product: Product) {
    const active = !product.active;
    await updateEcommerceProduct(product.id, { active });
    setProducts(current => current.map(item => item.id === product.id ? { ...item, active } : item));
    notify.success(active ? 'Product published.' : 'Product hidden.');
  }

  async function deleteProduct(product: Product) {
    if (!window.confirm('Delete "' + product.name + '"? This cannot be undone.')) return;
    await deleteEcommerceProduct(product.id);
    setProducts(current => current.filter(item => item.id !== product.id));
    notify.success('Product deleted.');
  }

  return (
    <div className="mt-6 space-y-6">
          <div className="mb-2"><p className="text-xs font-bold uppercase tracking-[0.22em] text-color_5">Product workspace</p><h2 className="mt-1 font-serif text-3xl">{productView === 'listed' ? 'Listed products' : productView === 'bulk' ? 'Bulk add products' : editing ? 'Edit product' : 'Add a product'}</h2><p className="mt-1 text-sm text-color_5">{productView === 'listed' ? 'Preview your catalog and make quick changes.' : productView === 'bulk' ? 'Add many products in one go.' : 'Add the details, set your price, and show customers what you sell.'}</p></div>
          {productView === 'bulk' && <div className="rounded-2xl border border-color_3 bg-color_2 p-5 shadow-sm">
            <div className="rounded-2xl border border-color_3 bg-color_1 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">AI prompt library</h3><p className="mt-1 text-xs leading-5 text-color_5">Create and save reusable prompts. Categories stay locked and are added when you copy a prompt.</p></div><button type="button" onClick={() => { setSelectedPromptId(null); setPromptName('My product prompt'); setPromptDraft("You are a senior e-commerce catalog writer and conversion-focused copywriter.\n\nGenerate exactly one distinct product for EACH category in the locked category list shown separately below. Never add, rename, merge, or remove a category.\n\n### Product requirements\n\n- Create realistic, varied products with different materials, designs, colors, use cases, and price points.\n- Use realistic Indian INR prices.\n- Set stock to either 5 or 6 for every product.\n- Apply discounts to only 2 or 3 randomly selected products. The remaining products must have a discount_percent of 0.\n- Discount percentages must be between 5 and 30 for discounted products.\n- Set active to true for every product.\n- Set featured to true for exactly ONE randomly selected product.\n- Avoid duplicate or repetitive product ideas.\n\n### Product descriptions\n\nWrite each description using three copywriting principles from Maria Velso's *Write Copy That Sells*:\n\n1. **Emotional Resonance:** Connect the product to the customer's desires, feelings, and everyday experiences.\n2. **Redefinition:** Turn product features into meaningful benefits. Explain why those features matter.\n3. **Resistance:** Address likely buying objections and reduce hesitation through practical, believable benefits.\n\nWrite natural, persuasive descriptions of 60–100 words. Include relevant materials, features, fit or dimensions, use cases, and care instructions. Avoid generic marketing language, exaggerated claims, and repetitive writing.\n\n### Images (MANDATORY)\n\n- Every product MUST have 3–5 real, working image URLs.\n- Use only freely accessible images from Pexels, Pixabay, Openverse, or Wikimedia Commons.\n- Images must permit commercial use under their applicable licenses.\n- Prefer CC0 or public-domain images.\n- Verify image URLs and licensing before including them.\n- Use different images showing the same product from different angles or details.\n- The first image must be the main image.\n- Never invent URLs, use placeholders, or repeat image URLs.\n- If a product lacks enough suitable images, choose another product in the same category.\n\n### Output requirements\n\nUse this exact JSON structure:\n\n{\n\"products\": [\n{\n\"name\": \"Product name\",\n\"description\": \"Product description\",\n\"category\": \"[USE THE EXACT MATCHING CATEGORY FROM THE LOCKED LIST]\",\n\"price\": 2499,\n\"discount_percent\": 0,\n\"stock\": 5,\n\"images\": [],\n\"active\": true,\n\"featured\": false\n}\n]\n}\n\n### CRITICAL OUTPUT RULES\n\n- Return ONLY a JSON code block.\n- The code block must contain valid, raw JSON.\n- Make the JSON directly copy-pasteable into a .json file or JavaScript seed-data file.\n- No introductions, explanations, notes, or filler text outside the code block.\n- No comments, extra fields, or trailing commas.\n- Use correct JSON data types.\n- Validate that the JSON parses before returning it."); }} className="rounded-full border border-color_3 px-3 py-2 text-xs font-semibold">New prompt</button></div>
              <label className="mt-4 block text-xs font-semibold text-color_5">Prompt name</label><input value={promptName} onChange={event => setPromptName(event.target.value)} maxLength={80} className="mt-1.5 w-full rounded-xl border border-color_3 bg-color_2 px-3 py-2.5 text-sm outline-none focus:border-color_6" placeholder="e.g. Premium product descriptions"/>
              <label className="mt-4 block text-xs font-semibold text-color_5">Prompt instructions</label><textarea value={promptDraft} onChange={event => setPromptDraft(event.target.value)} rows={12} spellCheck={false} className="mt-1.5 w-full resize-y rounded-xl border border-color_3 bg-color_2 px-3 py-3 font-mono text-xs leading-5 outline-none focus:border-color_6"/>
              <div className="mt-3 rounded-xl border border-color_3 bg-color_2 p-3"><div className="flex items-center justify-between gap-3"><p className="text-xs font-semibold">Locked categories</p><span className="text-[10px] text-color_5">{allProductCategories.length} categories · read only</span></div><div className="mt-2 flex flex-wrap gap-1.5">{allProductCategories.map(category => <span key={category} className="rounded-full border border-color_3 bg-color_1 px-2.5 py-1 text-[10px] text-color_5">{category}</span>)}</div><p className="mt-2 text-[10px] leading-4 text-color_5">This list comes from your store. Editing prompts never changes categories.</p></div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" disabled={promptBusy || !promptName.trim() || !promptDraft.trim()} onClick={async () => { setPromptBusy(true); try { const saved = await createEcommercePrompt({ name: promptName.trim(), body: promptDraft.trim() }); const entry = { id: saved.id, name: promptName.trim(), body: promptDraft.trim(), created_at: saved.created_at }; setSavedPrompts(current => [entry, ...current]); setSelectedPromptId(entry.id); notify.success('Prompt saved.'); } catch (error) { notify.error(error instanceof Error ? error.message : 'Could not save prompt.'); } finally { setPromptBusy(false); } }} className="rounded-full bg-color_6 px-4 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{promptBusy ? 'Saving…' : 'Save as new prompt'}</button>
                {selectedPromptId && <button type="button" disabled={promptBusy || !promptName.trim() || !promptDraft.trim()} onClick={async () => { setPromptBusy(true); try { await updateEcommercePrompt(selectedPromptId, { name: promptName.trim(), body: promptDraft.trim() }); setSavedPrompts(current => current.map(item => item.id === selectedPromptId ? { ...item, name: promptName.trim(), body: promptDraft.trim() } : item)); notify.success('Prompt updated.'); } catch (error) { notify.error(error instanceof Error ? error.message : 'Could not update prompt.'); } finally { setPromptBusy(false); } }} className="rounded-full border border-color_3 px-4 py-2.5 text-xs font-semibold disabled:opacity-50">Save changes to loaded prompt</button>}
                <button type="button" onClick={() => { void navigator.clipboard.writeText(aiProductPrompt).then(() => { setAiPromptCopied(true); window.setTimeout(() => setAiPromptCopied(false), 2200); }).catch(() => notify.error('Clipboard access is blocked. Select and copy the prompt manually.')); }} className="rounded-full border border-color_3 px-4 py-2.5 text-xs font-semibold hover:bg-color_3">{aiPromptCopied ? 'Prompt copied' : 'Copy prompt'}</button>
              </div>
              <div className="mt-5 border-t border-color_3 pt-4"><div className="flex items-center justify-between gap-3"><h4 className="text-xs font-semibold">Saved prompts</h4><span className="text-[10px] text-color_5">{savedPrompts.length} saved</span></div><div className="mt-2 max-h-52 space-y-2 overflow-y-auto overscroll-contain pr-1">
                {savedPrompts.length === 0 ? <p className="rounded-lg bg-color_2 p-3 text-xs text-color_5">Your saved prompts will appear here.</p> : savedPrompts.map(item => <div key={item.id} className={'flex items-center gap-2 rounded-xl border p-2.5 ' + (selectedPromptId === item.id ? 'border-color_6 bg-color_6/5' : 'border-color_3 bg-color_2')}><button type="button" onClick={() => { setSelectedPromptId(item.id); setPromptName(item.name); setPromptDraft(item.body); }} className="min-w-0 flex-1 text-left"><span className="block truncate text-xs font-semibold">{item.name}</span><span className="mt-0.5 block text-[10px] text-color_5">{item.created_at ? formatReviewDate(item.created_at) : 'Saved prompt'}</span></button><button type="button" onClick={() => { setSelectedPromptId(item.id); setPromptName(item.name); setPromptDraft(item.body); setPromptEditId(item.id); setPromptEditName(item.name); setPromptEditBody(item.body); }} className="rounded-lg border border-color_3 p-2 text-color_5 hover:bg-color_3" aria-label={'Edit ' + item.name}><Pencil size={13}/></button><button type="button" onClick={async () => { if (!window.confirm('Delete the saved prompt "' + item.name + '"?')) return; try { await deleteEcommercePrompt(item.id); setSavedPrompts(current => current.filter(prompt => prompt.id !== item.id)); if (selectedPromptId === item.id) { setSelectedPromptId(null); setPromptName('My product prompt'); setPromptDraft("You are a senior e-commerce catalog writer and conversion-focused copywriter.\n\nGenerate exactly one distinct product for EACH category in the locked category list shown separately below. Never add, rename, merge, or remove a category.\n\n### Product requirements\n\n- Create realistic, varied products with different materials, designs, colors, use cases, and price points.\n- Use realistic Indian INR prices.\n- Set stock to either 5 or 6 for every product.\n- Apply discounts to only 2 or 3 randomly selected products. The remaining products must have a discount_percent of 0.\n- Discount percentages must be between 5 and 30 for discounted products.\n- Set active to true for every product.\n- Set featured to true for exactly ONE randomly selected product.\n- Avoid duplicate or repetitive product ideas.\n\n### Product descriptions\n\nWrite each description using three copywriting principles from Maria Velso's *Write Copy That Sells*:\n\n1. **Emotional Resonance:** Connect the product to the customer's desires, feelings, and everyday experiences.\n2. **Redefinition:** Turn product features into meaningful benefits. Explain why those features matter.\n3. **Resistance:** Address likely buying objections and reduce hesitation through practical, believable benefits.\n\nWrite natural, persuasive descriptions of 60–100 words. Include relevant materials, features, fit or dimensions, use cases, and care instructions. Avoid generic marketing language, exaggerated claims, and repetitive writing.\n\n### Images (MANDATORY)\n\n- Every product MUST have 3–5 real, working image URLs.\n- Use only freely accessible images from Pexels, Pixabay, Openverse, or Wikimedia Commons.\n- Images must permit commercial use under their applicable licenses.\n- Prefer CC0 or public-domain images.\n- Verify image URLs and licensing before including them.\n- Use different images showing the same product from different angles or details.\n- The first image must be the main image.\n- Never invent URLs, use placeholders, or repeat image URLs.\n- If a product lacks enough suitable images, choose another product in the same category.\n\n### Output requirements\n\nUse this exact JSON structure:\n\n{\n\"products\": [\n{\n\"name\": \"Product name\",\n\"description\": \"Product description\",\n\"category\": \"[USE THE EXACT MATCHING CATEGORY FROM THE LOCKED LIST]\",\n\"price\": 2499,\n\"discount_percent\": 0,\n\"stock\": 5,\n\"images\": [],\n\"active\": true,\n\"featured\": false\n}\n]\n}\n\n### CRITICAL OUTPUT RULES\n\n- Return ONLY a JSON code block.\n- The code block must contain valid, raw JSON.\n- Make the JSON directly copy-pasteable into a .json file or JavaScript seed-data file.\n- No introductions, explanations, notes, or filler text outside the code block.\n- No comments, extra fields, or trailing commas.\n- Use correct JSON data types.\n- Validate that the JSON parses before returning it."); } notify.success('Prompt deleted.'); } catch (error) { notify.error(error instanceof Error ? error.message : 'Could not delete prompt.'); } }} className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50" aria-label={'Delete ' + item.name}><Trash2 size={13}/></button></div>)}
              </div></div>
              {promptEditId && <div className="fixed inset-0 z-[85] flex items-center justify-center bg-black/60 p-3 sm:p-6" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !promptBusy) setPromptEditId(null); }}><section role="dialog" aria-modal="true" aria-labelledby="edit-saved-prompt-title" className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-color_3 bg-color_1 text-color_4 shadow-2xl"><header className="flex items-center justify-between gap-3 border-b border-color_3 px-5 py-4"><div><h3 id="edit-saved-prompt-title" className="font-semibold">Edit saved prompt</h3><p className="mt-1 text-xs text-color_5">Changes are saved to this prompt, not as a new copy.</p></div><button type="button" disabled={promptBusy} onClick={() => setPromptEditId(null)} className="rounded-lg p-2 hover:bg-color_2" aria-label="Close prompt editor"><X size={18}/></button></header><div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5"><label className="block text-xs font-semibold text-color_5">Prompt name<input value={promptEditName} onChange={event => setPromptEditName(event.target.value)} maxLength={80} className="mt-1.5 w-full rounded-xl border border-color_3 bg-color_2 px-3 py-2.5 text-sm text-color_4 outline-none focus:border-color_6"/></label><label className="block text-xs font-semibold text-color_5">Prompt instructions<textarea value={promptEditBody} onChange={event => setPromptEditBody(event.target.value)} rows={16} spellCheck={false} className="mt-1.5 w-full resize-y rounded-xl border border-color_3 bg-color_2 px-3 py-3 font-mono text-xs leading-5 text-color_4 outline-none focus:border-color_6"/></label></div><footer className="flex justify-end gap-2 border-t border-color_3 px-5 py-4"><button type="button" disabled={promptBusy} onClick={() => setPromptEditId(null)} className="rounded-full border border-color_3 px-4 py-2.5 text-xs font-semibold">Cancel</button><button type="button" disabled={promptBusy || !promptEditName.trim() || !promptEditBody.trim()} onClick={async () => { const promptId = promptEditId; if (!promptId) return; setPromptBusy(true); try { await updateEcommercePrompt(promptId, { name: promptEditName.trim(), body: promptEditBody.trim() }); setSavedPrompts(current => current.map(item => item.id === promptId ? { ...item, name: promptEditName.trim(), body: promptEditBody.trim() } : item)); if (selectedPromptId === promptId) { setPromptName(promptEditName.trim()); setPromptDraft(promptEditBody.trim()); } setPromptEditId(null); notify.success('Saved prompt updated.'); } catch (error) { notify.error(error instanceof Error ? error.message : 'Could not update prompt.'); } finally { setPromptBusy(false); } }} className="rounded-full bg-color_6 px-5 py-2.5 text-xs font-semibold text-white disabled:opacity-50">{promptBusy ? 'Saving…' : 'Save changes'}</button></footer></section></div>}
              <details className="mt-4"><summary className="cursor-pointer text-xs font-semibold text-color_6">Preview final prompt</summary><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-color_2 p-3 text-[10px] leading-5 text-color_5">{aiProductPrompt}</pre></details>
            </div>
            <div className="mt-4 flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-semibold">Bulk product import</h3><p className="mt-1 max-w-2xl text-xs leading-5 text-color_5">Paste a JSON array or an object with a products array. We validate every product before saving anything.</p></div><div className="flex flex-wrap gap-2"><button type="button" onClick={() => setProductJson(JSON.stringify({products:[{name:'Everyday Runner',description:'Light cushioned shoes for daily use.',category:'Footwear',price:3499,discount_percent:20,stock:18,images:[],active:true,featured:true},{name:'Canvas Weekender',description:'A roomy canvas bag for short trips.',category:'Bags',price:2199,discount_percent:0,stock:12,images:[],active:true,featured:false}]},null,2))} className="rounded-full border border-color_3 px-3 py-2 text-xs font-semibold transition hover:bg-color_3">Load sample JSON</button></div></div>
            <textarea value={productJson} onChange={e => {setProductJson(e.target.value);setJsonError('')}} rows={8} spellCheck={false} placeholder={'[\n  { "name": "Everyday Runner", ... }\n]'} className="mt-4 w-full rounded-xl border border-color_3 bg-color_1 px-4 py-3 font-mono text-xs leading-5 outline-none transition focus:border-color_6"/>
            {jsonError && <p role="alert" className="mt-3 rounded-lg border border-red-300 bg-red-50 p-3 text-xs text-red-700">{jsonError}</p>}
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3"><p className="text-[11px] leading-5 text-color_5">Required: name, description, category, price, stock. Optional: discount_percent, image, images (up to 8), active, featured.</p><button type="button" onClick={() => void importProductsFromJson()} disabled={busy || !productJson.trim()} className="rounded-full bg-color_6 px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50">{busy ? 'Importing…' : 'Import all products'}</button></div>
          </div>}
          {productView === 'add' && <form id="product-create-form" onSubmit={saveProduct} className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(300px,1fr)]">
            <div className="space-y-5">
              <section className="rounded-2xl border border-color_3 bg-color_2 p-5 shadow-sm sm:p-6">
                <div className="mb-5"><h3 className="text-base font-semibold">General information</h3><p className="mt-1 text-xs text-color_5">Give this product a clear name and useful details.</p></div>
                <div className="space-y-4">
                  <div><label className="mb-1.5 block text-xs font-medium text-color_5">Product name</label><input required value={productForm.name} onChange={e => setProductForm({...productForm,name:e.target.value})} placeholder="e.g. Puffer jacket with pocket detail" className="w-full rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-sm outline-none transition focus:border-color_6"/></div>
                  <div><label className="mb-1.5 block text-xs font-medium text-color_5">Product description</label><textarea required value={productForm.description} onChange={e => setProductForm({...productForm,description:e.target.value})} placeholder="Describe the material, fit, features, and what makes it useful..." rows={5} className="w-full resize-y rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-sm leading-6 outline-none transition focus:border-color_6"/></div>
                </div>
              </section>
              <section className="rounded-2xl border border-color_3 bg-color_2 p-5 shadow-sm sm:p-6">
                <div className="mb-5"><h3 className="text-base font-semibold">Pricing and stock</h3><p className="mt-1 text-xs text-color_5">Set the base price, discount, and available quantity.</p></div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div><label className="mb-1.5 block text-xs font-medium text-color_5">Base price (₹)</label><input required type="number" min="1" value={productForm.price} onChange={e => setProductForm({...productForm,price:e.target.value})} placeholder="1999" className="w-full rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-sm outline-none focus:border-color_6"/></div>
                  <div><label className="mb-1.5 block text-xs font-medium text-color_5">Stock quantity</label><input required type="number" min="0" value={productForm.stock} onChange={e => setProductForm({...productForm,stock:e.target.value})} placeholder="10" className="w-full rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-sm outline-none focus:border-color_6"/></div>
                  <div><label className="mb-1.5 block text-xs font-medium text-color_5">Discount (%)</label><input type="number" min="0" max="95" step="1" value={productForm.discount} onChange={e => setProductForm({...productForm,discount:e.target.value})} placeholder="0" className="w-full rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-sm outline-none focus:border-color_6"/><p className="mt-1.5 text-[11px] text-color_5">Enter 0–95. Sale price: <b className="text-color_4">{money(Math.round((Number(productForm.price) || 0) * (1 - (Math.min(95, Math.max(0, Number(productForm.discount) || 0)) / 100))))}</b></p></div>
                  <div className="flex items-end"><div className="w-full rounded-xl bg-color_3 px-4 py-3"><p className="text-[11px] text-color_5">Customer price</p><p className="mt-1 text-lg font-semibold">{money(Math.round((Number(productForm.price) || 0) * (1 - (Math.min(95, Math.max(0, Number(productForm.discount) || 0)) / 100))))}</p></div></div>
                </div>
              </section>
            </div>
            <div className="space-y-5">
              <section className="rounded-2xl border border-color_3 bg-color_2 p-5 shadow-sm">
                <h3 className="text-base font-semibold">Product images</h3><p className="mt-1 text-xs text-color_5">Add several image URLs to show different angles and details.</p>
                <div className="mt-4 flex aspect-[4/3] items-center justify-center overflow-hidden rounded-xl border border-color_3 bg-color_1">
                  {productForm.images.some(url => url.trim()) ? <img src={productForm.images[selectedProductImage] || productForm.images.find(url => url.trim()) || ''} alt="Product preview" className="h-full w-full object-contain"/> : <div className="px-6 text-center text-color_5"><Package size={32} className="mx-auto opacity-50"/><p className="mt-3 text-sm font-medium">Image preview</p><p className="mt-1 text-xs">Add your first image below</p></div>}
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {productForm.images.map((url,index) => <div key={index} className="relative aspect-square">
                    <button type="button" onClick={() => setSelectedProductImage(index)} className={'flex h-full w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed transition ' + (selectedProductImage === index ? 'border-color_6 bg-color_3' : 'border-color_3 bg-color_1 hover:border-color_5')}>
                      {url.trim() ? <img src={url} alt={'Product image ' + (index+1)} className="h-full w-full object-cover"/> : <Plus size={20} className="text-color_5"/>}
                    </button>
                    {url.trim() && <button type="button" onClick={() => {setProductForm(current => ({...current,images:current.images.filter((_,i)=>i!==index)}));setSelectedProductImage(0);}} className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-white shadow" aria-label={'Remove image ' + (index+1)}>×</button>}
                  </div>)}
                  {productForm.images.length < 8 && <button type="button" onClick={() => {setProductForm(current => ({...current,images:[...current.images,'']}));setSelectedProductImage(productForm.images.length);}} className="flex aspect-square items-center justify-center rounded-xl border-2 border-dashed border-color_3 bg-color_1 text-color_5 transition hover:border-color_6 hover:bg-color_3" aria-label="Add another product image"><Plus size={22}/></button>}
                </div>
                {productForm.images.map((url,index) => <div key={'url-'+index} className="mt-3">
                  <label className="mb-1 block text-xs font-medium text-color_5">Image {index+1} URL</label>
                  <div className="flex gap-2"><input value={url} onFocus={() => setSelectedProductImage(index)} onChange={event => setProductForm(current => ({...current,images:current.images.map((item,i)=>i===index?event.target.value:item),image:index===0?event.target.value:current.image}))} placeholder="https://example.com/product-image.jpg" className="min-w-0 flex-1 rounded-xl border border-color_3 bg-color_1 px-3 py-2.5 text-xs outline-none transition focus:border-color_6"/>{productForm.images.length>1 && <button type="button" onClick={() => setProductForm(current => ({...current,images:current.images.filter((_,i)=>i!==index)}))} className="rounded-lg border border-color_3 px-3 text-xs text-red-600" aria-label={'Remove image URL ' + (index+1)}>Remove</button>}</div>
                </div>)}
                <p className="mt-3 text-[11px] text-color_5">The first image is used as the main product photo. Add up to 8 images.</p>
              </section>
              <section className="rounded-2xl border border-color_3 bg-color_2 p-5 shadow-sm">
                <div className="flex items-start justify-between gap-3"><div><h3 className="text-base font-semibold">Category</h3><p className="mt-1 text-xs text-color_5">Choose where customers find this item.</p></div><button type="button" onClick={() => setShowCreateCategory(value => !value)} className="shrink-0 rounded-full border border-color_3 px-3 py-2 text-xs font-semibold text-color_4 transition hover:bg-color_3">{showCreateCategory ? 'Close' : '+ Create category'}</button></div>
                {showCreateCategory && <div className="mt-4 rounded-xl border border-color_3 bg-color_1 p-3"><label className="block text-xs font-medium text-color_5">New category name</label><div className="mt-2 flex gap-2"><input value={newCategoryName} onChange={event => setNewCategoryName(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); void createProductCategory(); } }} placeholder="e.g. Outdoor gear" className="min-w-0 flex-1 rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-sm outline-none focus:border-color_6"/><button type="button" disabled={categoryBusy || !newCategoryName.trim()} onClick={() => void createProductCategory()} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">{categoryBusy ? 'Saving…' : 'Create'}</button></div><p className="mt-2 text-[10px] text-color_5">Your new category is saved and becomes available for other products.</p></div>}
                <label className="mt-4 block text-xs font-medium text-color_5">Product category</label><select value={productForm.category} onChange={e => setProductForm({...productForm,category:e.target.value})} className="mt-1.5 w-full rounded-xl border border-color_3 bg-color_1 px-4 py-3 text-sm outline-none focus:border-color_6">{allProductCategories.map(c => <option key={c}>{c}</option>)}</select>
              </section>
              <div className="flex flex-col gap-3 sm:flex-row xl:flex-col">
                <button disabled={busy} form="product-create-form" className="flex flex-1 items-center justify-center gap-2 rounded-full bg-color_6 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:opacity-90 hover:shadow-md active:translate-y-0 disabled:opacity-50"><Check size={17}/>{busy ? 'Saving…' : editing ? 'Save changes' : 'Add product'}</button>
                {editing && <button type="button" onClick={() => {setEditing(null);setProductForm({name:'',description:'',category:'Footwear',price:'1999',discount:'0',stock:'10',image:''})}} className="rounded-full border border-color_3 px-5 py-3.5 text-sm font-semibold transition hover:bg-color_3">Cancel edit</button>}
              </div>
            </div>
          </form>}
          {productView === 'listed' && <div className="overflow-hidden rounded-2xl border border-color_3 bg-color_2 shadow-sm"><div className="flex items-center justify-between border-b border-color_3 p-5"><div><p className="font-semibold">Your storefront</p><p className="mt-1 text-xs text-color_5">{products.length} products · customer preview</p></div><Link href="/ecommerce" className="text-xs font-semibold text-color_6 hover:underline">View public shop</Link></div><div className="flex flex-wrap gap-2 border-b border-color_3 p-4">{['All', ...allProductCategories.filter(category => products.some(product => product.category === category))].map(category => <button type="button" key={category} onClick={() => setCategoryFilter(category)} className={'rounded-full border px-3 py-1.5 text-xs font-medium transition ' + (categoryFilter === category ? 'border-color_6 bg-color_6 text-white' : 'border-color_3 text-color_5 hover:bg-color_3')}>{category}<span className="ml-1.5 opacity-70">{category === 'All' ? products.length : products.filter(product => product.category === category).length}</span></button>)}</div><div className="grid max-h-[min(68vh,760px)] gap-4 overflow-y-auto overscroll-contain p-4 sm:grid-cols-2 xl:grid-cols-2">{productsLoading ? Array.from({ length: 4 }, (_, index) => <div key={'listed-product-skeleton-' + index} aria-hidden="true" className="flex animate-pulse gap-3 rounded-2xl border border-color_3 p-3"><div className="h-28 w-28 rounded-xl bg-color_2"/><div className="flex-1 space-y-3 pt-2"><div className="h-4 w-3/4 rounded bg-color_2"/><div className="h-3 w-1/2 rounded bg-color_2"/><div className="h-7 w-full rounded bg-color_2"/></div></div>) : listedProducts.map(product => <article key={product.id} className="overflow-hidden rounded-2xl border border-color_3 bg-color_1/70 transition hover:border-color_6/50"><div className="grid grid-cols-[112px_minmax(0,1fr)] gap-3 p-3"><button type="button" onClick={() => { setPreviewAdminProductId(product.id); setPreviewAdminImageIndex(0); }} className="overflow-hidden rounded-xl bg-color_3 text-left" aria-label={"Preview " + product.name}><ProductArt product={product} square/></button><div className="min-w-0"><div className="flex items-start justify-between gap-2"><div className="min-w-0"><button type="button" onClick={() => { setPreviewAdminProductId(product.id); setPreviewAdminImageIndex(0); }} className="block max-w-full truncate text-left text-sm font-semibold hover:text-color_6">{product.name}</button><p className="mt-1 text-[11px] text-color_5">{product.category} · {money(salePrice(product))}</p></div>{!product.active && <span className="rounded-full bg-color_3 px-2 py-1 text-[9px] text-color_5">Hidden</span>}</div><div className="mt-3 flex items-center justify-between gap-2"><span className="text-[11px] text-color_5">Stock</span><div className="flex items-center gap-1"><button type="button" onClick={() => void changeProductStock(product,-1)} disabled={product.stock <= 0} className="rounded-md border border-color_3 p-1.5 disabled:opacity-30" aria-label={'Decrease ' + product.name + ' stock'}><Minus size={13}/></button><input aria-label={'Set ' + product.name + ' stock'} type="number" min="0" max="99999" value={product.stock} onChange={event => setProducts(current => current.map(item => item.id === product.id ? { ...item, stock: Math.max(0, Number(event.target.value) || 0) } : item))} onBlur={event => void setProductStock(product, Number(event.target.value))} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} className="w-14 rounded-md border border-color_3 bg-color_1 px-1 py-1 text-center text-xs font-semibold tabular-nums outline-none focus:border-color_6"/><button type="button" onClick={() => void changeProductStock(product,1)} className="rounded-md border border-color_3 p-1.5" aria-label={'Increase ' + product.name + ' stock'}><Plus size={13}/></button></div></div></div></div><div className="flex items-center justify-between border-t border-color_3 px-3 py-2"><button type="button" onClick={() => setSelectedAdminProductId(current => current === product.id ? null : product.id)} className="text-xs font-medium text-color_5 hover:text-color_4">{selectedAdminProductId === product.id ? 'Hide details' : 'More details'}</button><div className="flex items-center gap-1"><button type="button" onClick={() => startEdit(product)} className="rounded-lg border border-color_3 p-2 text-color_5 hover:bg-color_3 hover:text-color_4" aria-label={'Edit ' + product.name}><Pencil size={14}/></button><button type="button" onClick={() => void toggleProduct(product)} className="rounded-lg border border-color_3 p-2 text-color_5 hover:bg-color_3 hover:text-color_4" aria-label={product.active ? 'Hide product' : 'Publish product'}>{product.active ? <EyeOff size={14}/> : <Eye size={14}/>}</button><button type="button" onClick={() => void deleteProduct(product)} className="rounded-lg border border-red-200 p-2 text-red-600 hover:bg-red-50" aria-label={'Delete ' + product.name}><Trash2 size={14}/></button></div></div>{selectedAdminProductId === product.id && <div className="border-t border-color_3 bg-color_2/70 px-4 py-3"><p className="text-xs leading-5 text-color_5">{product.description}</p><div className="mt-2 flex flex-wrap gap-2 text-[10px] text-color_5"><span>{product.stock === 0 ? 'Out of stock' : product.stock <= 5 ? 'Low stock' : 'In stock'}</span>{discountPercent(product)>0 && <span>· {discountPercent(product)}% discount</span>}<span>· {product.images?.length || (product.image ? 1 : 0)} images</span></div></div>}</article>)}</div></div>}
        </div>
  );
}
