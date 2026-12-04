import { FileText, FolderOpen, Inbox, StickyNote } from "lucide-react";
import type { ResourceCollectionRecord, ResourceRecord } from "../../shared/types/resource.types";
import { ResourceListView } from "../shared/ResourceListView";

type Props = {
  resources: ResourceRecord[];
  collections: ResourceCollectionRecord[];
  onEdit: (resource: ResourceRecord) => void;
  onFavorite: (id: string) => void;
  onStatusChange: (id: string, status: "inbox" | "library" | "trash") => void;
  onDelete: (id: string) => void;
  onAssignCollection: (resourceId: string, collectionId: string, include: boolean) => void;
};

// COMPONENT INSPECTOR: Keep this label tied to the Resource Hub overview.
export function OverviewView(props: Props) {
  const active = props.resources.filter((item) => item.status !== "trash");
  const stats = [
    { label: "Saved items", value: active.length, icon: FolderOpen },
    { label: "In your Inbox", value: active.filter((item) => item.status === "inbox").length, icon: Inbox },
    { label: "Files", value: active.filter((item) => item.kind === "file").length, icon: FileText },
    { label: "Notes", value: active.filter((item) => item.kind === "note").length, icon: StickyNote },
  ];
  return <section data-component-id="RH-OVERVIEW-VIEW" data-inspector-name="Resource Hub Overview" data-source="src/mini-apps/resource-hub/views/dashboard/OverviewView.tsx" className="space-y-7">
    <div className="rounded-3xl border border-color_3 bg-gradient-to-br from-color_6/20 via-color_2 to-color_2 p-6 sm:p-8"><p className="text-xs font-bold uppercase tracking-[0.16em] text-color_6">Your personal library</p><h2 className="mt-2 max-w-2xl text-2xl font-bold tracking-tight sm:text-3xl">Keep the useful stuff. Find it when you need it.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-color_5">Save files, links, and notes. Add tags. Build collections around the things you want to keep close.</p></div>
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">{stats.map((stat) => { const Icon = stat.icon; return <div key={stat.label} className="rounded-2xl border border-color_3 bg-color_2 p-4"><div className="flex items-center justify-between gap-2 text-xs text-color_5"><span>{stat.label}</span><Icon size={16} /></div><p className="mt-3 text-2xl font-bold tabular-nums">{stat.value}</p></div>; })}</div>
    <ResourceListView title="Recently captured" description="Your latest files, links, and notes." resources={active.slice().sort((a,b) => (b.created_at || "").localeCompare(a.created_at || "")).slice(0,6)} collections={props.collections} emptyTitle="Your library starts here" emptyDescription="Save a file, paste a useful link, or write a quick note. Your first item appears here." onEdit={props.onEdit} onFavorite={props.onFavorite} onStatusChange={props.onStatusChange} onDelete={props.onDelete} onAssignCollection={props.onAssignCollection} />
  </section>;
}
