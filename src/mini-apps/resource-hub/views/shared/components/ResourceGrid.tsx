// SA-GATHER-CAPTURE-GRID
// Reuse one responsive card layout across every capture view.
import { BookmarkPlus, Inbox } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { ResourceCard } from "./ResourceCard";
import type { ResourceHubViewProps } from "../types/view.types";

type ResourceGridProps = Pick<
  ResourceHubViewProps,
  "resources" | "collections" | "isPending" | "onEditResource" |
  "onToggleFavorite" | "onSetStatus" | "onDeleteResource" | "onAddResource" | "onSplitResource"
> & {
  mode?: "normal" | "trash";
  emptyTitle: string;
  emptyDescription: string;
  showAdd?: boolean;
  layout?: "grid" | "list";
};

export function ResourceGrid({
  resources,
  collections,
  isPending,
  mode = "normal",
  emptyTitle,
  emptyDescription,
  showAdd = true,
  layout = "grid",
  onEditResource,
  onSplitResource,
  onToggleFavorite,
  onSetStatus,
  onDeleteResource,
  onAddResource,
}: ResourceGridProps) {
  if (!resources.length) {
    return (
      <div data-component-id="SA-GATHER-CAPTURE-EMPTY-STATE" className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
        <div className="flex size-12 items-center justify-center rounded-2xl bg-secondary text-primary"><Inbox className="size-5" /></div>
        <h3 className="mt-4 text-base font-semibold">{emptyTitle}</h3>
        <p className="mt-1 max-w-sm text-sm leading-6 text-muted-foreground">{emptyDescription}</p>
        {showAdd && <Button className="mt-5" onClick={onAddResource}><BookmarkPlus /> Capture something</Button>}
      </div>
    );
  }

  const collectionNames = new Map(collections.map((collection) => [
    collection.id,
    collection.name,
  ]));

  return (
    <div data-component-id="SA-GATHER-CAPTURE-GRID" data-layout={layout} className={layout === "list" ? "grid grid-cols-1 gap-3" : "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
      {resources.map((resource) => {
        const ids = resource.collectionIds ??
          (resource.collectionId ? [resource.collectionId] : []);
        const names = ids.flatMap((id) => {
          const name = collectionNames.get(id);
          return name ? [name] : [];
        });
        return (
          <ResourceCard
            key={resource.id}
            resource={resource}
            layout={layout}
            collectionNames={names}
            mode={mode}
            isPending={isPending}
            onEditResource={onEditResource}
            onSplitResource={onSplitResource}
            onToggleFavorite={onToggleFavorite}
            onSetStatus={onSetStatus}
            onDeleteResource={onDeleteResource}
          />
        );
      })}
    </div>
  );
}
