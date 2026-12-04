// SA-GATHER-EVERYTHING-VIEW
// Show every active capture in one searchable place without hiding its type.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function LibraryView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-GATHER-EVERYTHING-VIEW" className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Everything</h2>
        <p className="mt-1 text-sm text-muted-foreground">Every capture in one place. Use search, tags, and collections to narrow it down.</p>
      </div>
      <ResourceGrid
        {...props}
        showAdd={false}
        resources={props.resources.filter((item) => item.status !== "trash")}
        emptyTitle="Nothing here yet"
        emptyDescription="Capture a thought, link, file, or idea to start your space."
      />
    </section>
  );
}
