"use client";

import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Blocks,
  PanelsTopLeft,
  Store,
  type LucideIcon,
} from "lucide-react";

type AppId = "ecommerce" | "blog" | "saas" | "content_library";

type MiniAppCardProps = {
  appId: AppId;
  name: string;
  description: string;
  enabled: boolean;
  isSaving: boolean;
  onToggle: () => void;
};

const APP_ICONS: Record<AppId, LucideIcon> = {
  ecommerce: Store,
  blog: BookOpen,
  saas: PanelsTopLeft,
  content_library: Blocks,
};

// SA-MAINAPP-INSTALLED-MINI-APP-CARD
// Each card gives the Super Admin a quick route into an app and one clear switch.
export function MiniAppCard({
  appId,
  name,
  description,
  enabled,
  isSaving,
  onToggle,
}: MiniAppCardProps) {
  const AppIcon = APP_ICONS[appId];

  return (
    <article className="flex min-w-0 flex-col rounded-xl border border-color_3 bg-color_1 p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-color_2 text-color_4">
            <AppIcon size={21} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-color_4">
              {name}
            </h3>
            <span
              className={
                "mt-1 inline-flex rounded-full px-2 py-0.5 text-xs font-medium " +
                (enabled
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "bg-color_2 text-color_5")
              }
            >
              {enabled ? "Enabled" : "Disabled"}
            </span>
          </div>
        </div>
        <Link
          href={`/${appId}`}
          aria-label={`Visit ${name}`}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg border border-color_3 text-color_5 transition hover:bg-color_2 hover:text-color_4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_4"
        >
          <ArrowUpRight size={17} aria-hidden="true" />
        </Link>
      </div>

      <p className="mt-4 min-h-10 text-sm leading-5 text-color_5">
        {description}
      </p>

      <div className="mt-4 flex items-center justify-between gap-3 border-t border-color_3 pt-3">
        <span className="text-sm font-medium text-color_4">
          {enabled ? "App access" : "App access"}
        </span>
        <button
          type="button"
          role="switch"
          aria-checked={enabled}
          aria-label={`${enabled ? "Disable" : "Enable"} ${name}`}
          disabled={isSaving}
          onClick={onToggle}
          className={
            "relative inline-flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-color_4 focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-60 " +
            (enabled ? "bg-emerald-600" : "bg-color_3")
          }
        >
          <span
            className={
              "size-5 rounded-full bg-white shadow-sm transition-transform " +
              (enabled ? "translate-x-5" : "translate-x-0")
            }
          />
        </button>
      </div>
      {isSaving ? (
        <p className="mt-2 text-right text-xs text-color_5" role="status">
          Saving…
        </p>
      ) : null}
    </article>
  );
}
