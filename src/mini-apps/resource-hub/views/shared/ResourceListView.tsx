import type { ResourceCollectionRecord, ResourceRecord } from "../../shared/types/resource.types";
import { ResourceCard } from "../../features/resources/components/ResourceCard";

type Props = {
  title: string;
  description: string;
  resources: ResourceRecord[];
  collections: ResourceCollectionRecord[];
  emptyTitle: string;
  emptyDescription: string;
  onEdit: (resource: ResourceRecord) => void;
  onFavorite: (id: string) => void;
  onStatusChange: (id: string, status: "inbox" | "library" | "trash") => void;
  onDelete: (id: string) => void;
  onAssignCollection: (resourceId: string, collectionId: string, include: boolean) => void;
};

// COMPONENT INSPECTOR: Keep this label tied to the shared resource list.
export function ResourceListView(props: Props) {
  return <section data-component-id="RH-RESOURCE-LIST-VIEW" data-inspector-name="Resource Hub Resource List" data-source="src/mini-apps/resource-hub/views/shared/ResourceListView.tsx" className="space-y-5">
    <div><h2 className="text-xl font-semibold text-color_4">{props.title}</h2><p className="mt-1 text-sm text-color_5">{props.description}</p></div>
    {props.resources.length ? <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{props.resources.map((resource) => <ResourceCard key={resource.id} resource={resource} collections={props.collections} onEdit={props.onEdit} onFavorite={props.onFavorite} onStatusChange={props.onStatusChange} onDelete={props.onDelete} onAssignCollection={props.onAssignCollection} />)}</div> :
      <div className="rounded-2xl border border-dashed border-color_3 bg-color_2/50 px-6 py-12 text-center"><p className="font-semibold text-color_4">{props.emptyTitle}</p><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-color_5">{props.emptyDescription}</p></div>}
  </section>;
}
