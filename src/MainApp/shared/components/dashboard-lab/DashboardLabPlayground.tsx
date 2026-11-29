"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Activity, ArrowUpRight, BarChart3, Bell, Boxes, CalendarDays,
  Check, ChevronDown, CircleHelp, Command, FileText, LayoutDashboard,
  Plus, Search, Settings2, Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import {
  DashboardLabShell,
  type DashboardLabFeatures,
} from "./DashboardLabShell";

type DemoTab = "overview" | "activity" | "reports" | "settings";

const tabs: { id: DemoTab; label: string; value: string; href: string }[] = [
  { id: "overview", label: "Overview", value: "overview", href: "/dashboard-lab?tab=overview" },
  { id: "activity", label: "Activity", value: "activity", href: "/dashboard-lab?tab=activity" },
  { id: "reports", label: "Reports", value: "reports", href: "/dashboard-lab?tab=reports" },
];

const navGroups = [
  {
    label: "Workspace",
    items: [
      { id: "overview", label: "Overview", href: "/dashboard-lab?tab=overview", icon: LayoutDashboard },
      { id: "activity", label: "Activity", href: "/dashboard-lab?tab=activity", icon: Activity, badge: <span className="rounded-full bg-color_3 px-2 py-0.5 text-[10px]">8</span> },
      { id: "reports", label: "Reports", href: "/dashboard-lab?tab=reports", icon: BarChart3 },
    ],
  },
  {
    label: "Manage",
    items: [
      { id: "settings", label: "Settings", href: "/dashboard-lab?tab=settings", icon: Settings2 },
    ],
  },
];

