import Link from "next/link";
import { buildEcommerceBreadcrumbs, type EcommerceCrumb } from "../lib/breadcrumbs";

export function EcommerceBreadcrumbs({ slug = [], activeTitle, breadcrumbs: explicitBreadcrumbs }: { slug?: string[]; activeTitle?: string; breadcrumbs?: EcommerceCrumb[] }) {
  const breadcrumbs = explicitBreadcrumbs ?? buildEcommerceBreadcrumbs(slug, activeTitle);
  if (breadcrumbs.length === 0) return null;

  return <nav aria-label="Breadcrumb" className="mb-6 flex flex-wrap items-center gap-2 text-sm text-color_5">
    {breadcrumbs.map((crumb, index) => <span key={crumb.label + index} className="inline-flex items-center gap-2">
      {index > 0 && <span aria-hidden="true">›</span>}
      {crumb.href
        ? <Link href={crumb.href} className="transition hover:text-color_4 hover:underline">{crumb.label}</Link>
        : <span aria-current="page" className="font-semibold text-color_4">{crumb.label}</span>}
    </span>)}
  </nav>;
}
