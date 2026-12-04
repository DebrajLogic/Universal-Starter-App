// SA-RESOURCE-HUB-INBOX-VIEW
// Give new saves a clear place to wait before they join the library.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function InboxView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-RESOURCE-HUB-INBOX-VIEW" className="space-y-5">
      <div><h2 className="text-lg font-semibold">Your inbox</h2><p className="mt-1 text-sm text-muted-foreground">New saves land here. Move them to your library when they are ready.</p></div>
      <ResourceGrid {...props} resources={props.resources.filter((item) => item.status === "inbox")} emptyTitle="Your inbox is clear" emptyDescription="New links, notes, and files will wait here until you sort them." />
    </section>
  );
}