const testCases: { key: keyof DashboardLabFeatures; label: string }[] = [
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

function MetricCard({ label, value, change, icon: Icon }: {
  label: string;
  value: string;
  change: string;
  icon: LucideIcon;
}) {
  return (
    <article className="rounded-2xl border border-color_3 bg-color_2 p-5">
      <div className="flex items-center justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-color_1 text-color_6"><Icon size={17} /></span>
        <span className="text-[11px] font-semibold text-emerald-600">{change}</span>
      </div>
      <p className="mt-4 text-xs text-color_5">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
    </article>
  );
}

export function DashboardLabPlayground() {
  const searchParams = useSearchParams();
  const activeTab = (searchParams.get("tab") || "overview") as DemoTab;
  const [features, setFeatures] = useState<DashboardLabFeatures>({
    sidebar: true,
    navigation: true,
    header: true,
    subTabs: true,
    rightDrawer: true,
    footer: true,
    mobileDrawer: true,
    collapsibleSidebar: false,
    search: true,
    headerActions: true,
    sidebarTop: true,
    sidebarFooter: true,
    banner: true,
  });
  const [accent, setAccent] = useState("var(--color-color_6)");
  const [showBanner, setShowBanner] = useState(true);
  const [showSidebarTop, setShowSidebarTop] = useState(true);
  const [showSearch, setShowSearch] = useState(true);

  const enabledCount = useMemo(() => Object.values(features).filter(Boolean).length, [features]);

  function toggleFeature(key: keyof DashboardLabFeatures) {
    setFeatures((current) => ({ ...current, [key]: !current[key] }));
  }

  const rightDrawer = (
    <div className="space-y-5">
      <div>
        <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-color_5">Right drawer slot</p>
        <h3 className="mt-2 text-sm font-bold">Quick context</h3>
        <p className="mt-1 text-xs leading-5 text-color_5">This panel is optional. Turn it off in the props playground.</p>
      </div>
      <div className="rounded-xl border border-color_3 bg-color_1 p-3">
        <p className="text-xs font-semibold">Workspace health</p>
        <div className="mt-3 flex items-center gap-2 text-xs text-emerald-600"><span className="h-2 w-2 rounded-full bg-emerald-500" /> All systems normal</div>
      </div>
      <div>
        <p className="text-xs font-semibold">Recent members</p>
        <div className="mt-3 space-y-3">
          {["Alex Morgan", "Jamie Lee", "Sam Taylor"].map((name, index) => (
            <div key={name} className="flex items-center gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-color_3 text-[10px] font-bold">{name.split(" ").map((part) => part[0]).join("")}</span>
              <div><p className="text-xs font-semibold">{name}</p><p className="text-[10px] text-color_5">{index === 0 ? "Owner" : "Member"}</p></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  return (
    <DashboardLabShell
      brandName="MainApp"
      brandSubtitle="Dashboard Lab"
      title={activeTab === "activity" ? "Activity" : activeTab === "reports" ? "Reports" : activeTab === "settings" ? "Settings" : "Workspace overview"}
      eyebrow="Experimental workspace"
      description="A safe playground for testing the new shared dashboard shell."
      navGroups={navGroups}
      subTabs={tabs}
      tabParam="tab"
      brandAccent={accent}
      breadcrumbs={<div className="flex items-center gap-2 text-[11px] text-color_5"><span>MainApp</span><span>/</span><span>Dashboard Lab</span><span>/</span><strong className="text-color_4">{activeTab}</strong></div>}
      searchSlot={showSearch ? <div className="hidden items-center gap-2 rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 sm:flex"><Search size={14} /> Search <kbd className="ml-4 rounded border border-color_3 px-1.5 py-0.5 text-[10px]"><Command size={10} /></kbd></div> : undefined}
      headerActions={<button type="button" className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-white" style={{ backgroundColor: "var(--dashboard-lab-accent)" }}><Plus size={14} /> New item</button>}
      sidebarTop={showSidebarTop ? <div className="flex items-center justify-between rounded-lg bg-color_1 px-3 py-2"><span className="text-[10px] font-bold uppercase tracking-wide text-color_5">Test workspace</span><span className="rounded-full bg-emerald-500/10 px-2 py-1 text-[9px] font-bold text-emerald-600">LAB</span></div> : undefined}
      sidebarFooter={<div className="flex items-center gap-2 px-1"><span className="flex h-8 w-8 items-center justify-center rounded-full bg-color_3 text-[10px] font-bold">DL</span><div><p className="text-xs font-semibold">Demo user</p><p className="text-[10px] text-color_5">Super admin preview</p></div><ChevronDown size={14} className="ml-auto text-color_5" /></div>}
      bannerSlot={showBanner ? <div className="flex items-center gap-3 rounded-xl border border-color_3 bg-color_2 px-4 py-3 text-xs"><Bell size={15} className="shrink-0 text-color_6" /><span className="flex-1">You are viewing the new dashboard in a test space. Existing dashboards are untouched.</span><button type="button" onClick={() => setShowBanner(false)} className="font-semibold text-color_5 hover:text-color_4">Dismiss</button></div> : undefined}
      rightDrawerSlot={rightDrawer}
      footerSlot={<div className="flex items-center justify-between"><span>Dashboard Lab · Test data only</span><span>Prototype v0.1</span></div>}
      features={features}
    >
      <div className="space-y-7">
        <section className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-color_5">Monday, November 30</p>
            <h2 className="mt-1 text-xl font-bold">Good morning, Demo User</h2>
            <p className="mt-1 text-sm text-color_5">Here is what is happening in your workspace today.</p>
          </div>
          <div className="flex items-center gap-2 rounded-lg border border-color_3 bg-color_2 px-3 py-2 text-xs text-color_5"><CalendarDays size={14} /> Last 30 days</div>
        </section>

        {activeTab === "overview" && (
          <>
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <MetricCard label="Active projects" value="24" change="+12.5%" icon={Boxes} />
              <MetricCard label="Team members" value="128" change="+4.2%" icon={Users} />
              <MetricCard label="Tasks completed" value="1,842" change="+8.1%" icon={Check} />
              <MetricCard label="Open reports" value="16" change="+2 this week" icon={FileText} />
            </section>
            <section className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(260px,1fr)]">
              <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
                <div className="flex items-center justify-between"><div><h3 className="text-sm font-bold">Weekly activity</h3><p className="mt-1 text-xs text-color_5">A sample chart area for future widgets.</p></div><button type="button" className="text-xs font-semibold text-color_6">View report <ArrowUpRight size={12} className="inline" /></button></div>
                <div className="mt-6 flex h-40 items-end gap-3">
                  {[38, 55, 43, 76, 62, 88, 70, 96, 66, 82, 58, 91].map((height, index) => <div key={index} className="flex-1 rounded-t-md opacity-90" style={{ height: height + "%", backgroundColor: "var(--dashboard-lab-accent)" }} />)}
                </div>
                <div className="mt-3 flex justify-between text-[10px] text-color_5"><span>Week 1</span><span>Week 2</span><span>Week 3</span><span>Week 4</span></div>
              </div>
              <div className="rounded-2xl border border-color_3 bg-color_2 p-5">
                <h3 className="text-sm font-bold">Recent updates</h3>
                <div className="mt-4 space-y-4">
                  {["New project created", "Report shared with team", "Workspace settings changed"].map((item, index) => <div key={item} className="flex gap-3"><span className="mt-1 h-2 w-2 rounded-full" style={{ backgroundColor: "var(--dashboard-lab-accent)" }} /><div><p className="text-xs font-semibold">{item}</p><p className="mt-1 text-[10px] text-color_5">{index + 2} hours ago</p></div></div>)}
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === "activity" && <section className="rounded-2xl border border-color_3 bg-color_2 p-5"><h3 className="text-sm font-bold">Activity feed</h3><p className="mt-1 text-xs text-color_5">This view changes through the URL query string.</p><div className="mt-5 space-y-3">{["Product catalog updated", "New team member invited", "Monthly report generated", "Workspace theme changed", "Order status synced"].map((item, index) => <div key={item} className="flex items-center justify-between border-b border-color_3 pb-3 text-xs"><span>{item}</span><span className="text-color_5">{index + 1}h ago</span></div>)}</div></section>}

        {activeTab === "reports" && <section className="rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex items-center gap-2"><BarChart3 size={17} /><h3 className="text-sm font-bold">Reports</h3></div><p className="mt-2 text-sm text-color_5">A separate tab with a shareable URL. Refresh the page or use browser Back to test navigation.</p></section>}

        {activeTab === "settings" && <section className="rounded-2xl border border-color_3 bg-color_2 p-5"><div className="flex items-center gap-2"><Settings2 size={17} /><h3 className="text-sm font-bold">Workspace settings</h3></div><p className="mt-2 text-sm text-color_5">This view is reachable from the sidebar, even though it is not in the secondary tabs.</p></section>}

        <section className="rounded-2xl border border-color_3 bg-color_2 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div><h3 className="text-sm font-bold">Props playground</h3><p className="mt-1 text-xs text-color_5">Switch shell features on and off. Watch the layout adapt without changing the page.</p></div>
            <span className="rounded-full bg-color_3 px-3 py-1 text-[10px] font-bold">{enabledCount} features enabled</span>
          </div>
          <div className="mt-5 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {testCases.map((item) => (
              <button key={item.key} type="button" aria-pressed={!!features[item.key]} onClick={() => toggleFeature(item.key)} className={"flex items-center justify-between rounded-lg border px-3 py-2.5 text-left text-xs font-semibold transition " + (features[item.key] ? "border-color_6 bg-color_1" : "border-color_3 bg-color_1/40 text-color_5")}>
                {item.label}<span className={"h-2 w-2 rounded-full " + (features[item.key] ? "bg-emerald-500" : "bg-color_3")} />
              </button>
            ))}
          </div>
          <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-color_3 pt-4">
            <span className="text-xs font-semibold">Brand accent</span>
            {["var(--color-color_6)", "#2563eb", "#0f766e", "#c2410c", "#7c3aed"].map((color) => <button key={color} type="button" aria-label={"Set accent " + color} onClick={() => setAccent(color)} className="h-7 w-7 rounded-full border-2 border-color_3" style={{ backgroundColor: color }} />)}
            <button type="button" onClick={() => setShowBanner((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showBanner ? "Hide" : "Show"} banner slot</button>
            <button type="button" onClick={() => setShowSidebarTop((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSidebarTop ? "Hide" : "Show"} sidebar slot</button>
            <button type="button" onClick={() => setShowSearch((value) => !value)} className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold">{showSearch ? "Hide" : "Show"} search slot</button>
          </div>
        </section>

        <section className="rounded-2xl border border-dashed border-color_3 p-5">
          <div className="flex items-start gap-3"><CircleHelp size={17} className="mt-0.5 shrink-0 text-color_5" /><div><h3 className="text-sm font-bold">What this page tests</h3><p className="mt-1 text-xs leading-5 text-color_5">Persistent shell, independent content scrolling, optional regions, URL tabs, responsive navigation, collapsible sidebar, and scoped branding. All records on this page are fake.</p></div></div>
        </section>
      </div>
    </DashboardLabShell>
  );
}
