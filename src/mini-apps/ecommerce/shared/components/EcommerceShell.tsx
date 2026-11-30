import type { ReactNode } from "react";
import Link from "next/link";
import { auth } from "@/MainApp/server";
import { Header } from "@/shared/layout/Header";
import { Footer } from "@/shared/layout/Footer";
import { EcommerceHeader } from "./EcommerceHeader";
import { EcommerceBreadcrumbs } from "./EcommerceBreadcrumbs";
import type { EcommerceCrumb } from "../lib/breadcrumbs";

export type { EcommerceCrumb } from "../lib/breadcrumbs";

export async function EcommerceShell({
  children,
  breadcrumbs,
  slug = [],
  activeTitle,
  showDashboardFooter = false,
}: {
  children: ReactNode;
  breadcrumbs?: EcommerceCrumb[];
  slug?: string[];
  activeTitle?: string;
  showDashboardFooter?: boolean;
}) {
  const user = await auth.getCurrentUser();
  const isDashboardView = activeTitle === "Admin dashboard" || slug.some((part) => ["dashboard", "orders", "admin"].includes(part));
  const dashboardChrome = showDashboardFooter && isDashboardView;

  return (
    <div className={dashboardChrome ? "flex h-dvh min-h-0 flex-col overflow-hidden" : "min-h-[60vh]"}>
      <Header
        brandName="ShopCraft"
        brandHref="/ecommerce"
        navItems={[{ label: "Shop", href: "/ecommerce" }]}
        rightSlot={<EcommerceHeader user={user ? { name: user.name, email: user.email, role: user.role } : null} />}
      />
      <main className={dashboardChrome
        ? "mx-auto flex w-full max-w-7xl min-h-0 flex-1 flex-col overflow-hidden px-4 py-4 sm:px-6 lg:px-8"
        : "mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      }>
        <EcommerceBreadcrumbs slug={slug} activeTitle={activeTitle} breadcrumbs={breadcrumbs} />
        {dashboardChrome ? <div className="min-h-0 flex-1">{children}</div> : children}
      </main>
      <Footer appName="ShopCraft" message="ShopCraft · Everyday objects, chosen well." className={dashboardChrome ? "shrink-0" : "mt-12"}>
        <div className="flex gap-4 text-xs">
          <Link href="/ecommerce">Continue shopping</Link>
          <Link href="/ecommerce/orders">Order history</Link>
        </div>
      </Footer>
    </div>
  );
}
