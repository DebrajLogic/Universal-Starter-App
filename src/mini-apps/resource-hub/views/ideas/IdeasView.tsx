// SA-GATHER-IDEAS-VIEW
// Keep raw ideas easy to find before they turn into bigger projects.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function IdeasView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-GATHER-IDEAS-VIEW" className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Ideas</h2>
        <p className="mt-1 text-sm text-muted-foreground">Loose thoughts, sparks, and plans. Sort them when you're ready.</p>
      </div>
      <ResourceGrid
        {...props}
        resources={props.resources.filter((item) => item.type === "idea" && item.status !== "trash")}
        emptyTitle="No ideas captured yet"
        emptyDescription="Catch the next idea before it disappears."
      />
    </section>
  );
}
