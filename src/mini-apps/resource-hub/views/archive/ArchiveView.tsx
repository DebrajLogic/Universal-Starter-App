// SA-GATHER-ARCHIVE-VIEW
// Keep finished or quiet captures out of the way without deleting them.
import { Archive } from "lucide-react";
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function ArchiveView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-GATHER-ARCHIVE-VIEW" className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Archive</h2>
        <p className="mt-1 text-sm text-muted-foreground">Keep older captures safe without keeping them in your daily flow.</p>
      </div>
      {props.resources.some((item) => item.status === "archive") ? (
        <ResourceGrid
          {...props}
          showAdd={false}
          resources={props.resources.filter((item) => item.status === "archive")}
        />
      ) : (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
          <Archive className="size-8 text-primary" />
          <h3 className="mt-4 font-semibold">Your archive is clear</h3>
          <p className="mt-1 text-sm text-muted-foreground">Move a capture here when you want to keep it out of the way.</p>
        </div>
      )}
    </section>
  );
}
