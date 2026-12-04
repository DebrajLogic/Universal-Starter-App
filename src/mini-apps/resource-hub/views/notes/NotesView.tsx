import { ResourceListView } from "../shared/ResourceListView";

type Props = Omit<Parameters<typeof ResourceListView>[0], "title" | "description" | "emptyTitle" | "emptyDescription">;

// COMPONENT INSPECTOR: Keep this label tied to the Notes tab.
export function NotesView(props: Props) {
  return <div data-component-id="RH-NOTES-VIEW" data-inspector-name="Resource Hub Notes View" data-source="src/mini-apps/resource-hub/views/notes/NotesView.tsx"><ResourceListView {...props} title="Notes" description="Thoughts, plans, and reminders you save along the way." emptyTitle="No notes yet" emptyDescription="Write a quick note and keep it beside the rest of your resources." /></div>;
}
