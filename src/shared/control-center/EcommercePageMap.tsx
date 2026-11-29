'use client';

import { ChevronRight, FileCode2, PanelsTopLeft } from "lucide-react";

type PageNodeData = {
  name: string;
  path: string;
  children?: PageNodeData[];
};

type PageData = {
  title: string;
  route: string;
  viewPath: string;
  note?: string;
  tree: PageNodeData[];
};

const shellPath = "src/mini-apps/ecommerce/migration/shared/components/EcommerceShell.tsx";

const pages: PageData[] = [
  {
    title: "Storefront",
    route: "/ecommerce",
    viewPath: "src/mini-apps/ecommerce/migration/views/public/StorefrontView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "EcommerceHeader", path: "src/mini-apps/ecommerce/migration/shared/components/EcommerceHeader.tsx" },
          { name: "EcommerceBreadcrumbs", path: "src/mini-apps/ecommerce/migration/shared/components/EcommerceBreadcrumbs.tsx" },
          {
            name: "StorefrontClient",
            path: "src/mini-apps/ecommerce/migration/features/storefront/components/StorefrontClient.tsx",
          },
        ],
      },
    ],
  },
  {
    title: "Product details",
    route: "/ecommerce/product/[id]",
    viewPath: "src/mini-apps/ecommerce/migration/views/public/ProductDetailsView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "EcommerceHeader", path: "src/mini-apps/ecommerce/migration/shared/components/EcommerceHeader.tsx" },
          { name: "EcommerceBreadcrumbs", path: "src/mini-apps/ecommerce/migration/shared/components/EcommerceBreadcrumbs.tsx" },
          {
            name: "ProductDetailsClient",
            path: "src/mini-apps/ecommerce/migration/features/products/components/ProductDetailsClient.tsx",
            children: [
              { name: "ProductArt", path: "src/mini-apps/ecommerce/migration/features/catalog/components/ProductArt.tsx" },
              { name: "Product summary, price, quantity and add-to-bag controls", path: "src/mini-apps/ecommerce/migration/features/products/components/ProductDetailsClient.tsx" },
              { name: "Review list and review form (inline)", path: "src/mini-apps/ecommerce/migration/features/products/components/ProductDetailsClient.tsx" },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Shopping bag",
    route: "/ecommerce/cart",
    viewPath: "src/mini-apps/ecommerce/migration/views/public/CartView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "EcommerceHeader", path: "src/mini-apps/ecommerce/migration/shared/components/EcommerceHeader.tsx" },
          { name: "EcommerceBreadcrumbs", path: "src/mini-apps/ecommerce/migration/shared/components/EcommerceBreadcrumbs.tsx" },
          { name: "CartClient", path: "src/mini-apps/ecommerce/migration/features/cart/components/CartClient.tsx" },
        ],
      },
    ],
  },
  {
    title: "Checkout",
    route: "/ecommerce/checkout",
    viewPath: "src/mini-apps/ecommerce/migration/views/public/CheckoutView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "CheckoutClient", path: "src/mini-apps/ecommerce/migration/features/checkout/components/CheckoutClient.tsx" },
          { name: "EmptyState (signed-out view)", path: "src/mini-apps/ecommerce/migration/shared/components/EmptyState.tsx" },
        ],
      },
    ],
  },
  {
    title: "Order confirmation",
    route: "/ecommerce/thank-you/[id]",
    viewPath: "src/mini-apps/ecommerce/migration/views/public/ThankYouView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "OrderProgress + StatusPill", path: "src/mini-apps/ecommerce/migration/features/orders/components/OrderStatus.tsx" },
          { name: "Order summary and next-step links", path: "src/mini-apps/ecommerce/migration/views/public/ThankYouView.tsx" },
        ],
      },
    ],
  },
  {
    title: "Customer account",
    route: "/ecommerce/dashboard",
    viewPath: "src/mini-apps/ecommerce/migration/views/user/CustomerDashboardView.tsx",
    note: "The same view also handles the Notifications and Settings tabs.",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "CustomerAccountClient", path: "src/mini-apps/ecommerce/migration/features/customer/components/CustomerAccountClient.tsx" },
          { name: "EmptyState (signed-out view)", path: "src/mini-apps/ecommerce/migration/shared/components/EmptyState.tsx" },
        ],
      },
    ],
  },
  {
    title: "Customer orders",
    route: "/ecommerce/orders",
    viewPath: "src/mini-apps/ecommerce/migration/views/user/CustomerOrdersView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          {
            name: "CustomerOrdersClient",
            path: "src/mini-apps/ecommerce/migration/features/orders/components/CustomerOrdersClient.tsx",
            children: [
              { name: "CustomerOrderCard", path: "src/mini-apps/ecommerce/migration/features/orders/components/CustomerOrderCard.tsx" },
            ],
          },
        ],
      },
    ],
  },
  {
    title: "Admin overview",
    route: "/ecommerce/admin",
    viewPath: "src/mini-apps/ecommerce/migration/views/admin/AdminDashboardView.tsx",
    note: "This view keeps the original admin controller intact. It does not use EcommerceShell.",
    tree: [
      {
        name: "EcommerceBreadcrumbs",
        path: "src/mini-apps/ecommerce/migration/shared/components/EcommerceBreadcrumbs.tsx",
      },
      {
        name: "EcommerceController",
        path: "src/mini-apps/ecommerce/src/controllers/EcommerceController.tsx",
        children: [
          { name: "Original Products / Orders / Reviews / Analytics workspace", path: "Legacy controller tabs and controls" },
        ],
      },
    ],
  },
  {
    title: "Manage products",
    route: "/ecommerce/admin/products",
    viewPath: "src/mini-apps/ecommerce/migration/views/admin/AdminProductsView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "AdminProductsClient", path: "src/mini-apps/ecommerce/migration/features/products/components/AdminProductsClient.tsx" },
        ],
      },
    ],
  },
  {
    title: "Manage orders",
    route: "/ecommerce/admin/orders",
    viewPath: "src/mini-apps/ecommerce/migration/views/admin/AdminOrdersView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "AdminOrdersClient", path: "src/mini-apps/ecommerce/migration/features/orders/components/AdminOrdersClient.tsx" },
        ],
      },
    ],
  },
  {
    title: "Customer reviews",
    route: "/ecommerce/admin/reviews",
    viewPath: "src/mini-apps/ecommerce/migration/views/admin/AdminReviewsView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "AdminReviewsClient", path: "src/mini-apps/ecommerce/migration/features/reviews/components/AdminReviewsClient.tsx" },
        ],
      },
    ],
  },
  {
    title: "Store analytics",
    route: "/ecommerce/admin/analytics",
    viewPath: "src/mini-apps/ecommerce/migration/views/admin/AdminAnalyticsView.tsx",
    tree: [
      {
        name: "EcommerceShell",
        path: shellPath,
        children: [
          { name: "AnalyticsMetricGrid", path: "src/mini-apps/ecommerce/migration/features/analytics/components/AnalyticsMetricGrid.tsx" },
          { name: "BestSellerList", path: "src/mini-apps/ecommerce/migration/features/analytics/components/BestSellerList.tsx" },
          { name: "CategoryRevenueList", path: "src/mini-apps/ecommerce/migration/features/analytics/components/CategoryRevenueList.tsx" },
          { name: "OrderStatusBreakdown", path: "src/mini-apps/ecommerce/migration/features/analytics/components/OrderStatusBreakdown.tsx" },
        ],
      },
    ],
  },
];

