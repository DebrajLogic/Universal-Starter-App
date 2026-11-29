import type { ReactNode } from "react";

export function CustomerAccountHeader({
  name,
  email,
  avatar,
  children,
}: {
  name: string;
  email: string;
  avatar?: ReactNode;
  children?: ReactNode;
}) {
  return <div className="flex items-center gap-3 border-b border-color_3 pb-5">
    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-color_3">{avatar || <span className="text-sm font-semibold">{name.trim().charAt(0).toUpperCase() || "U"}</span>}</div>
    <div className="min-w-0 flex-1"><p className="truncate font-medium">{name}</p><p className="truncate text-xs text-color_5">{email}</p></div>
    {children}
  </div>;
}
