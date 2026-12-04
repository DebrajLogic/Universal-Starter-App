"use client";

// SA-RESOURCE-HUB-MAIN-WORKSPACE
// Keep navigation, search, and live resource state in one fast client shell.
import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { Bookmark, FileText, Folder, Inbox, LayoutDashboard, Library, Menu, Plus, Search, Star, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Separator } from "../../components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../../components/ui/sheet";
import { ResourceEditorDialog } from "../../features/resources/components/ResourceEditorDialog";
import { createResource, permanentlyDeleteResource, setResourceStatus, toggleResourceFavorite, updateResource } from "../../features/resources/resources.actions";
import { createCollection, deleteCollection, updateCollection } from "../../features/collections/collections.actions";
import type { ResourceCollectionRecord, ResourceRecord, ResourceStatus } from "../../features/resources/resource.types";
import type { ResourceEditorValues, ResourceHubViewProps } from "../types/view.types";
import { DashboardView } from "../../views/dashboard/DashboardView";
import { InboxView } from "../../views/inbox/InboxView";
import { LibraryView } from "../../views/library/LibraryView";
import { CollectionsView } from "../../views/collections/CollectionsView";
import { NotesView } from "../../views/notes/NotesView";
import { FavoritesView } from "../../views/favorites/FavoritesView";
import { TrashView } from "../../views/trash/TrashView";

type NavItem = { id: string; label: string; icon: LucideIcon; description: string };
const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard, description: "Your workspace at a glance" },
  { id: "inbox", label: "Inbox", icon: Inbox, description: "New saves waiting to be sorted" },
  { id: "library", label: "Library", icon: Library, description: "Everything you have organized" },
  { id: "collections", label: "Collections", icon: Folder, description: "Groups for your best finds" },
  { id: "notes", label: "Notes", icon: FileText, description: "Thoughts and ideas" },
  { id: "favorites", label: "Favorites", icon: Star, description: "Your most useful resources" },
  { id: "trash", label: "Trash", icon: Trash2, description: "Items you have removed" },
];

type ResourceHubClientProps = {
  userName: string;
  userEmail: string;
  slug: string[];
  initialResources: ResourceRecord[];
  initialCollections: ResourceCollectionRecord[];
};

function getActiveView(slug: string[]) {
  const requested = slug[0] || "dashboard";
  return NAV_ITEMS.some((item) => item.id === requested) ? requested : "dashboard";
}

function getInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
}

function ResourceHubSidebar({
  activeView, userName, userEmail, inboxCount, onAddResource, onNavigate,
}: {
  activeView: string;
  userName: string;
  userEmail: string;
  inboxCount: number;
  onAddResource: () => void;
  onNavigate?: () => void;
}) {
  return (
    <aside data-component-id="SA-RESOURCE-HUB-SIDEBAR" className="flex h-full flex-col">
      <Link href="/resource_hub" className="flex items-center gap-3 px-5 py-6" onClick={onNavigate}>
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"><Bookmark className="size-5" /></div>
        <div><p className="text-[15px] font-semibold tracking-tight">Gather</p><p className="text-[11px] text-muted-foreground">Your resource space</p></div>
      </Link>
      <div className="px-3 pb-3"><Button className="w-full justify-start shadow-sm" onClick={onAddResource}><Plus /> Add resource</Button></div>
      <Separator />
      <nav aria-label="Resource Hub navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">Workspace</p>
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeView === id;
          return (
            <Link key={id} href={id === "dashboard" ? "/resource_hub" : `/resource_hub/${id}`} onClick={onNavigate} aria-current={isActive ? "page" : undefined} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${isActive ? "bg-accent text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
              <Icon className="size-[17px]" /><span className="flex-1">{label}</span>
              {id === "inbox" && inboxCount > 0 && <Badge variant="secondary">{inboxCount}</Badge>}
            </Link>
          );
        })}
      </nav>
      <Separator />
      <div className="flex items-center gap-3 p-4">
        <Avatar><AvatarFallback>{getInitials(userName)}</AvatarFallback></Avatar>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{userName}</p><p className="truncate text-xs text-muted-foreground">{userEmail}</p></div>
      </div>
    </aside>
  );
}

