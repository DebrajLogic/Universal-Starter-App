// =============================================================================
// ADMIN NAVIGATION (Keep every studio tool one click away)
// =============================================================================
import Link from "next/link";

const items = [
  { label: "Overview", href: "/content_library/admin" },
  { label: "Resources", href: "/content_library/admin/content" },
  { label: "Categories", href: "/content_library/admin/categories" },
  { label: "Reviews", href: "/content_library/admin/reviews" },
];

export function AdminNav({ active }: { active: string }) {
  return (
    <nav
      data-inspector-name="INDEX-ADMIN-NAVIGATION"
      data-component="AdminNav"
      aria-label="Content studio"
      className="mb-7 flex gap-2 overflow-x-auto border-b border-color_3 pb-3"
    >
      {items.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          aria-current={active === item.label ? "page" : undefined}
          className={active === item.label
            ? "shrink-0 rounded-full bg-color_6 px-4 py-2 text-xs font-semibold text-white"
            : "shrink-0 rounded-full border border-color_3 px-4 py-2 text-xs font-semibold text-color_5 hover:bg-color_3 hover:text-color_4"}
        >
          {item.label}
        </Link>
      ))}
    </nav>
  );
}
