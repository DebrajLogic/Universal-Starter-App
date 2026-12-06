"use client";

// SA-RESOURCE-HUB-MAIN-WORKSPACE
// Keep navigation, search, and live resource state in one fast client shell.
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Bookmark, BookOpen, File, FileText, Folder, Inbox, LayoutDashboard, Library, Lightbulb, Link2, Menu, Moon, Plus, Search, Star, Sun, Tags, Trash2 } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Avatar, AvatarFallback } from "../../components/ui/avatar";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Separator } from "../../components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "../../components/ui/sheet";
import { ResourceEditorDialog } from "../shared/components/ResourceEditorDialog";
import { BrainDumpSplitDialog } from "../../features/resources/components/BrainDumpSplitDialog";
import { createResource, permanentlyDeleteResource, setResourceStatus, toggleResourceFavorite, updateResource } from "../../features/resources/resources.actions";
import { createCollection, deleteCollection, updateCollection } from "../../features/collections/collections.actions";
import { addKnowledgePageItem, createKnowledgePage, deleteKnowledgePage, removeKnowledgePageItem, updateKnowledgePage } from "../../features/knowledge-pages/knowledge-pages.actions";
import type { KnowledgePageItemRecord, KnowledgePageRecord } from "../../features/knowledge-pages/knowledge-page.types";
import type { ResourceCollectionRecord, ResourceRecord, ResourceStatus, KnowledgePageRecord, KnowledgePageItemRecord, IntakeSessionRecord } from "../../shared/types";
import { ResourceRecordSchema } from "../../features/resources/resource.schema";
import type { KnowledgePageCreateInput, KnowledgePageUpdateInput, ResourceEditorValues, ResourceHubViewProps } from "../shared/types/view.types";
import { DashboardView } from "../dashboard/DashboardView";
import { InboxView } from "../inbox/InboxView";
import { LibraryView } from "../library/LibraryView";
import { CollectionsView } from "../collections/CollectionsView";
import { NotesView } from "../notes/NotesView";
import { FavoritesView } from "../favorites/FavoritesView";
import { TrashView } from "../trash/TrashView";
import { KnowledgePagesView } from "../knowledge-pages/KnowledgePagesView";
import { IdeasView } from "../ideas/IdeasView";
import { TipsView } from "../tips/TipsView";
import { LinksView } from "../links/LinksView";
import { FilesView } from "../files/FilesView";
import { ArchiveView } from "../archive/ArchiveView";
import { TagsView } from "../tags/TagsView";
import { IntakeStudioView } from "../intake/IntakeStudioView";
import { createIntakeSession, deleteIntakeSession, updateIntakeSession } from "../../features/intake/intake-sessions.actions";
import type { IntakeSessionRecord } from "../../features/intake/intake-session.types";

type NavItem = { id: string; label: string; icon: LucideIcon; description: string };
const NAV_ITEMS: NavItem[] = [
  { id: "dashboard", label: "Overview", icon: LayoutDashboard, description: "Your workspace at a glance" },
  { id: "inbox", label: "Inbox", icon: Inbox, description: "New captures waiting for you" },
  { id: "library", label: "Everything", icon: Library, description: "Every capture in one place" },
  { id: "ideas", label: "Ideas", icon: Lightbulb, description: "Loose thoughts and new directions" },
  { id: "tips", label: "Tips", icon: Lightbulb, description: "Useful advice worth keeping close" },
  { id: "notes", label: "Notes", icon: FileText, description: "Brain dumps and written thoughts" },
  { id: "links", label: "Links", icon: Link2, description: "Articles, tools, and web pages" },
  { id: "files", label: "Files", icon: File, description: "Documents, images, and audio" },
  { id: "collections", label: "Collections", icon: Folder, description: "Groups for projects and topics" },
  { id: "tags", label: "Tags", icon: Tags, description: "Quick labels for related captures" },
  { id: "favorites", label: "Favorites", icon: Star, description: "Your most useful captures" },
  { id: "archive", label: "Archive", icon: Archive, description: "Keep older captures safe" },
  { id: "knowledge", label: "Knowledge Pages", icon: BookOpen, description: "Turn captures into living articles" },
  { id: "trash", label: "Trash", icon: Trash2, description: "Items you have removed" },
];

type ResourceHubWorkspaceProps = {
  userName: string;
  userEmail: string;
  userId: string;
  slug: string[];
  initialResources: ResourceRecord[];
  initialCollections: ResourceCollectionRecord[];
  initialKnowledgePages: KnowledgePageRecord[];
  initialKnowledgePageItems: KnowledgePageItemRecord[];
  initialIntakeSessions: IntakeSessionRecord[];
};

