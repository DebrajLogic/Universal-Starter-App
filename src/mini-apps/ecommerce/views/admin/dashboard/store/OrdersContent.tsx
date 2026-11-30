"use client";

import { Fragment, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import { DashboardLabOrderStatus as EditableOrderStatus } from "@/mini-apps/ecommerce/features/dashboard/components/DashboardLabOrderStatus";
import { EmptyState, DataTable, OrderItemsPreview, money, relativeLabel } from "./parts";

export function OrdersContent({ data }: { data: DashboardLabData }) {
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  return (
    <section data-component-id="SA-ORDERS-LIST" className="space-y-4">
      <div>
        <h2 className="text-lg font-bold">Store orders</h2>
        <p className="mt-1 text-sm text-color_5">Review every customer order and update its status here.</p>
      </div>
      {data.recentOrders.length ? (
        <DataTable>
          <thead className="bg-color_2 text-[10px] uppercase tracking-wide text-color_5">
            <tr>
              <th className="px-3 py-3">Order</th>
              <th className="px-3 py-3">Customer</th>
              <th className="px-3 py-3">Products</th>
              <th className="px-3 py-3">Total</th>
              <th className="px-3 py-3">Status</th>
              <th className="px-3 py-3">Date</th>
            </tr>
          </thead>
          <tbody>
            {data.recentOrders.map((order) => {
              const expanded = expandedOrderId === order.id;
              return (
                <Fragment key={order.id}>
                  <tr
                    data-component-id="SA-STORE-ORDER-ROW"
                    aria-expanded={expanded}
                    onClick={() => setExpandedOrderId((current) => current === order.id ? null : order.id)}
                    onKeyDown={(event) => {
                      if (event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) {
                        event.preventDefault();
                        setExpandedOrderId((current) => current === order.id ? null : order.id);
                      }
                    }}
                    tabIndex={0}
                    className={"cursor-pointer border-t border-color_3 transition duration-150 hover:bg-color_2/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-color_6 " + (expanded ? "bg-color_2/70" : "")}
                  >
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2 font-semibold">
                        <ChevronDown size={13} className={"shrink-0 text-color_5 transition-transform " + (expanded ? "rotate-180" : "")} />
                        #{order.id.slice(0, 8)}
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <p className="font-medium">{order.customerName}</p>
                      {order.customerEmail && <p className="mt-0.5 text-[10px] text-color_5">{order.customerEmail}</p>}
                    </td>
                    <td className="px-3 py-3"><OrderItemsPreview items={order.items} /></td>
                    <td className="px-3 py-3 font-semibold">{money(order.total)}</td>
                    <td className="px-3 py-3" onClick={(event) => event.stopPropagation()}>
                      <EditableOrderStatus id={order.id} initialStatus={order.status} />
                    </td>
                    <td className="px-3 py-3 text-color_5">{relativeLabel(order.createdAt)}</td>
                  </tr>
                  {expanded && (
                    <tr key={order.id + "-details"} className="border-t border-color_3 bg-color_2/40">
                      <td colSpan={6} className="px-4 py-4 sm:px-6">
                        <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(220px,0.8fr)]">
                          <div>
                            <h3 className="text-xs font-bold uppercase tracking-wide text-color_5">Order items</h3>
                            <div className="mt-3 divide-y divide-color_3 rounded-xl border border-color_3 bg-color_1 px-3">
                              {order.items.map((item, index) => (
                                <div key={item.name + index} className="flex items-center gap-3 py-3">
                                  <div className="h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_2">
                                    {item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-xs font-semibold text-color_5">{item.name.slice(0, 1)}</span>}
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-xs font-semibold">{item.name}</p>
                                    <p className="mt-1 text-[11px] text-color_5">{item.quantity} × {money(item.price)}</p>
                                  </div>
                                  <strong className="text-xs">{money(item.quantity * item.price)}</strong>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div className="space-y-4">
                            <div className="rounded-xl border border-color_3 bg-color_1 p-4">
                              <h3 className="text-xs font-bold uppercase tracking-wide text-color_5">Payment summary</h3>
                              <div className="mt-3 space-y-2 text-xs">
                                <div className="flex justify-between"><span className="text-color_5">Subtotal</span><span>{money(order.subtotal)}</span></div>
                                <div className="flex justify-between"><span className="text-color_5">Shipping</span><span>{order.shipping ? money(order.shipping) : "Free"}</span></div>
                                <div className="flex justify-between border-t border-color_3 pt-2 font-bold"><span>Total</span><span>{money(order.total)}</span></div>
                              </div>
                            </div>
                            <div className="rounded-xl border border-color_3 bg-color_1 p-4">
                              <h3 className="text-xs font-bold uppercase tracking-wide text-color_5">Delivery address</h3>
                              <p className="mt-2 whitespace-pre-line text-xs leading-5">{order.address || "No delivery address saved."}</p>
                            </div>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </DataTable>
      ) : <EmptyState label="No orders found in the store yet." />}
    </section>
  );
}
