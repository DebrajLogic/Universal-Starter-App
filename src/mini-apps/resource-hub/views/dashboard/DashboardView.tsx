// SA-RESOURCE-HUB-DASHBOARD-VIEW
// Put the latest work and useful workspace counts in one quick glance.
import { ArrowRight, Bookmark, FileText, Folder, Star } from "lucide-react";
import { Button } from "../../components/ui/button";
import { Card, CardContent } from "../../components/ui/card";
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function DashboardView(props: ResourceHubViewProps) {
  const active = props.resources.filter((item) => item.status !== "trash");
  const favorites = active.filter((item) => item.isFavorite).length;
  const notes = active.filter((item) => item.type === "note").length;
  const inbox = active.filter((item) => item.status === "inbox").length;
  const stats = [
    { label: "Saved resources", value: active.length, icon: Bookmark, detail: "Across your workspace" },
    { label: "In your inbox", value: inbox, icon: ArrowRight, detail: "Waiting to be sorted" },
    { label: "Favorites", value: favorites, icon: Star, detail: "Your most useful finds" },
    { label: "Notes", value: notes, icon: FileText, detail: "Ideas worth keeping" },
  ];
  return (
    <div data-component-id="SA-RESOURCE-HUB-DASHBOARD-VIEW" className="space-y-8">
      <div className="relative overflow-hidden rounded-2xl bg-[#1e4035] px-6 py-7 text-white shadow-sm sm:px-8 sm:py-9">
        <div className="pointer-events-none absolute -right-12 -top-24 size-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-14 size-52 rounded-full border border-white/10" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100/75">Your personal library</p>
        <h2 className="mt-3 max-w-xl text-2xl font-semibold tracking-tight sm:text-3xl">Keep the good stuff close.</h2>
        <p className="mt-2 max-w-lg text-sm leading-6 text-emerald-50/75">Save links, files, and ideas. Sort them when you are ready.</p>
        <Button className="mt-5 bg-white text-[#1e4035] hover:bg-emerald-50" onClick={props.onAddResource}>Add a resource</Button>
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, detail }) => (
          <Card key={label} className="shadow-none">
            <CardContent className="p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</p>
                <Icon className="size-4 text-primary/70" />
              </div>
              <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">{value}</p>
              <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div><h2 className="text-lg font-semibold tracking-tight">Recently saved</h2><p className="mt-1 text-sm text-muted-foreground">Pick up where you left off.</p></div>
          <Button variant="ghost" size="sm" asChild><a href="/resource_hub/library">View library <ArrowRight /></a></Button>
        </div>
        <ResourceGrid {...props} resources={active.slice(0, 6)} emptyTitle="Your workspace starts here" emptyDescription="Save a link, note, or file. It will show up here." />
      </section>
    </div>
  );
}