export function ResourceHubClient({ userName, userEmail, slug, initialResources, initialCollections }: ResourceHubClientProps) {
  const activeView = getActiveView(slug);
  const activeNav = NAV_ITEMS.find((item) => item.id === activeView) ?? NAV_ITEMS[0];
  const [resources, setResources] = useState(initialResources);
  const [collections, setCollections] = useState(initialCollections);
  const [search, setSearch] = useState("");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceRecord | null>(null);
  const [notice, setNotice] = useState("");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return resources;
    return resources.filter((resource) => [
      resource.title, resource.description, resource.url, resource.content,
      ...resource.tags,
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)));
  }, [resources, search]);

  const openEditor = (resource?: ResourceRecord) => {
    setEditingResource(resource ?? null);
    setIsEditorOpen(true);
  };
  const inboxCount = resources.filter((item) => item.status === "inbox").length;

  async function handleSaveResource(values: ResourceEditorValues) {
    startTransition(async () => {
      try {
        if (values.file) {
          const formData = new FormData();
          formData.append("file", values.file);
          formData.append("title", values.title);
          formData.append("description", values.description);
          formData.append("tags", JSON.stringify(values.tags));
          formData.append("collectionIds", JSON.stringify(values.collectionIds));
          const response = await fetch("/api/resource-hub/upload", {
            method: "POST",
            body: formData,
          });
          const result = await response.json() as {
            ok?: boolean;
            resource?: ResourceRecord;
            error?: string;
          };
          if (!response.ok || !result.ok || !result.resource) {
            throw new Error(result.error || "The file could not be saved.");
          }
          setResources((current) => [result.resource!, ...current]);
        } else if (editingResource) {
          const saved = await updateResource(editingResource.id, {
            title: values.title,
            description: values.description,
            tags: values.tags,
            collectionIds: values.collectionIds,
            collectionId: values.collectionIds[0] ?? null,
            content: values.content,
            document: values.document,
            codeLanguage: values.codeLanguage,
            taskStatus: values.taskStatus,
            dueAt: values.dueAt,
            sourceTitle: values.sourceTitle,
            sourceUrl: values.sourceUrl,
          });
          setResources((current) => current.map((item) =>
            item.id === saved.id ? saved : item
          ));
        } else {
          if (values.type === "file" || values.type === "image" || values.type === "audio") {
            throw new Error("Choose a file before saving this capture.");
          }
          const saved = await createResource({
            title: values.title,
            description: values.description,
            type: values.type,
            url: values.url,
            content: values.content,
            document: values.document,
            tags: values.tags,
            collectionIds: values.collectionIds,
            codeLanguage: values.codeLanguage,
            taskStatus: values.taskStatus,
            dueAt: values.dueAt,
            sourceTitle: values.sourceTitle,
            sourceUrl: values.sourceUrl,
          });
          setResources((current) => [saved, ...current]);
        }
        setIsEditorOpen(false);
        setEditingResource(null);
        setNotice("Capture saved.");
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "The capture could not be saved.");
      }
    });
  }

  function handleSetStatus(resource: ResourceRecord, status: ResourceStatus) {
    startTransition(async () => {
      try {
        await setResourceStatus(resource.id, status);
        setResources((current) => current.map((item) => item.id === resource.id ? { ...item, status } : item));
        setNotice(status === "trash" ? "Moved to Trash." : status === "inbox" ? "Moved to Inbox." : "Moved to Library.");
      } catch (error) { setNotice(error instanceof Error ? error.message : "The resource could not be moved."); }
    });
  }

  function handleFavorite(resource: ResourceRecord) {
    startTransition(async () => {
      try {
        const isFavorite = await toggleResourceFavorite(resource.id);
        setResources((current) => current.map((item) => item.id === resource.id ? { ...item, isFavorite } : item));
      } catch (error) { setNotice(error instanceof Error ? error.message : "The favorite could not be changed."); }
    });
  }

  function handleDeleteResource(resource: ResourceRecord) {
    startTransition(async () => {
      try {
        await permanentlyDeleteResource(resource.id);
        setResources((current) => current.filter((item) => item.id !== resource.id));
        setNotice("Resource deleted.");
      } catch (error) { setNotice(error instanceof Error ? error.message : "The resource could not be deleted."); }
    });
  }

  async function handleCreateCollection(input: { name: string; description: string }) {
    const saved = await createCollection(input);
    setCollections((current) => [...current, saved].sort((a, b) => a.name.localeCompare(b.name)));
    setNotice("Collection created.");
  }

  async function handleUpdateCollection(id: string, input: { name?: string; description?: string }) {
    const saved = await updateCollection(id, input);
    setCollections((current) => current.map((item) => item.id === id ? saved : item).sort((a, b) => a.name.localeCompare(b.name)));
    setNotice("Collection updated.");
  }

  async function handleDeleteCollection(id: string) {
    await deleteCollection(id);
    setCollections((current) => current.filter((item) => item.id !== id));
    setResources((current) => current.map((item) => {\n      const collectionIds = (item.collectionIds ?? (item.collectionId ? [item.collectionId] : [])).filter((value) => value !== id);\n      return { ...item, collectionIds, collectionId: collectionIds[0] ?? null };\n    }));
    setNotice("Collection deleted. Your resources are safe.");
  }

  const viewProps: ResourceHubViewProps = {
    resources: filteredResources,
    collections,
    isPending,
    onAddResource: () => openEditor(),
    onEditResource: openEditor,
    onToggleFavorite: handleFavorite,
    onSetStatus: handleSetStatus,
    onDeleteResource: handleDeleteResource,
    onCreateCollection: handleCreateCollection,
    onUpdateCollection: handleUpdateCollection,
    onDeleteCollection: handleDeleteCollection,
  };

  const view = activeView === "inbox" ? <InboxView {...viewProps} />
    : activeView === "library" ? <LibraryView {...viewProps} />
    : activeView === "collections" ? <CollectionsView {...viewProps} />
    : activeView === "notes" ? <NotesView {...viewProps} />
    : activeView === "favorites" ? <FavoritesView {...viewProps} />
    : activeView === "trash" ? <TrashView {...viewProps} />
    : <DashboardView {...viewProps} />;

  return (
      <div data-component-id="SA-RESOURCE-HUB-WORKSPACE" className="resource-hub-theme min-h-svh">
        <div className="mx-auto flex min-h-svh max-w-[1680px]">
          <div className="hidden w-[250px] shrink-0 border-r bg-card lg:block">
            <ResourceHubSidebar activeView={activeView} userName={userName} userEmail={userEmail} inboxCount={inboxCount} onAddResource={() => openEditor()} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <header data-mini-app-header className="sticky top-0 z-30 flex min-h-[72px] items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6 lg:px-8">
              <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
                <SheetTrigger asChild><Button variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation"><Menu /></Button></SheetTrigger>
                <SheetContent side="left" className="p-0 lg:hidden">
                  <SheetHeader className="sr-only"><SheetTitle>Resource Hub navigation</SheetTitle></SheetHeader>
                  <ResourceHubSidebar activeView={activeView} userName={userName} userEmail={userEmail} inboxCount={inboxCount} onAddResource={() => { setIsMobileNavOpen(false); openEditor(); }} onNavigate={() => setIsMobileNavOpen(false)} />
                </SheetContent>
              </Sheet>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground">Workspace</p>
                <h1 className="truncate text-base font-semibold tracking-tight">{activeNav.label}</h1>
              </div>
              <div className="relative hidden w-full max-w-xs sm:block">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input aria-label="Search resources" placeholder="Search everything..." className="h-9 bg-card pl-9" value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <Button onClick={() => openEditor()} className="shrink-0"><Plus /><span className="hidden sm:inline">Add resource</span><span className="sm:hidden">Add</span></Button>
            </header>
            <div data-mini-app-header className="border-b px-4 py-2 sm:hidden">
              <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search resources" placeholder="Search everything..." className="h-9 bg-card pl-9" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
            </div>
            <main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              <div className="mx-auto max-w-7xl">
                <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
                  <div><p className="text-sm text-muted-foreground">{activeNav.description}</p>{activeView === "dashboard" && <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Good to see you, {userName.split(" ")[0]}.</h2>}</div>
                  {search && <Badge variant="secondary">{filteredResources.length} matches</Badge>}
                </div>
                {notice && <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 text-sm"><span>{notice}</span><Button variant="ghost" size="sm" onClick={() => setNotice("")}>Dismiss</Button></div>}
                {view}
              </div>
            </main>
            <footer data-mini-app-footer className="border-t px-4 py-4 text-center text-xs text-muted-foreground">Gather · A little more room for the things that matter.</footer>
          </div>
        </div>
        <ResourceEditorDialog open={isEditorOpen} isSaving={isPending} initialResource={editingResource} collections={collections} onOpenChange={(open) => { setIsEditorOpen(open); if (!open) setEditingResource(null); }} onSave={handleSaveResource} />
      </div>
  );
}