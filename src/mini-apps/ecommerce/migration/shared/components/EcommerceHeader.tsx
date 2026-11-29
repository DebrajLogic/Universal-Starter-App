'use client';

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ShoppingBag, UserRound, ChevronDown } from "lucide-react";
import { auth } from "@/MainApp";

type HeaderUser = { name: string; email: string; role: "public" | "user" | "admin" };

export function EcommerceHeader({ user, initialCartCount }: { user: HeaderUser | null; initialCartCount: number }) {
  const router = useRouter();
  const [cartCount, setCartCount] = useState(initialCartCount);
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const isAdmin = user?.role === "admin";
  const initials = (user?.name || user?.email || "Account")
    .trim().split(/\\s+/).slice(0, 2).map(part => part[0] || "").join("").toUpperCase();

  useEffect(() => {
    const updateCart = (event: Event) => {
      const count = (event as CustomEvent<{ count?: number }>).detail?.count;
      if (typeof count === "number" && Number.isFinite(count)) setCartCount(Math.max(0, count));
    };
    window.addEventListener("ecommerce-cart-change", updateCart);
    return () => window.removeEventListener("ecommerce-cart-change", updateCart);
  }, []);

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

  return <div className="flex items-center gap-2 sm:gap-3">
    <Link href="/ecommerce/cart" aria-label={cartCount ? `Shopping bag, ${cartCount} items` : "Shopping bag"} className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-color_3 text-color_4 transition hover:bg-color_2">
      <ShoppingBag size={18}/>
      {cartCount > 0 && <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-color_6 px-1 text-[10px] font-bold text-white">{cartCount > 99 ? "99+" : cartCount}</span>}
    </Link>
    <div className="relative">
      <button type="button" onClick={() => setMenuOpen(open => !open)} aria-expanded={menuOpen} aria-label="Open account menu" className="inline-flex items-center gap-2 rounded-full border border-color_3 py-1.5 pl-1.5 pr-2.5 text-sm transition hover:bg-color_2">
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-color_3 text-xs font-bold text-color_4">{user ? initials : <UserRound size={15}/>}</span>
        <span className="hidden max-w-28 truncate sm:inline">{user ? user.name.split(" ")[0] : "Account"}</span>
        <ChevronDown size={14} className="text-color_5"/>
      </button>
      {menuOpen && <div className="absolute right-0 top-12 z-50 w-60 overflow-hidden rounded-2xl border border-color_3 bg-color_1 p-2 shadow-xl">
        {user ? <>
          <div className="border-b border-color_3 px-3 py-2.5"><p className="truncate text-sm font-semibold text-color_4">{user.name}</p><p className="truncate text-xs text-color_5">{user.email}</p><p className="mt-1 text-[10px] font-semibold uppercase tracking-wider text-color_5">{isAdmin ? "Store admin" : "Customer"}</p></div>
          <Link onClick={() => setMenuOpen(false)} href="/ecommerce/dashboard" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">My account</Link>
          <Link onClick={() => setMenuOpen(false)} href="/ecommerce/orders" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">My orders</Link>
          {isAdmin && <Link onClick={() => setMenuOpen(false)} href="/ecommerce/admin" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">Admin studio</Link>}
          <button type="button" disabled={signingOut} onClick={() => void signOut()} className="mt-1 w-full rounded-lg px-3 py-2.5 text-left text-sm text-red-600 hover:bg-red-500/10 disabled:opacity-50">{signingOut ? "Signing out…" : "Sign out"}</button>
        </> : <>
          <Link onClick={() => setMenuOpen(false)} href="/login?next=%2Fecommerce" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">Sign in</Link>
          <Link onClick={() => setMenuOpen(false)} href="/register?next=%2Fecommerce" className="block rounded-lg px-3 py-2.5 text-sm hover:bg-color_2">Create account</Link>
        </>}
      </div>}
    </div>
  </div>;
}