function TreeNode({ node, depth = 0 }: { node: PageNodeData; depth?: number }) {
  return (
    <div className={depth ? "ml-3 border-l border-color_3 pl-3" : ""}>
      <div className="rounded-lg border border-color_3 bg-color_1 px-3 py-2">
        <div className="flex items-start gap-2">
          <FileCode2 size={13} className="mt-0.5 shrink-0 text-color_5" />
          <div className="min-w-0">
            <p className="text-xs font-semibold">{node.name}</p>
            <p className="mt-1 break-all font-mono text-[10px] leading-4 text-color_5">{node.path}</p>
          </div>
        </div>
      </div>
      {node.children?.length ? (
        <div className="mt-2 space-y-2">
          {node.children.map((child) => <TreeNode key={child.name} node={child} depth={depth + 1} />)}
        </div>
      ) : null}
    </div>
  );
}

export function EcommercePageMap() {
  return (
    <section className="mt-8 space-y-5">
      <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex items-center gap-2">
          <PanelsTopLeft size={18} />
          <h2 className="text-lg font-semibold">Ecommerce pages, mapped to code</h2>
        </div>
        <p className="mt-1 text-xs leading-5 text-color_5">
          These are React-rendered component maps. Each box names a real view or component and shows its source file.
          They explain the page structure; they do not pretend to be live copies of the storefront.
        </p>
        <div className="mt-3 rounded-xl border border-color_3 bg-color_1 px-3 py-2 text-[11px] text-color_5">
          Route entry: <span className="font-mono text-color_4">src/mini-apps/ecommerce/migration/index.tsx</span>
          <span className="mx-2"><ChevronRight size={12} className="inline" /></span>
          Role check + route match
          <span className="mx-2"><ChevronRight size={12} className="inline" /></span>
          Selected view below
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        {pages.map((page) => (
          <article key={page.route} className="min-w-0 overflow-hidden rounded-2xl border border-color_3 bg-color_2">
            <header className="border-b border-color_3 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{page.title}</h3>
                <span className="rounded-md border border-color_3 px-2 py-1 font-mono text-[10px] text-color_5">{page.route}</span>
              </div>
              <p className="mt-2 break-all font-mono text-[10px] leading-4 text-color_5">{page.viewPath}</p>
              {page.note ? <p className="mt-2 text-[11px] leading-5 text-color_5">{page.note}</p> : null}
            </header>
            <div className="space-y-2 p-4">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-color_5">Page component tree</p>
              {page.tree.map((node) => <TreeNode key={node.name} node={node} />)}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
