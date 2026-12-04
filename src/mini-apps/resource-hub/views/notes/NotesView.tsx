// SA-GATHER-NOTES-VIEW
// Bring written notes together without mixing them with links or uploads.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function NotesView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-GATHER-NOTES-VIEW" className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Notes</h2>
        <p className="mt-1 text-sm text-muted-foreground">Brain dumps, thoughts, and longer writing.</p>
      </div>
      <ResourceGrid
        {...props}
        layout="list"
        resources={props.resources.filter((item) => item.type === "note" && item.status !== "trash")}
        emptyTitle="No notes yet"
        emptyDescription="Get a thought out of your head. You can shape it later."
      />
    </section>
  );
}
