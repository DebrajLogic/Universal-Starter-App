"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { buildEcommerceBreadcrumbs, type EcommerceCrumb } from "../lib/breadcrumbs";

const STORAGE_KEY = "ecommerce-navigation-breadcrumbs";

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
      item.href.startsWith("/ecommerce/")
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
      sessionStorage.removeItem(STORAGE_KEY);
      setVisitedPages([]);
      return;
    }

    const previous = readStoredTrail();
    const existingIndex = previous.findIndex((crumb) => crumb.href === currentPath);
    const next = existingIndex >= 0
      ? [...previous.slice(0, existingIndex), currentEntry]
      : [...previous, currentEntry];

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

  if (currentPath === "/ecommerce" || routeCrumbs.length === 0) return null;

  const trail = visitedPages.length > 0
    ? visitedPages
    : [currentEntry];
  const visibleTrail = trail[trail.length - 1]?.href === currentPath
    ? trail
    : [...trail, currentEntry];
  const breadcrumbs: EcommerceCrumb[] = [
    { label: "Shop", href: "/ecommerce" },
    ...visibleTrail.map((crumb, index) => ({
      ...crumb,
      href: index === visibleTrail.length - 1 ? undefined : crumb.href,
    })),
  ];

  return <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-color_5">
    {breadcrumbs.map((crumb, index) => <span key={crumb.href || crumb.label + index} className="inline-flex items-center gap-2">
      {index > 0 && <span aria-hidden="true">›</span>}
      {crumb.href
        ? <Link href={crumb.href} className="transition hover:text-color_4 hover:underline">{crumb.label}</Link>
        : <span aria-current="page" className="font-semibold text-color_4">{crumb.label}</span>}
    </span>)}
  </nav>;
}
