// Shared order status UI for customer and admin views.
import { Check } from "lucide-react";
import type { OrderStatus } from "../orders.types";

export const ORDER_STATUS_STYLES: Record<OrderStatus, string> = {
  placed: "border border-blue-500/25 bg-blue-500/10 text-blue-700 dark:text-blue-300",
  processing: "border border-amber-500/25 bg-amber-500/10 text-amber-700 dark:text-amber-300",
  shipped: "border border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  delivered: "border border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  cancelled: "border border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-300",
};

export function orderStatusPillClassName(status: OrderStatus) {
  return "inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize leading-none " + ORDER_STATUS_STYLES[status];
}

const PROGRESS_STAGES: Exclude<OrderStatus, "cancelled">[] = [
  "placed",
  "processing",
  "shipped",
  "delivered",
];

export function StatusPill({ status }: { status: OrderStatus }) {
  return (
    <span data-component-id="SA-CUSTOMER-ORDER-STATUS-PILL" className={orderStatusPillClassName(status)}>
      {status}
    </span>
  );
}

export function OrderProgress({ status }: { status: OrderStatus }) {
  const activeIndex = status === "cancelled" ? -1 : PROGRESS_STAGES.indexOf(status);

  return (
    <div className="mt-3 w-full" aria-label={"Order progress: " + status}>
      <div className="relative flex items-start justify-between">
        <div className="absolute left-[7%] right-[7%] top-[5px] h-0.5 rounded-full bg-color_3">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
            style={{ width: (activeIndex / (PROGRESS_STAGES.length - 1)) * 100 + "%" }}
          />
        </div>
        {PROGRESS_STAGES.map((stage, index) => (
          <div key={stage} className="relative z-10 flex w-1/4 flex-col items-center text-center">
            <span
              className={
                "flex h-4 w-4 items-center justify-center rounded-full border transition-all " +
                (index === activeIndex
                  ? "scale-110 border-emerald-500 bg-emerald-500 ring-4 ring-emerald-500/20 shadow-[0_0_0_6px_rgba(16,185,129,0.08)]"
                  : index < activeIndex
                    ? "border-emerald-500 bg-emerald-500"
                    : "border-color_3 bg-color_1")
              }
            >
              {index < activeIndex ? <Check size={9} className="text-white" /> : index === activeIndex ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
            </span>
            <span className={"mt-1.5 text-[9px] font-medium capitalize sm:text-[10px] " + (index <= activeIndex ? "text-color_4" : "text-color_5")}>
              {stage}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
