import Link from "next/link";
import { Activity } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { DashboardLabData } from "@/mini-apps/ecommerce/features/dashboard/dashboard.types";
import type { DashboardTab, LabSubTab } from "../types";
import { MetricCard, EmptyState } from "../store/parts";

type DeveloperViewProps = {
  activeTab: DashboardTab;
  activeSubTab?: string;
  accountLabels: Record<DashboardTab, string>;
  data: DashboardLabData;
  navGroups: Array<{ label?: string; items: Array<{ id: string; label: string; href: string; icon?: LucideIcon }> }>;
  subTabs: LabSubTab[];
};
export function Developer(props: DeveloperViewProps) {
  const { activeTab, activeSubTab, accountLabels, data, navGroups, subTabs } = props;
  return (
    <section data-component-id="SA-DEVELOPER-WORKSPACE" className="space-y-5">
      <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">Developer workspace</p><h2 className="mt-1 text-lg font-bold">{accountLabels[activeTab]}</h2><p className="mt-1 text-sm text-color_5">A live preview of the building blocks and navigation patterns used in this workspace.</p></div>
      {activeTab === "developer-components" && activeSubTab === "components-ui" && (
        <div className="grid gap-4 xl:grid-cols-2">
          <article data-component-id="SA-UI-BUTTONS-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Buttons</h3><p className="mt-1 text-xs text-color_5">Primary, secondary, and quiet actions.</p><div className="mt-4 flex flex-wrap gap-2"><button className="rounded-lg bg-color_6 px-4 py-2.5 text-xs font-semibold text-white">Primary action</button><button className="rounded-lg border border-color_3 px-4 py-2.5 text-xs font-semibold">Secondary</button><button className="rounded-lg px-4 py-2.5 text-xs font-semibold text-color_5 hover:bg-color_1">Quiet action</button></div></article>
          <article data-component-id="SA-UI-STATUS-BADGES-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Status badges</h3><p className="mt-1 text-xs text-color_5">Small labels make state easy to scan.</p><div className="mt-4 flex flex-wrap gap-2"><span className="rounded-full bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-600">Active</span><span className="rounded-full bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-600">Pending</span><span className="rounded-full bg-color_3 px-3 py-1.5 text-xs font-semibold text-color_5">Draft</span><span className="rounded-full bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-600">Blocked</span></div></article>
          <MetricCard label="Metric card" value="1,248" note="Reusable dashboard stat" icon={Activity}/>
          <article data-component-id="SA-UI-FORM-FIELDS-CARD" className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Form fields</h3><label className="mt-3 block text-xs font-semibold">Store name<input defaultValue="ShopCraft" className="mt-1 w-full rounded-lg border border-color_3 bg-color_1 px-3 py-2.5 text-sm font-normal"/></label></article>
        </div>
      )}
      {activeTab === "developer-components" && activeSubTab === "components-feedback" && (
        <div className="max-w-2xl space-y-3"><div data-component-id="SA-FEEDBACK-SUCCESS" className="rounded-xl border border-emerald-500/20 bg-emerald-500/10 p-4"><p className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Changes saved</p><p className="mt-1 text-xs text-emerald-700/80 dark:text-emerald-300/80">Your settings are up to date.</p></div><div data-component-id="SA-FEEDBACK-WARNING" className="rounded-xl border border-amber-500/20 bg-amber-500/10 p-4"><p className="text-sm font-semibold text-amber-700 dark:text-amber-300">Needs attention</p><p className="mt-1 text-xs text-amber-700/80 dark:text-amber-300/80">A few products have low stock.</p></div><div data-component-id="SA-FEEDBACK-ERROR" className="rounded-xl border border-red-500/20 bg-red-500/10 p-4"><p className="text-sm font-semibold text-red-700 dark:text-red-300">Something went wrong</p><p className="mt-1 text-xs text-red-700/80 dark:text-red-300/80">The action could not be completed. Try again.</p></div></div>
      )}
      {activeTab === "developer-components" && activeSubTab === "components-data" && (
        <div className="space-y-4"><div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Data rows</h3><div className="mt-3 divide-y divide-color_3">{[{label:"Products",value:data.metrics.totalProducts},{label:"Orders",value:data.metrics.totalOrders},{label:"Visible reviews",value:data.metrics.visibleReviews}].map(item=><div key={item.label} data-component-id="SA-DEVELOPER-DATA-ROW" className="flex items-center justify-between py-3 text-sm"><span className="text-color_5">{item.label}</span><strong>{item.value}</strong></div>)}</div></div><EmptyState label="This is the empty-state component used when a list has no records."/></div>
      )}
      {activeTab === "developer-navigation" && activeSubTab === "navigation-sidebar" && (
        <div className="max-w-2xl rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Sidebar groups</h3><div className="mt-4 space-y-5">{navGroups.map(group=><div key={group.label}><p className="mb-2 text-[10px] font-bold uppercase tracking-wide text-color_5">{group.label}</p><div className="grid gap-2 sm:grid-cols-2">{group.items.map(item=>{const Icon=item.icon;return <Link key={item.id} href={item.href} className="flex items-center gap-3 rounded-xl border border-color_3 px-3 py-3 text-xs font-semibold hover:bg-color_1">{Icon&&<Icon size={16} />}{item.label}<span className="ml-auto text-color_5">Open</span></Link>})}</div></div>)}</div></div>
      )}
      {activeTab === "developer-navigation" && activeSubTab === "navigation-tabs" && (
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Contextual sub-tabs</h3><p className="mt-1 text-xs text-color_5">The top row changes based on the active sidebar section.</p><div className="mt-4 flex flex-wrap gap-2">{subTabs.map(tab=><Link key={tab.id} href={tab.href} className={"rounded-lg border px-3 py-2 text-xs font-semibold "+(tab.value===activeSubTab?"border-color_6 bg-color_1":"border-color_3 hover:bg-color_1")}>{tab.label}</Link>)}</div></div>
      )}
      {activeTab === "developer-navigation" && activeSubTab === "navigation-routes" && (
        <div className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Route map</h3><p className="mt-1 text-xs text-color_5">Each destination keeps the main tab and sub-tab in the URL.</p><div className="mt-4 space-y-2">{navGroups.flatMap(group=>group.items).map(item=><div key={item.id} data-component-id="SA-NAVIGATION-ROUTE-ROW" className="flex flex-col gap-1 rounded-lg bg-color_1 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"><span className="text-xs font-semibold">{item.label}</span><code className="break-all text-[10px] text-color_5">{item.href}</code></div>)}</div></div>
      )}
    </section>
  );
}


// ============================================================================
// SHELLPLAYGROUNDVIEW
// Renders one focused workspace inside the dashboard main viewport.
// ============================================================================
