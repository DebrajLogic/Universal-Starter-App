// Small notice panel for checkout guidance and payment notes.
import type { ReactNode } from "react";

export function CheckoutNotice({
  children,
  tone = "info",
}: {
  children: ReactNode;
  tone?: "info" | "warning";
}) {
  const toneClass =
    tone === "warning"
      ? "bg-amber-50 text-amber-800"
      : "bg-color_3 text-color_5";

  return (
    <div role="note" className={"rounded-lg p-3 text-xs leading-5 " + toneClass}>
      {children}
    </div>
  );
}
