export type CustomerAccountTab = "overview" | "orders" | "notifications" | "settings";

const TABS: Array<{ id: CustomerAccountTab; label: string }> = [
  { id: "overview", label: "Overview" },
  { id: "orders", label: "My orders" },
  { id: "notifications", label: "Notifications" },
  { id: "settings", label: "Settings" },
];

export function CustomerAccountNav({
  activeTab,
  unreadCount = 0,
  isAdmin = false,
  onSelect,
  adminHref,
}: {
  activeTab: CustomerAccountTab;
  unreadCount?: number;
  isAdmin?: boolean;
  onSelect: (tab: CustomerAccountTab) => void;
  adminHref?: string;
}) {
  return <nav className="mt-4 space-y-1 text-sm">
    {TABS.map(tab => <button key={tab.id} type="button" onClick={() => onSelect(tab.id)} aria-current={activeTab === tab.id ? "page" : undefined} className={"flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left " + (activeTab === tab.id ? "bg-color_3 font-medium" : "hover:bg-color_3")}>
      <span>{tab.label}</span>{tab.id === "notifications" && unreadCount > 0 && <span className="rounded-full bg-color_6 px-2 py-0.5 text-[10px] font-bold text-white">{unreadCount}</span>}
    </button>)}
    {isAdmin && adminHref && <a href={adminHref} className="block rounded-lg px-3 py-2.5 hover:bg-color_3">Admin panel</a>}
  </nav>;
}
