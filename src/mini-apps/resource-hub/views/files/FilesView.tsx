// SA-GATHER-FILES-VIEW
// Bring documents, images, and audio captures together in one place.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

const FILE_TYPES = new Set(["file", "image", "audio"]);

export function FilesView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-GATHER-FILES-VIEW" className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Files</h2>
        <p className="mt-1 text-sm text-muted-foreground">PDFs, images, audio, and other files you collect.</p>
      </div>
      <ResourceGrid
        {...props}
        resources={props.resources.filter((item) => FILE_TYPES.has(item.type) && item.status !== "trash")}
        emptyTitle="No files yet"
        emptyDescription="Drop in a document, image, or audio recording."
      />
    </section>
  );
}
