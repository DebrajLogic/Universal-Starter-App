"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buildEcommerceBreadcrumbs, type EcommerceCrumb } from "../lib/breadcrumbs";

const STORAGE_KEY = "ecommerce-navigation-breadcrumbs";
const SHOP_ENTRY: EcommerceCrumb = { label: "Shop", href: "/ecommerce" };

function normalizePath(path: string): string {
  const normalized = path.replace(/\\/+$/, "");
  return normalized || "/ecommerce";
}

function readStoredTrail(): EcommerceCrumb[] {
  try {
    const value = sessionStorage.getItem(STORAGE_KEY);
    if (!value) return [];
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is EcommerceCrumb =>
      Boolean(item) &&
      typeof item === "object" &&
      typeof item.label === "string" &&
      typeof item.href === "string" &&
      (item.href === "/ecommerce" || item.href.startsWith("/ecommerce/"))
    );
  } catch {
    return [];
  }
}

export function EcommerceBreadcrumbs({
  slug = [],
  activeTitle,
  breadcrumbs: explicitBreadcrumbs,
}: {
  slug?: string[];
  activeTitle?: string;
  breadcrumbs?: EcommerceCrumb[];
}) {
  const pathname = usePathname();
  const currentPath = normalizePath(pathname || "/ecommerce");
  const routeCrumbs = useMemo(
    () => buildEcommerceBreadcrumbs(slug, activeTitle),
    [slug, activeTitle]
  );
  const currentLabel = routeCrumbs[routeCrumbs.length - 1]?.label;
  const currentEntry = useMemo<EcommerceCrumb>(
    () => ({ label: currentLabel || "Shop", href: currentPath }),
    [currentLabel, currentPath]
  );
  const [visitedPages, setVisitedPages] = useState<EcommerceCrumb[]>([]);

  useEffect(() => {
    if (currentPath === "/ecommerce") {
      const rootTrail = [SHOP_ENTRY];
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(rootTrail));
      setVisitedPages(rootTrail);
      return;
    }

    const previous = readStoredTrail();
    const trail = previous.length > 0 ? previous : [SHOP_ENTRY];
    const existingIndex = trail.findIndex((crumb) => crumb.href === currentPath);
    const next = existingIndex >= 0
      ? [...trail.slice(0, existingIndex), currentEntry]
      : [...trail, currentEntry];

    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    setVisitedPages(next);
  }, [currentPath, currentEntry]);

  if (explicitBreadcrumbs) {
    if (explicitBreadcrumbs.length === 0) return null;
    return <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-color_5">
      {explicitBreadcrumbs.map((crumb, index) => <span key={crumb.label + index} className="inline-flex items-center gap-2">
        {index > 0 && <span aria-hidden="true">›</span>}
        {crumb.href
          ? <Link href={crumb.href} className="transition hover:text-color_4 hover:underline">{crumb.label}</Link>
          : <span aria-current="page" className="font-semibold text-color_4">{crumb.label}</span>}
      </span>)}
    </nav>;
  }

  // Keep Shop in the stored trail, but hide breadcrumbs on the storefront root.
  if (currentPath === "/ecommerce" || routeCrumbs.length === 0) return null;

  const trail = visitedPages.length > 0
    ? visitedPages
    : [SHOP_ENTRY, currentEntry];
  const visibleTrail = trail[trail.length - 1]?.href === currentPath
    ? trail
    : [...trail, currentEntry];
  const breadcrumbs: EcommerceCrumb[] = visibleTrail.map((crumb, index) => ({
    ...crumb,
    href: index === visibleTrail.length - 1 ? undefined : crumb.href,
  }));

  return <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-color_5">
    {breadcrumbs.map((crumb, index) => <span key={crumb.href || crumb.label + index} className="inline-flex items-center gap-2">
      {index > 0 && <span aria-hidden="true">›</span>}
      {crumb.href
        ? <Link href={crumb.href} className="transition hover:text-color_4 hover:underline">{crumb.label}</Link>
        : <span aria-current="page" className="font-semibold text-color_4">{crumb.label}</span>}
    </span>)}
  </nav>;
}
