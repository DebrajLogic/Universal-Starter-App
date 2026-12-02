"use client";

// =============================================================================
// MAINAPP BREADCRUMBS (Give every mini-app the same route trail)
// =============================================================================
import Link from "next/link";
import { usePathname } from "next/navigation";

export type BreadcrumbItem = {
  label: string;
  href?: string;
};

export type BreadcrumbsProps = {
  items?: BreadcrumbItem[];
  baseLabel?: string;
  baseHref?: string;
  labels?: Record<string, string>;
  hrefs?: Record<string, string>;
  currentLabel?: string;
  className?: string;
  hideOnRoot?: boolean;
};

function normalizePath(path: string): string {
  const cleanPath = path.split("/").filter(Boolean).join("/");
  return cleanPath ? "/" + cleanPath : "/";
}

// Turn route names like "my-library" into labels people can scan.
function humanizeRoute(segment: string): string {
  return segment
    .split("-")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function Breadcrumbs({
  items,
  baseLabel,
  baseHref,
  labels = {},
  hrefs = {},
  currentLabel,
  className = "",
  hideOnRoot = true,
}: BreadcrumbsProps) {
  const pathname = normalizePath(usePathname() || "/");

  // Build the trail from the current route unless a page supplies its own.
  const generatedItems = (() => {
    if (items) return items;

    const routeParts = pathname.split("/").filter(Boolean);
    const rootHref = normalizePath(
      baseHref || (routeParts[0] ? "/" + routeParts[0] : "/"),
    );
    const isInsideApp = rootHref === "/"
      ? true
      : pathname === rootHref || pathname.startsWith(rootHref + "/");

    if (!isInsideApp) return [];

    const relativePath = pathname === rootHref
      ? ""
      : rootHref === "/"
        ? pathname.slice(1)
        : pathname.slice(rootHref.length + 1);
    const segments = relativePath.split("/").filter(Boolean);

    if (hideOnRoot && segments.length === 0) return [];

    const rootName = baseLabel ||
      (routeParts[0] ? humanizeRoute(routeParts[0]) : "Home");
    const trail: BreadcrumbItem[] = [
      { label: rootName, href: segments.length > 0 ? rootHref : undefined },
    ];

    segments.forEach((segment, index) => {
      const isCurrent = index === segments.length - 1;
      const label = isCurrent && currentLabel
        ? currentLabel
        : labels[segment] || humanizeRoute(segment);
      const generatedHref = rootHref === "/"
        ? "/" + segments.slice(0, index + 1).join("/")
        : rootHref + "/" + segments.slice(0, index + 1).join("/");
      const href = hrefs[segment] || generatedHref;

      trail.push(isCurrent ? { label } : { label, href });
    });

    return trail;
  })();

  if (generatedItems.length === 0) return null;

  return (
    <nav
      data-inspector-name="MAINAPP-SHARED-BREADCRUMBS"
      data-component="Breadcrumbs"
      aria-label="Breadcrumb"
      className={className}
    >
      <ol className="flex flex-wrap items-center gap-2 text-xs text-color_5">
        {generatedItems.map((item, index) => {
          const isCurrent = index === generatedItems.length - 1;

          return (
            <li
              key={item.href || item.label + "-" + index}
              className="inline-flex min-w-0 items-center gap-2"
            >
              {index > 0 && (
                <span aria-hidden="true" className="text-color_5/60">/</span>
              )}
              {item.href && !isCurrent ? (
                <Link
                  href={item.href}
                  className="max-w-full truncate transition hover:text-color_4 hover:underline"
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  aria-current={isCurrent ? "page" : undefined}
                  className={isCurrent ? "font-semibold text-color_4" : ""}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
