import Link from "next/link";
import { getCustomerOrderById } from "../../features/orders/orders.queries";
import { OrderProgress, StatusPill } from "../../features/orders/components/OrderStatus";
import { money } from "../../shared/lib/formatters";
import { EcommerceShell } from "../../shared/components/EcommerceShell";

export async function ThankYouView({ orderId, slug = [] }: { orderId?: string; slug?: string[] }) {
  const order = orderId ? await getCustomerOrderById(orderId) : null;
  return <EcommerceShell slug={slug} activeTitle={order ? `Order #${order.id.slice(0, 8)}` : undefined}>
    <section className="mx-auto max-w-3xl py-12 sm:py-20">
      <div className="rounded-3xl border border-color_3 bg-color_2 px-6 py-10 text-center shadow-sm sm:px-12">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600"><span className="text-3xl">✓</span></div>
        <p className="mt-6 text-xs font-bold uppercase tracking-[0.25em] text-color_5">Order received</p>
        <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Thank you for your order.</h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-6 text-color_5">{order ? "Your order is saved. You can check its status and details any time from your order history." : "Your order has been placed. You can view its details in your order history."}</p>
        {order && <div className="mx-auto mt-7 max-w-md rounded-2xl border border-color_3 bg-color_1 p-5 text-left">
          <div className="flex items-center justify-between gap-3"><span className="text-xs text-color_5">Order number</span><strong className="font-mono text-sm">#{order.id.slice(0, 8)}</strong></div>
          <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-color_5">Items</span><strong className="text-sm">{order.items.reduce((sum, item) => sum + item.quantity, 0)}</strong></div>
          <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-color_5">Order total</span><strong className="text-lg">{money(order.total)}</strong></div>
          <div className="mt-3 flex items-center justify-between gap-3"><span className="text-xs text-color_5">Status</span><StatusPill status={order.status} /></div>
          {order.status !== "delivered" && order.status !== "cancelled" && <OrderProgress status={order.status} />}
        </div>}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row"><Link href="/ecommerce" className="rounded-full bg-color_6 px-6 py-3.5 text-sm font-semibold text-white">Continue shopping</Link><Link href="/ecommerce/orders" className="rounded-full border border-color_3 px-6 py-3.5 text-sm font-semibold">View my orders</Link></div>
      </div>
    </section>
  </EcommerceShell>;
}
