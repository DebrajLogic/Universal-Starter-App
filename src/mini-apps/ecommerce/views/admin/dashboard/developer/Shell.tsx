import type { Dispatch, SetStateAction } from "react";
import { CircleHelp } from "lucide-react";
import type { DashboardFeatures } from "@/MainApp/shared/components/dashboard/Shell";
import { AppChromeSwitches } from "@/MainApp/shared/components/AppChromeSwitches";

const testCases: Array<{ key: keyof DashboardFeatures; label: string }> = [
  { key: "sidebar", label: "Sidebar" },
  { key: "navigation", label: "Navigation" },
  { key: "header", label: "Header" },
  { key: "subTabs", label: "Sub-tabs" },
  { key: "rightDrawer", label: "Right drawer" },
  { key: "footer", label: "Footer" },
  { key: "mobileDrawer", label: "Mobile drawer" },
  { key: "collapsibleSidebar", label: "Collapsible sidebar" },
  { key: "search", label: "Search slot" },
  { key: "headerActions", label: "Header actions" },
  { key: "sidebarTop", label: "Sidebar top slot" },
  { key: "sidebarFooter", label: "Sidebar footer slot" },
  { key: "banner", label: "Banner slot" },
];

type ShellPlaygroundViewProps = {
  features: DashboardFeatures;
  enabledCount: number;
  toggleFeature: (key: keyof DashboardFeatures) => void;
  setAccent: Dispatch<SetStateAction<string>>;
  showBanner: boolean;
  setShowBanner: Dispatch<SetStateAction<boolean>>;
  showSidebarTop: boolean;
  setShowSidebarTop: Dispatch<SetStateAction<boolean>>;
  showSearch: boolean;
  setShowSearch: Dispatch<SetStateAction<boolean>>;
};
export function ShellPlayground(props: ShellPlaygroundViewProps) {
  const { features, enabledCount, toggleFeature, setAccent, showBanner, setShowBanner, showSidebarTop, setShowSidebarTop, showSearch, setShowSearch } = props;
  return (
    <section data-component-id="SA-SHELL-PLAYGROUND" className="space-y-5">
      <div><h2 className="text-lg font-bold">Shell props playground</h2><p className="mt-1 text-sm text-color_5">Switch shared shell features on and off. The store data stays loaded.</p></div>
      <div data-component-id="SA-SHELL-FEATURES-PANEL" className="rounded-2xl border border-color_3 bg-color_2 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h3 className="text-sm font-bold">Optional features</h3><p className="mt-1 text-xs text-color_5">Test each region without changing the dashboard code.</p></div><span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-bold">{enabledCount} enabled</span></div>
        <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">{testCases.map((item) => <button key={item.key} type="button" aria-pressed={!!features[item.key]} onClick={() => toggleFeature(item.key)} className={"flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition " + (features[item.key] ? "border-color_6 bg-color_1" : "border-color_3 bg-color_1/40 text-color_5")}>{item.label}<span className={"h-2 w-2 rounded-full " + (features[item.key] ? "bg-emerald-500" : "bg-color_3")} /></button>)}<AppChromeSwitches /></div>
        <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-color_3 pt-4"><span className="text-xs font-semibold">Brand accent</span>{["var(--color-color_6)", "#2563eb", "#0f766e", "#c2410c", "#7c3aed"].map((color) => <button key={color} type="button" aria-label={"Set accent " + color} onClick={() => setAccent(color)} className="h-7 w-7 rounded-full border-2 border-color_3" style={{ backgroundColor: color }} />)}<button type="button" onClick={() => setShowBanner((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showBanner ? "Hide" : "Show"} banner slot</button><button type="button" onClick={() => setShowSidebarTop((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSidebarTop ? "Hide" : "Show"} sidebar top</button><button type="button" onClick={() => setShowSearch((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSearch ? "Hide" : "Show"} search</button></div>
      </div>
      <div data-component-id="SA-SHELL-DATA-SOURCE" className="rounded-xl border border-dashed border-color_3 p-5"><div className="flex items-start gap-3"><CircleHelp size={17} className="mt-0.5 shrink-0 text-color_5" /><div><h3 className="text-sm font-bold">Data source</h3><p className="mt-1 text-xs leading-5 text-color_5">The dashboard reads Ecommerce products, orders, and reviews. Product edits and order status changes save to the live collections. Shell feature switches only change this browser view.</p></div></div></div>
    </section>
  );
}
