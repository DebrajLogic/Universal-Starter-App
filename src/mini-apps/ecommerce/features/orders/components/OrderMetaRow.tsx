// Label/value row used in order details and confirmation summaries.
import type { ReactNode } from "react";

export function OrderMetaRow({
  label,
  children,
  emphasis = false,
}: {
  label: string;
  children: ReactNode;
  emphasis?: boolean;
}) {
  return (
    <div className={"flex items-center justify-between gap-3 " + (emphasis ? "border-t border-color_3 pt-4 font-semibold" : "mt-3")}>
      <span className="text-xs text-color_5">{label}</span>
      <span className={emphasis ? "text-base" : "text-sm"}>{children}</span>
    </div>
  );
}
