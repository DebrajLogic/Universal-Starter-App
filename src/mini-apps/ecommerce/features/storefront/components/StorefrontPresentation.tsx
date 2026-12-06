'use client';

// ============================================================================
// STOREFRONT SCREEN
// Owns the customer-facing store landing page and catalog presentation.
// State and data actions are supplied by the mini-app controller for now.
// ============================================================================
import Link from 'next/link';
import { ArrowRight, Plus, Search, Star } from 'lucide-react';
import type { Dispatch, SetStateAction } from 'react';
import type { Product, Review } from '../../../shared/types';
import { money, salePrice, discountPercent } from '../../../shared/lib/formatters';
import { ProductArt } from '../../../shared/components/ProductArt';

type BestSeller = { product: Product; units: number };

type StorefrontProps = {
  newArrivals: Product[];
  bestSellers: BestSeller[];
  reviews: Review[];
  query: string;
  setQuery: Dispatch<SetStateAction<string>>;
  sort: string;
  setSort: Dispatch<SetStateAction<string>>;
  categories: string[];
  category: string;
  setCategory: Dispatch<SetStateAction<string>>;
  activeProducts: Product[];
  purchasedProductIds: Set<string>;
  addToCart: (product: Product) => void;
  productsLoading?: boolean;
  ordersLoading?: boolean;
};

