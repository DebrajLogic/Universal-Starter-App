// SA-GATHER-INTAKE-DESTINATIONS-PANEL
// Give captured blocks clear destinations without mixing destination UI into editor state.
import { useMemo, type DragEvent as ReactDragEvent } from "react";
import { BookOpen, Folder, Plus, Search } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Input } from "../../../components/ui/input";
import type { ResourceCollectionRecord } from "../../resources/resource.types";
import type { KnowledgePageRecord } from "../../knowledge-pages/knowledge-page.types";

type Destination = { collectionId?: string; knowledgePageId?: string; isFavorite?: boolean };
type IntakeDestinationsPanelProps = {
  collections: ResourceCollectionRecord[];
  knowledgePages: KnowledgePageRecord[];
  search: string;
  onSearchChange: (value: string) => void;
  panelTab: "articles" | "collections";
  onPanelTabChange: (value: "articles" | "collections") => void;
  selectedText: string;
  onCaptureSelectedText: (destination: Destination) => void;
  onDrop: (event: ReactDragEvent<HTMLElement>, destination: Destination) => void;
};

export function IntakeDestinationsPanel({
  collections, knowledgePages, search, onSearchChange, panelTab,
  onPanelTabChange, selectedText, onCaptureSelectedText, onDrop,
}: IntakeDestinationsPanelProps) {
  const filteredCollections = useMemo(() => {
    const query = search.trim().toLowerCase();
    return collections.filter((item) => !query || `${item.name} ${item.description}`.toLowerCase().includes(query));
  }, [collections, search]);
  const filteredPages = useMemo(() => {
    const query = search.trim().toLowerCase();
    return knowledgePages.filter((item) => !query || `${item.title} ${item.description} ${JSON.stringify(item.document ?? {})}`.toLowerCase().includes(query));
  }, [knowledgePages, search]);

  function dropProps(destination: Destination) {
    return {
      onDragOver: (event: ReactDragEvent<HTMLElement>) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      },
      onDrop: (event: ReactDragEvent<HTMLElement>) => onDrop(event, destination),
    };
  }

  return (
    <aside data-component-id="SA-GATHER-INTAKE-DESTINATIONS-PANEL" className="flex h-full min-h-0 flex-col border-l border-border bg-card">
      <div className="border-b border-border p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Send a thought somewhere</p>
        <h2 className="mt-1 font-semibold">Your destinations</h2>
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => onSearchChange(event.target.value)} placeholder="Find an article or collection..." className="h-9 pl-9" />
        </div>
        <div className="mt-3 grid grid-cols-2 rounded-lg bg-muted p-1">
          <button type="button" onClick={() => onPanelTabChange("articles")} className={`rounded-md px-2 py-1.5 text-xs font-medium ${panelTab === "articles" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>Articles</button>
          <button type="button" onClick={() => onPanelTabChange("collections")} className={`rounded-md px-2 py-1.5 text-xs font-medium ${panelTab === "collections" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>Collections</button>
        </div>
      </div>
      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
        {panelTab === "articles" ? (
          filteredPages.map((page) => (
            <div key={page.id} {...dropProps({ knowledgePageId: page.id })} className="group rounded-xl border border-border p-3 transition-colors hover:border-primary/50 hover:bg-accent/40">
              <div className="flex items-start gap-2">
                <BookOpen className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{page.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{page.description || "Knowledge Page"}</p>
                </div>
              </div>
              {selectedText && <Button size="sm" variant="ghost" className="mt-2 h-7 w-full justify-start text-xs" onMouseDown={(event) => event.preventDefault()} onClick={() => onCaptureSelectedText({ knowledgePageId: page.id })}><Plus className="size-3" /> Save selection here</Button>}
              <p className="mt-2 hidden text-[11px] text-primary group-hover:block">Drop a block to add it</p>
            </div>
          ))
        ) : (
          filteredCollections.map((collection) => (
            <div key={collection.id} {...dropProps({ collectionId: collection.id })} className="group rounded-xl border border-border p-3 transition-colors hover:border-primary/50 hover:bg-accent/40">
              <div className="flex items-start gap-2">
                <Folder className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{collection.name}</p>
                  <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{collection.description || "Collection"}</p>
                </div>
              </div>
              {selectedText && <Button size="sm" variant="ghost" className="mt-2 h-7 w-full justify-start text-xs" onMouseDown={(event) => event.preventDefault()} onClick={() => onCaptureSelectedText({ collectionId: collection.id })}><Plus className="size-3" /> Save selection here</Button>}
              <p className="mt-2 hidden text-[11px] text-primary group-hover:block">Drop a block to add it</p>
            </div>
          ))
        )}
        {panelTab === "articles" && !filteredPages.length && <p className="px-2 py-6 text-center text-sm text-muted-foreground">No matching articles yet.</p>}
        {panelTab === "collections" && !filteredCollections.length && <p className="px-2 py-6 text-center text-sm text-muted-foreground">No matching collections yet.</p>}
      </div>
      <div className="border-t border-border p-3 text-xs text-muted-foreground">
        Drag a block here. Gather saves a copy and keeps your original writing.
      </div>
    </aside>
  );
}
