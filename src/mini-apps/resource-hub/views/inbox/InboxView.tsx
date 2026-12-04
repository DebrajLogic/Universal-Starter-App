// SA-RESOURCE-HUB-INBOX-VIEW
// Give new saves a clear place to wait before they join the library.
import { useMemo, useState } from "react";
import { Tabs, TabsList, TabsTrigger } from "../../components/ui/tabs";
import { Badge } from "../../components/ui/badge";
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function InboxView(props: ResourceHubViewProps) {
  const [filter, setFilter] = useState("all");
  const inbox = useMemo(() => props.resources.filter((item) => item.status === "inbox"), [props.resources]);
  const filtered = useMemo(() => filter === "all" ? inbox : inbox.filter((item) => item.type === filter), [filter, inbox]);
  const filters = [
    { id: "all", label: "All", count: inbox.length },
    { id: "note", label: "Notes", count: inbox.filter((item) => item.type === "note").length },
    { id: "idea", label: "Ideas", count: inbox.filter((item) => item.type === "idea").length },
    { id: "tip", label: "Tips", count: inbox.filter((item) => item.type === "tip").length },
    { id: "link", label: "Links", count: inbox.filter((item) => item.type === "link").length },
  ];

  return (
    <section data-component-id="SA-RESOURCE-HUB-INBOX-VIEW" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Your inbox</h2><p className="mt-1 text-sm text-muted-foreground">Triage new saves. Keep what matters and move the rest.</p></div>
        <Badge variant="secondary">{inbox.length} waiting</Badge>
      </div>
      <Tabs value={filter} onValueChange={setFilter}>
        <TabsList className="h-auto max-w-full flex-wrap justify-start">
          {filters.map((item) => <TabsTrigger key={item.id} value={item.id} className="gap-2">{item.label}<span className="text-[10px] text-muted-foreground">{item.count}</span></TabsTrigger>)}
        </TabsList>
      </Tabs>
      <ResourceGrid {...props} resources={filtered} emptyTitle={filter === "all" ? "Your inbox is clear" : `No ${filter} captures waiting`} emptyDescription="New links, notes, tips, and files will wait here until you sort them." />
    </section>
  );
}