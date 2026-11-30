import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

const money = (amount: number) => new Intl.NumberFormat("en-IN", {
  style: "currency", currency: "INR", maximumFractionDigits: 0,
}).format(amount);

function dateLabel(value: string) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Date unavailable" : new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  }).format(date);
}

function relativeLabel(value: string) {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  const days = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 7) return days + " days ago";
  return dateLabel(value);
}

function MetricCard({ label, value, note, icon: Icon }: {
  label: string; value: string; note: string; icon: LucideIcon;
}) {
  return (
    <article data-component-id={"SA-METRIC-CARD-" + label.toUpperCase().replace(/[^A-Z0-9]+/g, "-")} className="rounded-2xl border border-color_3 bg-color_2 p-5">
      <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-color_1 text-color_6"><Icon size={17} /></span>
      <p className="mt-4 text-xs text-color_5">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
      <p className="mt-1 text-[11px] text-color_5">{note}</p>
    </article>
  );
}

function EmptyState({ label }: { label: string }) {
  return <div className="rounded-xl border border-dashed border-color_3 px-5 py-10 text-center text-sm text-color_5">{label}</div>;
}

function OrderItemsPreview({ items }: { items: Array<{ name: string; image: string; quantity: number }> }) {
  const visible = items.slice(0, 3);
  return <div className="flex items-center gap-1.5">{visible.map((item, index) => <div key={item.name + index} className="h-8 w-8 overflow-hidden rounded-md border border-color_3 bg-color_1" title={item.name + " × " + item.quantity}>{item.image ? <img src={item.image} alt={item.name} className="h-full w-full object-cover" /> : <span className="flex h-full items-center justify-center text-[9px] font-bold text-color_5">{item.name.slice(0,1)}</span>}</div>)}{items.length > 3 && <span className="text-[10px] font-semibold text-color_5">+{items.length - 3}</span>}{!items.length && <span className="text-xs text-color_5">No items</span>}</div>;
}

function ProductThumb({ name, image, size = "h-10 w-10" }: { name: string; image?: string; size?: string }) {
  return image
    ? <div className={size + " shrink-0 overflow-hidden rounded-lg border border-color_3 bg-color_3"}><img src={image} alt={name} className="h-full w-full object-cover" /></div>
    : <div className={size + " flex shrink-0 items-center justify-center rounded-lg border border-color_3 bg-color_3 text-xs font-bold text-color_5"}>{name.slice(0, 1).toUpperCase()}</div>;
}

function DataTable({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  return <div className="overflow-x-auto rounded-xl border border-color_3"><table className={"w-full min-w-[620px] text-left text-xs " + (compact ? "[&_td]:py-2" : "")}>{children}</table></div>;
}

export { money, dateLabel, relativeLabel, MetricCard, EmptyState, OrderItemsPreview, ProductThumb, DataTable };
