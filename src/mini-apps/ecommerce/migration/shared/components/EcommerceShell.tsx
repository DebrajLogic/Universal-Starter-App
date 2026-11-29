import type { ReactNode } from "react";
import Link from "next/link";
import { auth } from "@/MainApp/server";
import { EcommerceHeader } from "./EcommerceHeader";
import type { EcommerceCrumb } from "../lib/breadcrumbs";
import { EcommerceBreadcrumbs } from "./EcommerceBreadcrumbs";

export type { EcommerceCrumb } from "../lib/breadcrumbs";


export async function EcommerceShell({ children, breadcrumbs, slug = [], activeTitle }: { children: ReactNode; breadcrumbs?: EcommerceCrumb[]; slug?: string[]; activeTitle?: string }) {
  const user = await auth.getCurrentUser();
  const resolvedBreadcrumbs = breadcrumbs;
  return <div className="min-h-[60vh]">
    <header className="border-b border-color_3 bg-color_1">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/ecommerce" className="font-serif text-2xl font-semibold tracking-tight">ShopCraft<span className="text-color_6">.</span></Link>
        <nav aria-label="Store navigation" className="flex flex-wrap items-center gap-4 text-sm">
          <Link href="/ecommerce" className="text-color_5 hover:text-color_4">Shop</Link>
          <EcommerceHeader user={user ? { name: user.name, email: user.email, role: user.role } : null} />
        </nav>
      </div>
    </header>
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{resolvedBreadcrumbs ? <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-color_5">{resolvedBreadcrumbs.map((crumb, index) => <span key={crumb.label + index} className="inline-flex items-center gap-2">{index > 0 && <span aria-hidden="true">›</span>}{crumb.href ? <Link href={crumb.href} className="transition hover:text-color_4 hover:underline">{crumb.label}</Link> : <span aria-current="page" className="font-semibold text-color_4">{crumb.label}</span>}</span>)}</nav> : <EcommerceBreadcrumbs slug={slug} activeTitle={activeTitle} />}{children}</main>
    <footer className="mt-12 border-t border-color_3">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-color_5 sm:px-6 lg:px-8">
        <span>ShopCraft · Everyday objects, chosen well.</span>
        <div className="flex gap-4"><Link href="/ecommerce">Continue shopping</Link><Link href="/ecommerce/orders">Order history</Link></div>
      </div>
    </footer>
  </div>;
}
