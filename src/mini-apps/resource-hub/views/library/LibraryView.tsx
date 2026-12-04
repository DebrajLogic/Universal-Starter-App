// SA-RESOURCE-HUB-LIBRARY-VIEW
// Show the resources you have sorted and want to keep close.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function LibraryView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-RESOURCE-HUB-LIBRARY-VIEW" className="space-y-5">
      <div><h2 className="text-lg font-semibold">Your library</h2><p className="mt-1 text-sm text-muted-foreground">Everything you have saved and sorted.</p></div>
      <ResourceGrid {...props} showAdd={false} resources={props.resources.filter((item) => item.status === "active")} emptyTitle="Nothing in your library yet" emptyDescription="Move items from your inbox when you are ready to keep them here." />
    </section>
  );
}