export function StorefrontPresentation({
  newArrivals, bestSellers, reviews, query, setQuery, sort, setSort,
  categories, category, setCategory, activeProducts, purchasedProductIds, addToCart,
  productsLoading = false,
  ordersLoading = false,
}: StorefrontProps) {
  return (
    <>
          <section className="relative overflow-hidden rounded-[2rem] border border-color_3 bg-color_2 px-7 py-14 text-color_4 shadow-sm sm:px-14 sm:py-20">
            <div className="relative z-10 max-w-xl">
              <p className="text-xs font-bold uppercase tracking-[0.28em] text-color_5">The everyday edit / 2026</p>
              <h1 className="mt-5 font-serif text-5xl leading-[1.05] tracking-tight sm:text-7xl">Good things.<br/><i>Made to last.</i></h1>
              <p className="mt-5 max-w-md text-sm leading-6 text-color_5">Thoughtful essentials for the way you live, work, and move. Find your next everyday favourite.</p>
              <a href="#shop" className="mt-8 inline-flex items-center gap-3 rounded-full bg-stone-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition duration-200 hover:-translate-y-0.5 hover:bg-stone-700 hover:shadow-md active:translate-y-0 dark:bg-color_6 dark:hover:bg-color_6">Explore the collection <ArrowRight size={16}/></a>
            </div>
            <div className="pointer-events-none absolute -right-8 -top-10 hidden h-[440px] w-[440px] rounded-full border border-color_3/70 lg:block"/>
            <div className="pointer-events-none absolute right-16 top-12 hidden h-[310px] w-[310px] rounded-full border border-color_3/70 lg:block"/>
            <div className="pointer-events-none absolute bottom-0 right-20 hidden h-72 w-56 rotate-12 rounded-t-full bg-gradient-to-br from-color_7/50 to-color_6/20 opacity-70 lg:block"/>
          </section>
          {newArrivals.length > 0 && <section className="pt-16"><div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Just added</p><h2 className="mt-2 font-serif text-4xl">New arrivals</h2><p className="mt-2 text-sm text-color_5">Fresh from the latest collection.</p></div><div className="mt-7 flex snap-x snap-mandatory gap-5 overflow-x-auto pb-4">{newArrivals.map(product => <article key={product.id} className="w-64 shrink-0 snap-start sm:w-72"><Link href={'/ecommerce/product/' + product.id} className="group block overflow-hidden rounded-2xl"><div className="transition duration-500 group-hover:scale-[1.02]"><ProductArt product={product}/></div></Link><div className="flex items-start justify-between gap-3 pt-4"><div className="min-w-0">{purchasedProductIds.has(product.id) && <span className="mb-1 inline-flex rounded-full bg-color_3 px-2 py-0.5 text-[10px] font-medium text-color_5">Purchased before</span>}<p className="text-[10px] font-bold uppercase tracking-[0.2em] text-color_5">{product.category}</p><Link href={'/ecommerce/product/' + product.id} className="mt-1 block truncate font-medium hover:underline">{product.name}</Link><p className="mt-1 text-sm text-color_5">{money(salePrice(product))}</p></div><button onClick={() => addToCart(product)} disabled={product.stock < 1} className="rounded-full border border-color_3 p-3 transition hover:bg-color_6 hover:text-white disabled:opacity-40" aria-label={'Add ' + product.name + ' to bag'}><Plus size={17}/></button></div></article>)}</div></section>}
          {(ordersLoading || bestSellers.length > 0) && <section className="pt-16"><div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Loved by customers</p><h2 className="mt-2 font-serif text-4xl">Best sellers</h2><p className="mt-2 text-sm text-color_5">Ranked by delivered orders.</p></div><div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{ordersLoading ? Array.from({ length: 3 }, (_, index) => <div key={'bestseller-skeleton-' + index} aria-hidden="true" className="animate-pulse"><div className="aspect-[4/5] rounded-2xl bg-color_2"/><div className="mt-4 h-3 w-1/3 rounded bg-color_2"/><div className="mt-2 h-4 w-2/3 rounded bg-color_2"/></div>) : bestSellers.slice(0,3).map(({product,units},index) => <article key={product.id} className="group"><Link href={'/ecommerce/product/'+product.id} className="block overflow-hidden rounded-2xl"><div className="relative transition duration-500 group-hover:scale-[1.02]"><ProductArt product={product}/><span className="absolute left-3 top-3 rounded-full bg-emerald-700 px-3 py-1 text-[10px] font-semibold text-white">#{index+1} bestseller</span></div></Link><div className="flex items-start justify-between gap-3 pt-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-color_5">{product.category} · {units} sold</p><Link href={'/ecommerce/product/'+product.id} className="mt-1 block font-medium hover:underline">{product.name}</Link><p className="mt-1 text-sm text-color_5">{money(salePrice(product))}</p></div><button onClick={() => addToCart(product)} disabled={product.stock<1} className="rounded-full border border-color_3 p-3 transition hover:bg-color_6 hover:text-white disabled:opacity-40" aria-label={'Add '+product.name+' to bag'}><Plus size={17}/></button></div></article>)}</div></section>}
          <section id="shop" className="pt-16">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div><p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Curated for you</p><h2 className="mt-2 font-serif text-4xl">The collection</h2></div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="flex items-center gap-2 rounded-full border border-color_3 bg-color_2 px-4 py-2.5"><Search size={16} className="text-color_5"/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search products..." className="w-48 bg-transparent text-sm outline-none"/></label>
                <select value={sort} onChange={e => setSort(e.target.value)} className="rounded-full border border-color_3 bg-color_2 px-4 py-2.5 text-sm outline-none"><option value="featured">Featured first</option><option value="newest">Newest</option><option value="price-low">Price: low to high</option><option value="price-high">Price: high to low</option></select>
              </div>
            </div>
            <div className="mt-7 flex flex-wrap gap-2">{categories.map(c => <button key={c} onClick={() => setCategory(c)} className={'rounded-full px-4 py-2 text-xs font-semibold transition ' + (category === c ? 'bg-color_6 text-white' : 'border border-color_3 bg-color_2 text-color_5 hover:border-color_6')}>{c}</button>)}</div>
            <div className="mt-7 grid gap-x-5 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
              {productsLoading ? Array.from({ length: 6 }, (_, index) => (
                <div key={'product-skeleton-' + index} aria-hidden="true" className="animate-pulse">
                  <div className="aspect-[4/5] rounded-2xl bg-color_2" />
                  <div className="mt-4 h-3 w-1/4 rounded bg-color_2" />
                  <div className="mt-2 h-4 w-3/4 rounded bg-color_2" />
                  <div className="mt-3 h-4 w-1/3 rounded bg-color_2" />
                </div>
              )) : activeProducts.map(product => <article key={product.id} className="group">
                <Link href={'/ecommerce/product/' + product.id} className="block overflow-hidden rounded-2xl"><div className="transition duration-500 group-hover:scale-[1.02]"><ProductArt product={product}/></div></Link>
                <div className="flex items-start justify-between gap-3 pt-4"><div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-color_5">{product.category}</p>{purchasedProductIds.has(product.id) && <span className="mt-1 inline-flex rounded-full bg-color_3 px-2 py-0.5 text-[10px] font-medium text-color_5">Purchased before</span>}<Link href={'/ecommerce/product/' + product.id} className="mt-1 block font-medium hover:underline">{product.name}</Link>{(() => { const visibleReviews = reviews.filter(review => review.product_id === product.id && review.visible !== false); const average = visibleReviews.length ? visibleReviews.reduce((sum, review) => sum + review.rating, 0) / visibleReviews.length : 0; return visibleReviews.length ? <div className="mt-1 flex items-center gap-1.5"><Star size={12} className="fill-amber-400 text-amber-500"/><span className="text-xs font-semibold">{average.toFixed(1)}</span><span className="text-[11px] text-color_5">({visibleReviews.length})</span></div> : <p className="mt-1 text-[11px] text-color_5">No reviews yet</p>; })()}<p className="mt-1 text-sm text-color_5">{money(salePrice(product))} {discountPercent(product) > 0 && <><del className="ml-1 text-xs text-color_5">{money(product.compare_at_price || product.price)}</del><span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">{discountPercent(product)}% OFF</span></>}</p></div><button onClick={() => addToCart(product)} disabled={product.stock < 1} className="rounded-full border border-color_3 p-3 transition hover:bg-color_6 hover:text-white disabled:opacity-40" aria-label={'Add ' + product.name + ' to bag'}><Plus size={17}/></button></div>
                <p className="mt-2 text-xs text-color_5">{product.stock > 0 ? (product.stock < 5 ? 'Only ' + product.stock + ' left' : 'In stock') : 'Sold out'}</p>
              </article>)}
            </div>
            {!productsLoading && activeProducts.length === 0 && <div className="py-20 text-center text-sm text-color_5">No products match that search. Try another term.</div>}
          </section>
        </>
  );
}
