import Link from "next/link";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

const ADMIN_SECTIONS = [
  {
    href: "/ecommerce/admin/products",
    title: "Products",
    description: "Add products, update prices and stock, manage categories, and import your catalog.",
  },
  {
    href: "/ecommerce/admin/orders",
    title: "Orders",
    description: "Review customer orders and update their status as they move through delivery.",
  },
  {
    href: "/ecommerce/admin/reviews",
    title: "Reviews",
    description: "Read customer feedback and manage which reviews appear in your store.",
  },
  {
    href: "/ecommerce/admin/analytics",
    title: "Analytics",
    description: "Track delivered revenue, order totals, best sellers, and category sales.",
  },
];

export function AdminDashboardView({ slug = [] }: { slug?: string[] }) {
  return (
    <EcommerceShell slug={slug} activeTitle="Admin studio">
      <section className="space-y-6 py-8">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-color_5">Store management</p>
          <h1 className="mt-2 font-serif text-4xl">Admin studio</h1>
          <p className="mt-2 text-sm text-color_5">Choose a workspace to manage your store.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {ADMIN_SECTIONS.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="group rounded-2xl border border-color_3 bg-color_1 p-6 transition hover:border-color_5 hover:bg-color_2"
            >
              <h2 className="font-serif text-2xl">{section.title}</h2>
              <p className="mt-2 text-sm leading-6 text-color_5">{section.description}</p>
              <span className="mt-5 inline-flex text-sm font-semibold text-color_4 group-hover:underline">
                Open workspace <span aria-hidden="true" className="ml-2">→</span>
              </span>
            </Link>
          ))}
        </div>
      </section>
    </EcommerceShell>
  );
}
