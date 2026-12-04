import { ResourceListView } from "../shared/ResourceListView";

type Props = Omit<Parameters<typeof ResourceListView>[0], "title" | "description" | "emptyTitle" | "emptyDescription">;

// COMPONENT INSPECTOR: Keep this label tied to the Favorites tab.
export function FavoritesView(props: Props) {
  return <div data-component-id="RH-FAVORITES-VIEW" data-inspector-name="Resource Hub Favorites View" data-source="src/mini-apps/resource-hub/views/favorites/FavoritesView.tsx"><ResourceListView {...props} title="Favorites" description="The files, links, and notes you want to reach first." emptyTitle="No favorites yet" emptyDescription="Tap the heart on any resource to keep it close." /></div>;
}
