import Link from "next/link";
import { BarChart3, LayoutDashboard, MessageSquare, Package, ShoppingBag } from "lucide-react";
import { getAdminProducts } from "../../features/products/products.queries";
import { getAdminOrders } from "../../features/orders/orders.queries";
import { getStoreAnalytics } from "../../features/analytics/analytics.queries";
import { EcommerceShell } from "../../shared/components/EcommerceShell";
import { money } from "../../shared/lib/formatters";

const ADMIN_NAV = [
  { href: "/ecommerce/admin/products", label: "Products", icon: Package },
  { href: "/ecommerce/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/ecommerce/admin/reviews", label: "Reviews", icon: MessageSquare },
  { href: "/ecommerce/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export async function AdminDashboardView({ slug = [] }: { slug?: string[] }) {
  const [products, orders, analytics] = await Promise.all([
    getAdminProducts(),
    getAdminOrders(),
    getStoreAnalytics(),
  ]);
  return (
    <EcommerceShell slug={slug} activeTitle="Admin dashboard">
      <section className="py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Store management</p>
            <h1 className="mt-2 font-serif text-5xl">Admin dashboard</h1>
            <p className="mt-2 text-sm text-color_5">Manage your catalog, orders, reviews, and store performance.</p>
          </div>
          <span className="rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-800">Store admin</span>
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl bg-color_2 p-5">
            <Package className="text-color_5" />
            <p className="mt-4 text-3xl font-semibold">{products.length}</p>
            <p className="text-xs text-color_5">Products</p>
          </div>
          <div className="rounded-2xl bg-color_2 p-5">
            <ShoppingBag className="text-color_5" />
            <p className="mt-4 text-3xl font-semibold">{orders.length}</p>
            <p className="text-xs text-color_5">Orders</p>
          </div>
          <div className="rounded-2xl bg-color_2 p-5">
            <span className="text-xl font-semibold">₹</span>
            <p className="mt-4 text-3xl font-semibold">{money(analytics.deliveredRevenue)}</p>
            <p className="text-xs text-color_5">Total sales · delivered</p>
          </div>
        </div>

        <div className="mt-8 grid gap-6 lg:grid-cols-[230px_minmax(0,1fr)]">
          <aside className="h-fit rounded-2xl border border-color_3 bg-color_2 p-3 shadow-sm">
            <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-[0.2em] text-color_5">Workspace</p>
            <nav className="space-y-1">
              {ADMIN_NAV.map(({ href, label, icon: Icon }) => (
                <Link key={href} href={href} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-color_5 transition hover:bg-color_3 hover:text-color_4">
                  <Icon size={17} /> {label}
                </Link>
              ))}
            </nav>
            <div className="mt-4 border-t border-color_3 px-3 pt-3">
              <Link href="/ecommerce/dashboard" className="flex items-center gap-2 text-xs text-color_5 hover:text-color_4">
                <LayoutDashboard size={14} /> My account
              </Link>
            </div>
          </aside>

          <div className="min-w-0 rounded-2xl border border-color_3 bg-color_1 p-6">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-color_5">Workspace overview</p>
            <h2 className="mt-2 font-serif text-3xl">Your store at a glance</h2>
            <p className="mt-2 text-sm text-color_5">Pick a section from the left to manage your store.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {ADMIN_NAV.map(({ href, label }) => (
                <Link key={href} href={href} className="rounded-xl border border-color_3 px-4 py-3 text-sm font-semibold text-color_4 transition hover:bg-color_2">
                  Open {label.toLowerCase()} →
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>
    </EcommerceShell>
  );
}
