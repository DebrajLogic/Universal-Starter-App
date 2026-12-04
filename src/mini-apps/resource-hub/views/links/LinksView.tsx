// SA-GATHER-LINKS-VIEW
// Keep useful web pages beside the notes and ideas they support.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function LinksView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-GATHER-LINKS-VIEW" className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Links</h2>
        <p className="mt-1 text-sm text-muted-foreground">Articles, tools, videos, and pages worth keeping.</p>
      </div>
      <ResourceGrid
        {...props}
        resources={props.resources.filter((item) => item.type === "link" && item.status !== "trash")}
        emptyTitle="No links saved yet"
        emptyDescription="Save a page now. Decide where it belongs later."
      />
    </section>
  );
}
