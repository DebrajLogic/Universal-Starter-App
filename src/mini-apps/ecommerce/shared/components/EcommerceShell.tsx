import type { ReactNode } from "react";
import Link from "next/link";
import { auth } from "@/MainApp/server";
import { EcommerceHeader } from "./EcommerceHeader";
import { EcommerceBreadcrumbs } from "./EcommerceBreadcrumbs";
import { ThemeToggleButton } from "@/shared/ui/ThemeToggleButton";
import type { EcommerceCrumb } from "../lib/breadcrumbs";

export type { EcommerceCrumb } from "../lib/breadcrumbs";


export async function EcommerceShell({ children, breadcrumbs, slug = [], activeTitle, showDashboardFooter = false }: { children: ReactNode; breadcrumbs?: EcommerceCrumb[]; slug?: string[]; activeTitle?: string; showDashboardFooter?: boolean }) {
  const user = await auth.getCurrentUser();
  const isDashboardView = activeTitle === "Admin dashboard" || slug.some((part) => ["dashboard", "orders", "admin"].includes(part));
  const dashboardChrome = showDashboardFooter && isDashboardView;
  return <div className={dashboardChrome ? "flex h-dvh min-h-0 flex-col overflow-hidden" : "min-h-[60vh]"}>
    <header data-mini-app-header="true" className="border-b border-color_3 bg-color_1">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <Link href="/ecommerce" className="font-serif text-2xl font-semibold tracking-tight">ShopCraft<span className="text-color_6">.</span></Link>
          <ThemeToggleButton />
        </div>
        <nav aria-label="Store navigation" className="flex flex-wrap items-center gap-4 text-sm">
          <Link href="/ecommerce" className="text-color_5 hover:text-color_4">Shop</Link>
          <EcommerceHeader user={user ? { name: user.name, email: user.email, role: user.role } : null} />
        </nav>
      </div>
    </header>
    <main className={dashboardChrome ? "mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col overflow-hidden px-4 py-4 sm:px-6 lg:px-8" : "mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8"}><EcommerceBreadcrumbs slug={slug} activeTitle={activeTitle} breadcrumbs={breadcrumbs} />{dashboardChrome ? <div className="min-h-0 flex-1">{children}</div> : children}</main>
    {(!isDashboardView || dashboardChrome) && <footer data-mini-app-footer="true" className={(dashboardChrome ? "shrink-0 " : "mt-12 ") + "border-t border-color_3"}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-color_5 sm:px-6 lg:px-8">
        <span>ShopCraft · Everyday objects, chosen well.</span>
        <div className="flex gap-4"><Link href="/ecommerce">Continue shopping</Link><Link href="/ecommerce/orders">Order history</Link></div>
      </div>
    </footer>}
  </div>;
}
