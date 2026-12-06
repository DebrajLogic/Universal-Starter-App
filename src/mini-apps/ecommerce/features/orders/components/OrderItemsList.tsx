import Link from "next/link";
import { money } from "../../../shared/lib/formatters";
import type { OrderItem } from "../orders.types";
import { ProductArt } from "../../../shared/components/ProductArt";

export function OrderItemsList({ items }: { items: OrderItem[] }) {
  return <div className="divide-y divide-color_3">
    {items.map((item, index) => <div key={item.product_id + index} className="flex items-center gap-3 py-3">
      <div className="w-14 shrink-0 overflow-hidden rounded-lg"><ProductArt product={{ id: item.product_id, name: item.name, description: "", category: item.category || "", price: item.price, stock: 0, active: true, image: item.image }} square /></div>
      <div className="min-w-0 flex-1"><p className="text-sm font-medium">{item.name}</p><p className="mt-1 text-xs text-color_5">Qty {item.quantity} · {money(item.price)} each</p><Link href={"/ecommerce/product/" + item.product_id} className="mt-1 inline-block text-xs text-color_6 underline">View product / review</Link></div>
      <strong className="text-sm">{money(item.price * item.quantity)}</strong>
    </div>)}
  </div>;
}
