import { ResourceListView } from "../shared/ResourceListView";

type Props = Omit<Parameters<typeof ResourceListView>[0], "title" | "description" | "emptyTitle" | "emptyDescription">;

// COMPONENT INSPECTOR: Keep this label tied to the Inbox tab.
export function InboxView(props: Props) {
  return <div data-component-id="RH-INBOX-VIEW" data-inspector-name="Resource Hub Inbox View" data-source="src/mini-apps/resource-hub/views/inbox/InboxView.tsx"><ResourceListView {...props} title="Inbox" description="New items land here first. Sort them when you have a moment." emptyTitle="Nothing waiting in your Inbox" emptyDescription="Add a file, link, or note. It will show up here until you organize it." /></div>;
}
