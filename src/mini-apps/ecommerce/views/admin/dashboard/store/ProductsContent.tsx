import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import { DashboardLabProductsManager } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabProductsManager";
import { DashboardLabBulkProducts } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabBulkProducts";
import { DashboardLabCategoriesManager } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabCategoriesManager";
import { DataTable, EmptyState, ProductThumb } from "./parts";

export function Products({ data, activeSubTab }: { data: DashboardLabData; activeSubTab?: string }) {
  return (activeSubTab === "products-bulk" ? (
    <DashboardLabBulkProducts />
  ) : activeSubTab === "products-list" || activeSubTab === "products-add" ? (
    <DashboardLabProductsManager
      key={activeSubTab}
      initialProducts={data.products}
      initialMode={activeSubTab === "products-add" ? "add" : "list"}
    />
  ) : activeSubTab === "products-categories" ? (
    <DashboardLabCategoriesManager categories={data.categories} products={data.products} />
  ) : (
    <section data-component-id="SA-PRODUCTS-INVENTORY" className="space-y-4">
      <div><h2 className="text-lg font-bold">Inventory</h2><p className="mt-1 text-sm text-color_5">Stock levels across your product catalog.</p></div>
      {data.products.length ? <DataTable><thead className="bg-color_2 text-[10px] uppercase tracking-wide text-color_5"><tr><th className="px-3 py-3">Product</th><th className="px-3 py-3">Category</th><th className="px-3 py-3">Stock</th><th className="px-3 py-3">Stock status</th><th className="px-3 py-3">Visibility</th></tr></thead><tbody>{[...data.products].sort((a,b)=>a.stock-b.stock).map(product=><tr key={product.id} data-component-id="SA-INVENTORY-ROW" className="border-t border-color_3"><td className="px-3 py-3"><div className="flex items-center gap-2"><ProductThumb name={product.name} image={product.image}/><span className="font-semibold">{product.name}</span></div></td><td className="px-3 py-3 text-color_5">{product.category}</td><td className="px-3 py-3 font-semibold">{product.stock}</td><td className="px-3 py-3"><span className={"rounded-full px-2 py-1 text-[10px] font-semibold "+(product.stock===0?"bg-red-500/10 text-red-600":product.stock<=5?"bg-amber-500/10 text-amber-600":"bg-emerald-500/10 text-emerald-600")}>{product.stock===0?"Out of stock":product.stock<=5?"Low stock":"In stock"}</span></td><td className="px-3 py-3 text-color_5">{product.active?"Active":"Hidden"}</td></tr>)}</tbody></DataTable> : <EmptyState label="No products found in the catalog." />}
    </section>
  ));
}


// ============================================================================
// ACCOUNT VIEW
// Renders account overview, orders, notifications, and settings.
// State and server actions stay in the parent dashboard controller.
// ============================================================================
