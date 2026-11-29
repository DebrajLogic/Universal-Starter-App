import type { ReactNode } from "react";
import Link from "next/link";
import { auth } from "@/MainApp/server";

export async function EcommerceShell({ children }: { children: ReactNode }) {
  const user = await auth.getCurrentUser();
  const isAdmin = Boolean(user && auth.hasAccess(user.role, "admin"));
  return <div className="min-h-[60vh]">
    <header className="border-b border-color_3 bg-color_1">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
        <Link href="/ecommerce" className="font-serif text-2xl font-semibold tracking-tight">ShopCraft<span className="text-color_6">.</span></Link>
        <nav aria-label="Store navigation" className="flex flex-wrap items-center gap-4 text-sm">
          <Link href="/ecommerce" className="text-color_5 hover:text-color_4">Shop</Link>
          <Link href="/ecommerce/cart" className="text-color_5 hover:text-color_4">Bag</Link>
          {user ? <Link href="/ecommerce/dashboard" className="text-color_5 hover:text-color_4">My account</Link> : <Link href="/login?next=%2Fecommerce%2Fdashboard" className="text-color_5 hover:text-color_4">Sign in</Link>}
          {isAdmin && <Link href="/ecommerce/admin" className="rounded-full border border-color_3 px-3 py-1.5 text-xs font-semibold hover:bg-color_2">Admin</Link>}
        </nav>
      </div>
    </header>
    <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    <footer className="mt-12 border-t border-color_3">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-xs text-color_5 sm:px-6 lg:px-8">
        <span>ShopCraft · Everyday objects, chosen well.</span>
        <div className="flex gap-4"><Link href="/ecommerce">Continue shopping</Link><Link href="/ecommerce/orders">Order history</Link></div>
      </div>
    </footer>
  </div>;
}
