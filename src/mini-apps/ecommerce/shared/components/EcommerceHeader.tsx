'use client';

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, UserRound, ChevronDown } from "lucide-react";
import { auth } from "@/MainApp";
import { useEcommerceCart } from "./EcommerceStateProvider";

type HeaderUser = { name: string; email: string; role: "user" | "admin" | "super_admin" };

/**
 * COMPONENT INSPECTOR: Keep data-inspector-name descriptive and specific.
 * Do not rename this React function to change the Inspector label.
 */
export function EcommerceHeader({ user }: { user: HeaderUser | null }) {
  const router = useRouter();
  const { cartCount } = useEcommerceCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";
  const isSuperAdmin = user?.role === "super_admin";
  const roleLabel = isSuperAdmin ? "Super Admin" : isAdmin ? "Store Admin" : "Customer";
  const roleStyle = isSuperAdmin
    ? "border-violet-500/50 bg-violet-500/10 text-violet-700 dark:text-violet-300"
    : isAdmin
      ? "border-blue-500/50 bg-blue-500/10 text-blue-700 dark:text-blue-300"
      : "border-color_3 bg-color_2 text-color_5";
  const avatarStyle = isSuperAdmin
    ? "ring-2 ring-violet-500 ring-offset-2 ring-offset-color_1"
    : isAdmin
      ? "ring-2 ring-blue-500 ring-offset-2 ring-offset-color_1"
      : "ring-1 ring-color_3";
  const initials = (user?.name || user?.email || "Account")
    .trim().split(/\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase();

  async function signOut() {
    setSigningOut(true);
    try {
      await auth.signOut();
      setMenuOpen(false);
      window.dispatchEvent(new Event("usa-auth-change"));
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return <div data-inspector-name="Store Account Header" data-component="EcommerceHeader" data-source="src/mini-apps/ecommerce/shared/components/EcommerceHeader.tsx" className="flex items-center gap-2 sm:gap-3">
    <Link href="/ecommerce/cart" aria-label={cartCount ? `Shopping bag, ${cartCount} items` : "Shopping bag"} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-color_3 text-color_4 transition hover:bg-color_2">
      <ShoppingBag size={18}/>
      {cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-color_6 px-1 text-[10px] font-bold text-white">{cartCount > 99 ? "99+" : cartCount}</span>}
    </Link>
    <div className="relative">
      <button type="button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} aria-label="Open account menu" className="inline-flex items-center gap-2 rounded-full border border-color_3 py-1.5 pl-1.5 pr-2.5 text-sm transition hover:bg-color_2">
        <span className={"flex h-7 w-7 items-center justify-center rounded-full bg-color_3 text-xs font-bold text-color_4 " + avatarStyle}>{user ? initials : <UserRound size={15}/>}</span>
        <span className="hidden max-w-28 truncate sm:inline">{user ? user.name.split(" ")[0] : "Account"}</span>
        <ChevronDown size={14} className="text-color_5"/>
      </button>
      {menuOpen && <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-color_3 bg-color_1 p-2 shadow-xl">
        {user ? <>
          <div className="border-b border-color_3 px-3 py-2.5">
            <div className="flex items-center gap-2">
              <span className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-color_3 text-xs font-bold " + avatarStyle}>{initials}</span>
              <div className="min-w-0"><p className="truncate text-sm font-semibold text-color_4">{user.name}</p><p className="truncate text-xs text-color_5">{user.email}</p></div>
            </div>
            <span className={"mt-3 inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide " + roleStyle}>{roleLabel}</span>
          </div>
          <Link onClick={() => setMenuOpen(false)} href="/ecommerce/dashboard" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">My account</Link>
          <Link onClick={() => setMenuOpen(false)} href="/ecommerce/orders" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">My orders</Link>
          {isAdmin && <Link onClick={() => setMenuOpen(false)} href="/ecommerce/admin" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">Admin studio</Link>}
          {isAdmin && <Link onClick={() => setMenuOpen(false)} href="/ecommerce/admin/lab?tab=overview" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">Dashboard Lab</Link>}
          <button type="button" disabled={signingOut} onClick={() => void signOut()} className="mt-1 w-full rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-500/10 disabled:opacity-50">{signingOut ? "Signing out…" : "Sign out"}</button>
        </> : <>
          <Link onClick={() => setMenuOpen(false)} href="/login?next=%2Fecommerce" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">Sign in</Link>
          <Link onClick={() => setMenuOpen(false)} href="/register?next=%2Fecommerce" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">Create account</Link>
        </>}
      </div>}
    </div>
  </div>;
}
