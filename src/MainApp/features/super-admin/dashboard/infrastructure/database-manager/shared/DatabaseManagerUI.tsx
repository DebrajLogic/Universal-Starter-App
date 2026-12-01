"use client";

import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";

// Keep warnings consistent so every database tab uses the same clear message.
export function Notice({ children, danger = false }: {
  children: ReactNode;
  danger?: boolean;
}) {
  return (
    <div role="alert" className={
      "flex items-start gap-2 rounded-lg border p-3 text-sm " +
      (danger
        ? "border-red-500/40 bg-red-500/5 text-red-700 dark:text-red-300"
        : "border-amber-500/40 bg-amber-500/5 text-amber-700 dark:text-amber-300")
    } data-inspector-name="SA-DATABASE-MANAGER-NOTICE">
      <AlertTriangle size={17} className="mt-0.5 shrink-0" />
      <div>{children}</div>
    </div>
  );
}

// Give each tab's content the same responsive panel frame.
export function Panel({ children, className = "" }: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={
      "rounded-xl border border-color_3 bg-color_1 p-4 sm:p-5 " + className
    } data-inspector-name="SA-DATABASE-MANAGER-PANEL">
      {children}
    </section>
  );
}

// Make connection state easy to spot without repeating pill styles.
export function StatusPill({ children, good = false }: {
  children: ReactNode;
  good?: boolean;
}) {
  return (
    <span className={
      "inline-flex rounded-full px-2.5 py-1 text-xs font-medium " +
      (good
        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
        : "bg-amber-500/10 text-amber-700 dark:text-amber-400")
    }>
      {children}
    </span>
  );
}
