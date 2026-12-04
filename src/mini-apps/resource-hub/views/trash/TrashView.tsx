import { ResourceListView } from "../shared/ResourceListView";

type Props = Omit<Parameters<typeof ResourceListView>[0], "title" | "description" | "emptyTitle" | "emptyDescription">;

// COMPONENT INSPECTOR: Keep this label tied to the Trash tab.
export function TrashView(props: Props) {
  return <div data-component-id="RH-TRASH-VIEW" data-inspector-name="Resource Hub Trash View" data-source="src/mini-apps/resource-hub/views/trash/TrashView.tsx"><ResourceListView {...props} title="Trash" description="Restore an item or remove it for good." emptyTitle="Trash is empty" emptyDescription="Items you move to Trash will wait here until you restore or delete them forever." /></div>;
}
