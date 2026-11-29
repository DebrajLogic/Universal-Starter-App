import type { EcommerceCrumb } from "../components/EcommerceShell";

const ROUTE_LABELS: Record<string, string> = {
  public: "Shop",
  product: "Products",
  cart: "Shopping Bag",
  checkout: "Checkout",
  "thank-you": "Order Confirmed",
  dashboard: "My Account",
  notifications: "Notifications",
  settings: "Settings",
  orders: "My Orders",
  admin: "Admin Studio",
  products: "Manage Products",
  reviews: "Customer Reviews",
  analytics: "Store Analytics",
};

function humanize(segment: string): string {
  return ROUTE_LABELS[segment] ?? segment
    .split("-")
    .filter(Boolean)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function buildEcommerceBreadcrumbs(slug: string[] = [], activeTitle?: string): EcommerceCrumb[] {
  const segments = slug.filter(Boolean);

  // The storefront is the breadcrumb root, not a breadcrumb destination.
  if (segments.length === 0 || segments[0] === "public" && segments.length === 1) return [];

  const crumbs: EcommerceCrumb[] = [{ label: "Shop", href: "/ecommerce" }];

  // Product and order IDs are data, not route labels. Show the loaded title instead.
  if (segments.length === 2 && (segments[0] === "product" || segments[0] === "thank-you")) {
    return [...crumbs, { label: activeTitle || humanize(segments[0]) }];
  }

  const routeSegments = segments[0] === "public" ? segments.slice(1) : segments;
  routeSegments.forEach((segment, index) => {
    const isLast = index === routeSegments.length - 1;
    let label = humanize(segment);

    if (isLast && segments[0] === "admin" && segment === "orders") {
      label = "All Orders";
    }
    if (isLast && activeTitle) label = activeTitle;

    const href = isLast
      ? undefined
      : "/ecommerce/" + routeSegments.slice(0, index + 1).join("/");

    crumbs.push(href ? { label, href } : { label });
  });

  return crumbs;
}
