import type { ReactNode } from "react";

type ProfileProps = {
  name: string;
  email: string;
  avatar?: ReactNode;
  role?: string;
  children?: ReactNode;
  variant?: "compact" | "card";
};

export function Profile({
  name,
  email,
  avatar,
  role,
  children,
  variant = "compact",
}: ProfileProps) {
  if (variant === "card") {
    return (
      <div className="flex items-center gap-4 border-b border-color_3 pb-5">
        <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-color_6 text-lg font-bold text-white">
          {avatar || name.trim().split(/\\s+/).map(part => part[0] || "").slice(0, 2).join("").toUpperCase()}
        </span>
        <div className="min-w-0">
          <h3 className="text-base font-bold">{name}</h3>
          <p className="mt-1 truncate text-sm text-color_5">{email}</p>
          {role && <span className="mt-2 inline-flex rounded-full bg-color_3 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide">{role}</span>}
          {children}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 border-b border-color_3 pb-5">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-color_3">
        {avatar || <span className="text-sm font-semibold">{name.trim().charAt(0).toUpperCase() || "U"}</span>}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{name}</p>
        <p className="truncate text-xs text-color_5">{email}</p>
      </div>
      {children}
    </div>
  );
}
