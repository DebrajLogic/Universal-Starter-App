import type { ResourceCollectionRecord, ResourceRecord } from "../../shared/types/resource.types";
import { ResourceListView } from "../shared/ResourceListView";

type Props = Omit<Parameters<typeof ResourceListView>[0], "title" | "description" | "emptyTitle" | "emptyDescription">;

// COMPONENT INSPECTOR: Keep this label tied to the Library tab.
export function LibraryView(props: Props) {
  return <div data-component-id="RH-LIBRARY-VIEW" data-inspector-name="Resource Hub Library View" data-source="src/mini-apps/resource-hub/views/library/LibraryView.tsx"><ResourceListView {...props} title="My Library" description="Everything you have moved out of your Inbox." emptyTitle="Your library is empty" emptyDescription="Move an item from your Inbox when you are ready to keep it here." /></div>;
}
