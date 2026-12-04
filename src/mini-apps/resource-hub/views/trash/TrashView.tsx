// SA-RESOURCE-HUB-TRASH-VIEW
// Let people recover a mistake before they delete a resource for good.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function TrashView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-RESOURCE-HUB-TRASH-VIEW" className="space-y-5">
      <div><h2 className="text-lg font-semibold">Trash</h2><p className="mt-1 text-sm text-muted-foreground">Restore anything you still need. Permanent deletes cannot be undone.</p></div>
      <ResourceGrid {...props} mode="trash" showAdd={false} resources={props.resources.filter((item) => item.status === "trash")} emptyTitle="Trash is empty" emptyDescription="Resources you remove will stay here until you delete them forever." />
    </section>
  );
}