function getActiveView(slug: string[]) {
  const requested = slug[0] || "dashboard";
  if (requested === "intake") return "intake";
  return NAV_ITEMS.some((item) => item.id === requested) ? requested : "dashboard";
}

function getInitials(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
}

function ResourceHubSidebar({
  activeView, userName, userEmail, inboxCount, onOpenIntake, onNavigate,
}: {
  activeView: string;
  userName: string;
  userEmail: string;
  inboxCount: number;
  onOpenIntake: () => void;
  onNavigate?: () => void;
}) {
  return (
    <aside data-component-id="SA-RESOURCE-HUB-SIDEBAR" className="flex h-full flex-col">
      <Link href="/resource_hub" className="flex items-center gap-3 px-5 py-6" onClick={onNavigate}>
        <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm"><Bookmark className="size-5" /></div>
        <div><p className="text-[15px] font-semibold tracking-tight">Gather</p><p className="text-[11px] text-muted-foreground">Your idea space</p></div>
      </Link>
      <div className="px-3 pb-3"><Button className="w-full justify-start shadow-sm" onClick={onOpenIntake}><Plus /> Open intake engine</Button></div>
      <Separator />
      <nav aria-label="Gather navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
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

type ResourceHubWorkspaceProps = {
  userName: string;
  userEmail: string;
  userId: string;
  slug: string[];
  initialResources: ResourceRecord[];
  initialCollections: ResourceCollectionRecord[];
  initialKnowledgePages: KnowledgePageRecord[];
  initialKnowledgePageItems: KnowledgePageItemRecord[];
  initialIntakeSessions: IntakeSessionRecord[];
};

export function ResourceHubWorkspace({ userName, userEmail, userId, slug, initialResources, initialCollections, initialKnowledgePages, initialKnowledgePageItems, initialIntakeSessions }: ResourceHubWorkspaceProps) {
  const router = useRouter();
  const activeView = getActiveView(slug);
  const activeNav = NAV_ITEMS.find((item) => item.id === activeView) ?? NAV_ITEMS[0];
  const [resources, setResources] = useState(initialResources);
  const [collections, setCollections] = useState(initialCollections);
  const [knowledgePages, setKnowledgePages] = useState(initialKnowledgePages);
  const [knowledgePageItems, setKnowledgePageItems] = useState(initialKnowledgePageItems);
  const [intakeSessions, setIntakeSessions] = useState(initialIntakeSessions);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [search, setSearch] = useState("");
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editingResource, setEditingResource] = useState<ResourceRecord | null>(null);
  const [splittingResource, setSplittingResource] = useState<ResourceRecord | null>(null);
  const [isSplitDialogOpen, setIsSplitDialogOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    const savedTheme = window.localStorage.getItem("gather-theme");
    if (savedTheme === "light" || savedTheme === "dark") setTheme(savedTheme);
  }, []);

  const handleThemeToggle = useCallback(() => {
    setTheme((current) => {
      const next = current === "dark" ? "light" : "dark";
      window.localStorage.setItem("gather-theme", next);
      return next;
    });
  }, []);

  function handleOpenIntake() {
    // Open the writing canvas now; the session engine creates a record after real content exists.
    router.push("/resource_hub/intake");
  }

  const handleIntakeImageUploaded = useCallback((resource: unknown) => {
    const parsed = ResourceRecordSchema.safeParse(resource);
    if (!parsed.success) return;
    setResources((current) => current.some((item) => item.id === parsed.data.id)
      ? current
      : [parsed.data as ResourceRecord, ...current]);
  }, []);

  const handleSaveIntakeSession = useCallback(async (
    id: string | null,
    input: { title: string; document: Record<string, unknown> },
  ) => {
    const saved = id ? await updateIntakeSession(id, input) : await createIntakeSession(input);
    setIntakeSessions((current) => {
      const next = id
        ? current.map((item) => item.id === saved.id ? saved : item)
        : [saved, ...current.filter((item) => item.id !== saved.id)];
      return next.sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    });
    if (!id) router.replace(`/resource_hub/intake/${saved.id}`);
    return saved;
  }, [router]);

  const handleDeleteIntakeSession = useCallback(async (id: string) => {
    await deleteIntakeSession(id);
    setIntakeSessions((current) => current.filter((session) => session.id !== id));
    if (slug[1] === id) router.replace("/resource_hub/intake");
  }, [router, slug]);

  const handleCaptureIntakeBlock = useCallback(async (input: {
    title: string;
    content: string;
    document: Record<string, unknown>;
    type: "note" | "code" | "idea" | "tip" | "quote" | "task";
    sourceSessionId: string;
    sourceBlockId: string;
    existingResourceId?: string;
    collectionIds?: string[];
    knowledgePageId?: string;
    isFavorite?: boolean;
  }) => {
    const { knowledgePageId, isFavorite, ...resourceInput } = input;

    if (input.existingResourceId) {
      const existingFile = resources.find((item) =>
        item.id === input.existingResourceId
      );
      const collectionIds = [...new Set([
        ...(existingFile?.collectionIds ?? []),
        ...(input.collectionIds ?? []),
      ])];
      let captured = await updateResource(input.existingResourceId, {
        collectionIds,
      });
      if (knowledgePageId) {
        const pageItem = await addKnowledgePageItem(
          knowledgePageId,
          input.existingResourceId,
        );
        setKnowledgePageItems((current) => current.some((item) => item.id === pageItem.id)
          ? current
          : [...current, pageItem]);
      }
      if (isFavorite && !captured.isFavorite) {
        await toggleResourceFavorite(captured.id);
        captured = { ...captured, isFavorite: true };
      }
      setResources((current) => current.some((item) => item.id === captured.id)
        ? current.map((item) => item.id === captured.id ? captured : item)
        : [captured, ...current]);
      setNotice("Image linked to the destination. The original file stays safe.");
      return;
    }

    const existing = resources.find((item) =>
      item.sourceSessionId === input.sourceSessionId &&
      item.sourceBlockId === input.sourceBlockId
    );

    if (existing) {
      let captured = existing;
      const nextCollectionIds = [...new Set([
        ...(existing.collectionIds ?? []),
        ...(input.collectionIds ?? []),
      ])];
      if (nextCollectionIds.length !== (existing.collectionIds ?? []).length || existing.type !== input.type) {
        captured = await updateResource(existing.id, {
          collectionIds: nextCollectionIds,
          type: input.type,
        });
      }
      if (knowledgePageId) {
        const pageItem = await addKnowledgePageItem(knowledgePageId, existing.id);
        setKnowledgePageItems((current) => current.some((item) => item.id === pageItem.id)
          ? current
          : [...current, pageItem]);
      }
      if (isFavorite && !captured.isFavorite) {
        await toggleResourceFavorite(existing.id);
        captured = { ...captured, isFavorite: true };
      }
      setResources((current) => current.map((item) =>
        item.id === captured.id ? captured : item
      ));
      setNotice("This block is linked to the new destination. No duplicate was made.");
      return;
    }

    const saved = await createResource(resourceInput);
    if (isFavorite) await toggleResourceFavorite(saved.id);
    const captured = isFavorite ? { ...saved, isFavorite: true } : saved;
    setResources((current) => [captured, ...current]);
    if (knowledgePageId) {
      const pageItem = await addKnowledgePageItem(knowledgePageId, saved.id);
      setKnowledgePageItems((current) => current.some((item) => item.id === pageItem.id)
        ? current
        : [...current, pageItem]);
    }
    setNotice("Block captured. Your original writing stays in place.");
  }, [resources]);

  const filteredResources = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return resources;
    return resources.filter((resource) => [
      resource.title,
      resource.description,
      resource.url,
      resource.content,
      resource.originalContent,
      resource.fileName,
      resource.sourceTitle,
      resource.codeLanguage,
      resource.taskStatus,
      ...resource.tags,
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)));
  }, [resources, search]);

  const filteredKnowledgePages = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return knowledgePages;
    return knowledgePages.filter((page) => [
      page.title,
      page.description,
      page.filters.query,
      ...page.filters.tags,
      JSON.stringify(page.document ?? {}),
    ].filter(Boolean).some((value) => String(value).toLowerCase().includes(query)));
  }, [knowledgePages, search]);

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
          formData.append("content", values.content ?? "");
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

  function handleOpenSplit(resource: ResourceRecord) {
    setSplittingResource(resource);
    setIsSplitDialogOpen(true);
  }

  async function handleCreateSplit(input: { title: string; content: string }) {
    if (!splittingResource) return;
    try {
      const source = splittingResource;
      const saved = await createResource({
        title: input.title,
        description: `Split from ${source.title}`,
        type: source.type === "idea" ? "idea" : "note",
        content: input.content,
        tags: source.tags,
        collectionIds: source.collectionIds ??
          (source.collectionId ? [source.collectionId] : []),
        derivedFromId: source.id,
      });
      setResources((current) => [saved, ...current]);
      setIsSplitDialogOpen(false);
      setSplittingResource(null);
      setNotice("New capture created. The original stays untouched.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The new capture could not be created.");
      throw error;
    }
  }

  function handleSetStatus(resource: ResourceRecord, status: ResourceStatus) {
    startTransition(async () => {
      try {
        await setResourceStatus(resource.id, status);
        setResources((current) => current.map((item) => item.id === resource.id ? { ...item, status } : item));
        setNotice(status === "trash" ? "Moved to Trash." : status === "inbox" ? "Moved to Inbox." : status === "archive" ? "Moved to Archive." : "Moved to Everything.");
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
    setResources((current) => current.map((item) => {
      const collectionIds = (item.collectionIds ?? (item.collectionId ? [item.collectionId] : [])).filter((value) => value !== id);
      return { ...item, collectionIds, collectionId: collectionIds[0] ?? null };
    }));
    setNotice("Collection deleted. Your resources are safe.");
  }

  async function handleCreateKnowledgePage(input: KnowledgePageCreateInput) {
    const saved = await createKnowledgePage(input);
    setKnowledgePages((current) => [saved, ...current]);
    setNotice("Knowledge Page created.");
    return saved;
  }

  async function handleUpdateKnowledgePage(id: string, input: KnowledgePageUpdateInput) {
    const saved = await updateKnowledgePage(id, input);
    setKnowledgePages((current) => current.map((page) =>
      page.id === id ? saved : page
    ));
    setNotice("Knowledge Page updated.");
    return saved;
  }

  async function handleDeleteKnowledgePage(id: string) {
    await deleteKnowledgePage(id);
    setKnowledgePages((current) => current.filter((page) => page.id !== id));
    setKnowledgePageItems((current) => current.filter((item) => item.pageId !== id));
    setNotice("Knowledge Page deleted. Your captures are safe.");
  }

  async function handleAddKnowledgePageItem(pageId: string, resourceId: string) {
    const saved = await addKnowledgePageItem(pageId, resourceId);
    setKnowledgePageItems((current) => current.some((item) => item.id === saved.id)
      ? current
      : [...current, saved]);
    return saved;
  }

  async function handleRemoveKnowledgePageItem(pageId: string, itemId: string) {
    await removeKnowledgePageItem(pageId, itemId);
    setKnowledgePageItems((current) => current.filter((item) => item.id !== itemId));
  }

  const viewProps: ResourceHubViewProps = {
    resources: filteredResources,
    collections,
    knowledgePages: filteredKnowledgePages,
    knowledgePageItems,
    isPending,
    onAddResource: () => openEditor(),
    onEditResource: openEditor,
    onSplitResource: handleOpenSplit,
    onToggleFavorite: handleFavorite,
    onSetStatus: handleSetStatus,
    onDeleteResource: handleDeleteResource,
    onCreateCollection: handleCreateCollection,
    onUpdateCollection: handleUpdateCollection,
    onDeleteCollection: handleDeleteCollection,
    onCreateKnowledgePage: handleCreateKnowledgePage,
    onUpdateKnowledgePage: handleUpdateKnowledgePage,
    onDeleteKnowledgePage: handleDeleteKnowledgePage,
    onAddKnowledgePageItem: handleAddKnowledgePageItem,
    onRemoveKnowledgePageItem: handleRemoveKnowledgePageItem,
  };

  const view = activeView === "knowledge" ? <KnowledgePagesView {...viewProps} />
    : activeView === "ideas" ? <IdeasView {...viewProps} />
    : activeView === "tips" ? <TipsView {...viewProps} />
    : activeView === "links" ? <LinksView {...viewProps} />
    : activeView === "files" ? <FilesView {...viewProps} />
    : activeView === "archive" ? <ArchiveView {...viewProps} />
    : activeView === "tags" ? <TagsView {...viewProps} />
    : activeView === "inbox" ? <InboxView {...viewProps} />
    : activeView === "library" ? <LibraryView {...viewProps} />
    : activeView === "collections" ? <CollectionsView {...viewProps} />
    : activeView === "notes" ? <NotesView {...viewProps} />
    : activeView === "favorites" ? <FavoritesView {...viewProps} />
    : activeView === "trash" ? <TrashView {...viewProps} />
    : <DashboardView {...viewProps} />;

  if (activeView === "intake") {
    return (
      <IntakeStudioView
        sessions={intakeSessions}
        sessionId={slug[1]}
        draftStorageKey={`gather:intake:draft:${userId}`}
        collections={collections}
        knowledgePages={knowledgePages}
        theme={theme}
        onThemeToggle={handleThemeToggle}
        onBack={() => router.push("/resource_hub")}
        onCreateSession={handleOpenIntake}
        onSelectSession={(id) => router.push(`/resource_hub/intake/${id}`)}
        onDeleteSession={handleDeleteIntakeSession}
        onSaveSession={handleSaveIntakeSession}
        onCapture={handleCaptureIntakeBlock}
        onImageUploaded={handleIntakeImageUploaded}
      />
    );
  }

  return (
      <div data-component-id="SA-GATHER-MAIN-WORKSPACE" className="resource-hub-theme min-h-svh" data-theme={theme}>
        <div className="mx-auto flex min-h-svh max-w-[1680px]">
          <div className="hidden w-[250px] shrink-0 border-r bg-card lg:block">
            <ResourceHubSidebar activeView={activeView} userName={userName} userEmail={userEmail} inboxCount={inboxCount} onOpenIntake={() => void handleOpenIntake()} />
          </div>
          <div className="flex min-w-0 flex-1 flex-col">
            <header data-mini-app-header className="sticky top-0 z-30 flex min-h-[72px] items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6 lg:px-8">
              <Sheet open={isMobileNavOpen} onOpenChange={setIsMobileNavOpen}>
                <SheetTrigger asChild><Button variant="outline" size="icon" className="lg:hidden" aria-label="Open navigation"><Menu /></Button></SheetTrigger>
                <SheetContent side="left" className="p-0 lg:hidden">
                  <SheetHeader className="sr-only"><SheetTitle>Resource Hub navigation</SheetTitle></SheetHeader>
                  <ResourceHubSidebar activeView={activeView} userName={userName} userEmail={userEmail} inboxCount={inboxCount} onOpenIntake={() => { setIsMobileNavOpen(false); void handleOpenIntake(); }} onNavigate={() => setIsMobileNavOpen(false)} />
                </SheetContent>
              </Sheet>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground">Workspace</p>
                <h1 className="truncate text-base font-semibold tracking-tight">{activeNav.label}</h1>
              </div>
              <div className="relative hidden w-full max-w-xs sm:block">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input aria-label="Search resources" placeholder="Search captures and pages..." className="h-9 bg-card pl-9" value={search} onChange={(event) => setSearch(event.target.value)} />
              </div>
              <Button variant="ghost" size="icon" aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onClick={handleThemeToggle}>{theme === "dark" ? <Sun /> : <Moon />}</Button>
              <Button onClick={() => void handleOpenIntake()} className="shrink-0"><Plus /><span className="hidden sm:inline">New intake</span><span className="sm:hidden">Add</span></Button>
            </header>
            <div data-mini-app-header className="border-b px-4 py-2 sm:hidden">
              <div className="relative"><Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" /><Input aria-label="Search resources" placeholder="Search captures and pages..." className="h-9 bg-card pl-9" value={search} onChange={(event) => setSearch(event.target.value)} /></div>
            </div>
            <main className="w-full flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              <div className="mx-auto max-w-7xl">
                <div className="mb-7 flex flex-wrap items-end justify-between gap-3">
                  <div><p className="text-sm text-muted-foreground">{activeNav.description}</p>{activeView === "dashboard" && <h2 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Good to see you, {userName.split(" ")[0]}.</h2>}</div>
                  {search && <Badge variant="secondary">{filteredResources.length + filteredKnowledgePages.length} matches</Badge>}
                </div>
                {notice && <div role="status" className="mb-5 flex items-center justify-between gap-3 rounded-lg border bg-card px-4 py-2.5 text-sm"><span>{notice}</span><Button variant="ghost" size="sm" onClick={() => setNotice("")}>Dismiss</Button></div>}
                {view}
              </div>
            </main>
            <footer data-mini-app-footer className="border-t px-4 py-4 text-center text-xs text-muted-foreground">Gather · Capture first. Organize later.</footer>
          </div>
        </div>
        <BrainDumpSplitDialog open={isSplitDialogOpen} resource={splittingResource} isSaving={isPending} onOpenChange={(open) => { setIsSplitDialogOpen(open); if (!open) setSplittingResource(null); }} onCreate={handleCreateSplit} />
        <ResourceEditorDialog open={isEditorOpen} isSaving={isPending} initialResource={editingResource} collections={collections} onOpenChange={(open) => { setIsEditorOpen(open); if (!open) setEditingResource(null); }} onSave={handleSaveResource} />
      </div>
  );
}