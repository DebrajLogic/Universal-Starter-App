"use client";

import { useMiniAppChrome } from "./MiniAppChromeProvider";

export type ShellFeatureKey =
  | "sidebar" | "header" | "navigation" | "mobileDrawer" | "collapsibleSidebar"
  | "breadcrumbs" | "subTabs" | "search" | "headerActions" | "sidebarTop"
  | "sidebarFooter" | "banner" | "rightDrawer" | "footer";

export type ShellFeatures = Record<ShellFeatureKey, boolean>;

const featureItems: Array<{ key: ShellFeatureKey; label: string }> = [
  { key: "sidebar", label: "Sidebar" },
  { key: "navigation", label: "Navigation" },
  { key: "header", label: "Dashboard header" },
  { key: "subTabs", label: "Sub-tabs" },
  { key: "rightDrawer", label: "Right drawer" },
  { key: "footer", label: "Dashboard footer" },
  { key: "mobileDrawer", label: "Mobile drawer" },
  { key: "collapsibleSidebar", label: "Collapsible sidebar" },
  { key: "search", label: "Search slot" },
  { key: "headerActions", label: "Header actions" },
  { key: "sidebarTop", label: "Sidebar top slot" },
  { key: "sidebarFooter", label: "Sidebar footer" },
  { key: "banner", label: "Banner slot" },
];

function SettingSwitch({ label, enabled, onToggle }: { label: string; enabled: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg px-3 py-2">
      <span className="min-w-0 text-xs font-semibold text-color_5">{label}</span>
      <button
        type="button"
        role="switch"
        aria-label={label}
        aria-checked={enabled}
        onClick={onToggle}
        className={"relative h-6 w-11 shrink-0 rounded-full border transition-colors " + (enabled ? "border-emerald-600 bg-emerald-600" : "border-color_3 bg-color_3")}
      >
        <span className={"absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all " + (enabled ? "left-[23px]" : "left-0.5")} />
      </button>
    </div>
  );
}

export function ShellFeaturesPanel({
  features,
  onToggleFeature,
}: {
  features: ShellFeatures;
  onToggleFeature: (key: ShellFeatureKey) => void;
}) {
  const chrome = useMiniAppChrome();
  const enabledCount = Object.values(features).filter(Boolean).length;

  return (
    <div data-component-id="SA-SHELL-FEATURES-PANEL" className="mt-2 border-t border-color_3 pt-2">
      <div className="flex items-center justify-between gap-2 px-3 pb-1">
        <p className="text-[10px] font-bold uppercase tracking-wide text-color_5">Shell features</p>
        <span className="rounded-full bg-color_3 px-2 py-1 text-[9px] font-bold">{enabledCount}/{featureItems.length}</span>
      </div>
      <div className="space-y-0.5">
        {featureItems.map((item) => (
          <SettingSwitch
            key={item.key}
            label={item.label}
            enabled={features[item.key]}
            onToggle={() => onToggleFeature(item.key)}
          />
        ))}
      </div>
      {chrome?.available && (
        <div className="mt-2 border-t border-color_3 pt-2">
          <p className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wide text-color_5">Actual app header and footer</p>
          <SettingSwitch label="Actual app header" enabled={chrome.header} onToggle={() => chrome.toggle("header")} />
          <SettingSwitch label="Actual app footer" enabled={chrome.footer} onToggle={() => chrome.toggle("footer")} />
          <p className="px-3 pb-1 text-[10px] leading-4 text-color_5">Saved for this app in this browser.</p>
        </div>
      )}
    </div>
  );
}
