// =============================================================================
// ADMIN DASHBOARD (Give editors a clear view of the whole library)
// =============================================================================
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Eye,
  FileText,
  FolderOpen,
  MessageSquare,
  Plus,
  Tags,
} from "lucide-react";
import type { LibraryResource } from "../../../features/content/content.types";
import type { LibraryReview } from "../../../features/reviews/review.queries";

export function AdminDashboardView({
  resources,
  reviews,
  categoryCount,
}: {
  resources: LibraryResource[];
  reviews: LibraryReview[];
  categoryCount: number;
}) {
  const published = resources.filter((item) => item.isPublished).length;
  const drafts = resources.length - published;
  const featured = resources.filter((item) => item.isFeatured).length;

  const metrics = [
    { label: "All resources", value: resources.length, icon: BookOpen },
    { label: "Published", value: published, icon: Eye },
    { label: "Drafts", value: drafts, icon: FileText },
    { label: "Categories", value: categoryCount, icon: Tags },
  ];

  const shortcuts = [
    { title: "Manage resources", detail: "Write, edit, and publish content.", href: "/content_library/admin/content", icon: FolderOpen },
    { title: "Add a resource", detail: "Put something useful in the library.", href: "/content_library/admin/content/new", icon: Plus },
    { title: "Organize categories", detail: "Keep every topic easy to browse.", href: "/content_library/admin/categories", icon: Tags },
    { title: "Review feedback", detail: "Keep reader feedback helpful.", href: "/content_library/admin/reviews", icon: MessageSquare },
  ];

  return (
    <div data-inspector-name="INDEX-ADMIN-DASHBOARD-VIEW" data-component="AdminDashboardView">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-color_6">Content studio</p>
          <h1 className="mt-2 text-3xl font-semibold sm:text-4xl">Good content starts here.</h1>
          <p className="mt-2 text-sm text-color_5">Your workspace for publishing and keeping the library useful.</p>
        </div>
        <Link href="/content_library/admin/content/new" className="inline-flex items-center gap-2 rounded-full bg-color_6 px-5 py-3 text-sm font-semibold text-white hover:opacity-90"><Plus size={16} /> Add resource</Link>
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((item) => (
          <div key={item.label} className="rounded-2xl border border-color_3 bg-color_2 p-5">
            <div className="flex items-center justify-between"><span className="text-sm text-color_5">{item.label}</span><item.icon size={18} className="text-color_6" /></div>
            <p className="mt-4 text-3xl font-semibold tabular-nums">{item.value}</p>
          </div>
        ))}
      </div>
      <div className="mt-8 grid gap-5 lg:grid-cols-[1.25fr_0.75fr]">
        <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.15em] text-color_6">Workspace</p><h2 className="mt-1 text-xl font-semibold">What would you like to do?</h2></div><FolderOpen size={20} className="text-color_5" /></div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {shortcuts.map((item) => (
              <Link key={item.title} href={item.href} className="group rounded-xl border border-color_3 bg-color_1 p-4 transition hover:border-color_6/60">
                <div className="flex items-center justify-between"><item.icon size={19} className="text-color_6" /><ArrowUpRight size={16} className="text-color_5 transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5" /></div>
                <h3 className="mt-4 font-semibold">{item.title}</h3>
                <p className="mt-1 text-xs leading-5 text-color_5">{item.detail}</p>
              </Link>
            ))}
          </div>
        </section>
        <section className="rounded-2xl border border-color_3 bg-color_2 p-5 sm:p-6">
          <p className="text-xs font-semibold uppercase tracking-[0.15em] text-color_6">Library pulse</p>
          <h2 className="mt-1 text-xl font-semibold">A quick snapshot</h2>
          <div className="mt-6 space-y-5">
            <div><div className="flex justify-between text-sm"><span className="text-color_5">Published share</span><strong>{resources.length ? Math.round((published / resources.length) * 100) : 0}%</strong></div><div className="mt-2 h-2 overflow-hidden rounded-full bg-color_3"><div className="h-full rounded-full bg-color_7" style={{ width: (resources.length ? (published / resources.length) * 100 : 0) + "%" }} /></div></div>
            <div className="flex items-center justify-between border-t border-color_3 pt-4"><span className="text-sm text-color_5">Featured resources</span><strong>{featured}</strong></div>
            <div className="flex items-center justify-between border-t border-color_3 pt-4"><span className="text-sm text-color_5">Reader reviews</span><strong>{reviews.length}</strong></div>
            <div className="flex items-center justify-between border-t border-color_3 pt-4"><span className="text-sm text-color_5">Drafts to finish</span><strong>{drafts}</strong></div>
          </div>
        </section>
      </div>
      <section className="mt-8 rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex items-center justify-between gap-3"><h2 className="font-semibold">Recently added</h2><Link href="/content_library/admin/content" className="text-sm font-semibold text-color_6">View all</Link></div>
        <div className="mt-4 divide-y divide-color_3">
          {resources.slice(0, 5).map((resource) => (
            <div key={resource.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div className="min-w-0"><Link
                  href={"/content_library/admin/content/" + resource.id}
                  className="truncate text-sm font-medium hover:text-color_6"
                >
                  {resource.title}
                </Link><p className="mt-1 text-xs text-color_5">{resource.categoryName || "Uncategorized"} · {resource.type}</p></div>
              <span className={resource.isPublished ? "rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-500" : "rounded-full bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-500"}>{resource.isPublished ? "Published" : "Draft"}</span>
            </div>
          ))}
          {!resources.length && <p className="py-8 text-center text-sm text-color_5">Your first resource is waiting to be added.</p>}
        </div>
      </section>
    </div>
  );
}
