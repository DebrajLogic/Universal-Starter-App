// SA-RESOURCE-HUB-NOTES-VIEW
// Bring every written thought together, whether it is sorted or not.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function NotesView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-RESOURCE-HUB-NOTES-VIEW" className="space-y-5">
      <div><h2 className="text-lg font-semibold">Your notes</h2><p className="mt-1 text-sm text-muted-foreground">Quick thoughts, reminders, and ideas in one place.</p></div>
      <ResourceGrid {...props} resources={props.resources.filter((item) => item.type === "note" && item.status !== "trash")} emptyTitle="No notes yet" emptyDescription="Capture an idea before it slips away." />
    </section>
  );
}