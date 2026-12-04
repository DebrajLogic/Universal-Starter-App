// SA-RESOURCE-HUB-FAVORITES-VIEW
// Keep the links, files, and notes you reach for most within easy reach.
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function FavoritesView(props: ResourceHubViewProps) {
  return (
    <section data-component-id="SA-RESOURCE-HUB-FAVORITES-VIEW" className="space-y-5">
      <div><h2 className="text-lg font-semibold">Favorites</h2><p className="mt-1 text-sm text-muted-foreground">Your most useful resources, ready when you need them.</p></div>
      <ResourceGrid {...props} showAdd={false} resources={props.resources.filter((item) => item.isFavorite && item.status !== "trash")} emptyTitle="No favorites yet" emptyDescription="Star a resource to keep it close." />
    </section>
  );
}