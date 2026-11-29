// Reusable empty state for lists and feature panels.
import type { ReactNode } from "react";

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="px-6 py-12 text-center">
      <p className="text-sm font-semibold text-color_4">{title}</p>
      {description && <p className="mx-auto mt-2 max-w-md text-sm text-color_5">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
