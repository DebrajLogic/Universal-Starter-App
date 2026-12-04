"use client";

// SA-GATHER-KNOWLEDGE-PAGES-VIEW
// Turn matching captures into a readable article while keeping every source intact.
import { useMemo, useState } from "react";
import { ArrowLeft, BookOpen, ExternalLink, File, FileText, Image, Link2, Mic, Pencil, Plus, Trash2 } from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../components/ui/alert-dialog";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { RichTextEditor } from "../../features/editor/components/RichTextEditor";
import { KnowledgePageBuilderDialog } from "../../features/knowledge-pages/components/KnowledgePageBuilderDialog";
import type { ResourceRecord } from "../../features/resources/resource.types";
import type { KnowledgePageRecord } from "../../features/knowledge-pages/knowledge-page.types";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

function matchesPageRules(page: KnowledgePageRecord, resource: ResourceRecord) {
  if (resource.status === "trash") return false;
  if (resource.status === "inbox" && !page.filters.includeInbox) return false;
  if (resource.status === "archive" && !page.filters.includeArchive) return false;
  if (!["active", "inbox", "archive"].includes(resource.status)) return false;

  const filters = page.filters;
  const tests: boolean[] = [];
  const queryTerms = filters.query.toLowerCase().split(/[,;\\n]+/).map((term) => term.trim()).filter(Boolean);

  if (queryTerms.length) {
    const searchable = [
      resource.title, resource.description, resource.url, resource.content,
      resource.fileName, resource.sourceTitle, ...resource.tags,
    ].filter(Boolean).join(" ").toLowerCase();
    queryTerms.forEach((term) => tests.push(searchable.includes(term)));
  }
  if (filters.tags.length) {
    tests.push(filters.tags.some((tag) =>
      resource.tags.some((savedTag) => savedTag.toLowerCase() === tag.toLowerCase())
    ));
  }
  if (filters.collectionIds.length) {
    const ids = resource.collectionIds ??
      (resource.collectionId ? [resource.collectionId] : []);
    tests.push(filters.collectionIds.some((id) => ids.includes(id)));
  }
  if (filters.types.length) tests.push(filters.types.includes(resource.type));

  if (!tests.length) return true;
  return filters.match === "all" ? tests.every(Boolean) : tests.some(Boolean);
}

function getResourceHref(resource: ResourceRecord) {
  if (resource.fileId) return `/api/resource-hub/files/${resource.fileId}`;
  return resource.url;
}

function getTypeIcon(type: ResourceRecord["type"]) {
  if (type === "link") return Link2;
  if (type === "image") return Image;
  if (type === "audio") return Mic;
  if (type === "file") return File;
  return FileText;
}

type KnowledgePagesViewProps = ResourceHubViewProps;

export function KnowledgePagesView(props: KnowledgePagesViewProps) {
  const [selectedPageId, setSelectedPageId] = useState<string | null>(null);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<KnowledgePageRecord | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isSavingDocument, setIsSavingDocument] = useState(false);
  const [documentDraft, setDocumentDraft] = useState<JSONContent | null>(null);
  const [addResourceId, setAddResourceId] = useState("choose");

  const selectedPage = props.knowledgePages.find((page) => page.id === selectedPageId) ?? null;
  const selectedItems = useMemo(() => selectedPage
    ? props.knowledgePageItems.filter((item) => item.pageId === selectedPage.id)
    : [], [props.knowledgePageItems, selectedPage]);

  const pageResources = useMemo(() => {
    if (!selectedPage) return [];
    const manualIds = new Set(selectedItems.map((item) => item.resourceId));
    const ruleMatches = props.resources.filter((resource) =>
      matchesPageRules(selectedPage, resource)
    );
    const manualMatches = props.resources.filter((resource) =>
      manualIds.has(resource.id) && resource.status !== "trash"
    );
    return [...new Map([...ruleMatches, ...manualMatches].map((item) => [item.id, item])).values()];
  }, [props.resources, selectedItems, selectedPage]);

  const ruleMatchIds = useMemo(() => new Set(
    selectedPage
      ? props.resources.filter((resource) => matchesPageRules(selectedPage, resource)).map((item) => item.id)
      : [],
  ), [props.resources, selectedPage]);

  const availableResources = props.resources.filter((resource) =>
    resource.status !== "trash" && !pageResources.some((item) => item.id === resource.id)
  );

  async function handleSaveBuilder(input: {
    title: string;
    description: string;
    filters: KnowledgePageRecord["filters"];
  }) {
    if (editingPage) {
      await props.onUpdateKnowledgePage(editingPage.id, input);
      setEditingPage(null);
      return;
    }
    const created = await props.onCreateKnowledgePage(input);
    setSelectedPageId(created.id);
  }

  async function handleDeletePage() {
    if (!selectedPage) return;
    await props.onDeleteKnowledgePage(selectedPage.id);
    setSelectedPageId(null);
    setIsDeleteOpen(false);
  }

  const builderDialog = (
    <KnowledgePageBuilderDialog
      open={isBuilderOpen}
      isSaving={props.isPending}
      initialPage={editingPage}
      collections={props.collections}
      onOpenChange={(open) => {
        setIsBuilderOpen(open);
        if (!open) setEditingPage(null);
      }}
      onSave={handleSaveBuilder}
    />
  );

  async function handleSaveDocument() {
    if (!selectedPage || !documentDraft) return;
    setIsSavingDocument(true);
    try {
      await props.onUpdateKnowledgePage(selectedPage.id, {
        document: documentDraft as Record<string, unknown>,
      });
    } finally {
      setIsSavingDocument(false);
    }
  }

  async function handleAddResource(resourceId: string) {
    if (resourceId === "choose" || !selectedPage) return;
    await props.onAddKnowledgePageItem(selectedPage.id, resourceId);
    setAddResourceId("choose");
  }

  if (selectedPage) {
    const documentValue = (documentDraft ??
      selectedPage.document as JSONContent | undefined) ?? undefined;

    return (
      <section data-component-id="SA-GATHER-KNOWLEDGE-PAGE-ARTICLE" className="space-y-6">
        <Button variant="ghost" size="sm" onClick={() => setSelectedPageId(null)}>
          <ArrowLeft /> All Knowledge Pages
        </Button>
        <header className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary"><BookOpen className="mr-1 size-3" /> Knowledge Page</Badge>
            <Badge variant="outline">{pageResources.length} connected captures</Badge>
          </div>
          <h2 className="text-3xl font-semibold tracking-tight">{selectedPage.title}</h2>
          {selectedPage.description && <p className="max-w-3xl text-muted-foreground">{selectedPage.description}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" onClick={() => { setEditingPage(selectedPage); setIsBuilderOpen(true); }}><Pencil /> Edit filters</Button>
            <Button size="sm" variant="outline" className="text-destructive hover:text-destructive" onClick={() => setIsDeleteOpen(true)}><Trash2 /> Delete page</Button>
          </div>
        </header>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold">Your notes and overview</h3>
              <p className="text-sm text-muted-foreground">Write the story in your own words. Sources stay separate below.</p>
            </div>
            <Button size="sm" onClick={handleSaveDocument} disabled={isSavingDocument || !documentDraft}>
              {isSavingDocument ? "Saving..." : "Save writing"}
            </Button>
          </CardHeader>
          <CardContent>
            <RichTextEditor
              value={documentValue}
              placeholder="Start building your understanding of this topic..."
              onChange={(value) => setDocumentDraft(value.document)}
            />
          </CardContent>
        </Card>

        <section className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h3 className="text-xl font-semibold">Research and sources</h3>
              <p className="text-sm text-muted-foreground">These are your original captures, not copied versions.</p>
            </div>
            {availableResources.length > 0 && (
              <Select value={addResourceId} onValueChange={handleAddResource}>
                <SelectTrigger className="w-full sm:w-64"><SelectValue placeholder="Add a capture" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="choose">Add a capture...</SelectItem>
                  {availableResources.map((resource) => (
                    <SelectItem key={resource.id} value={resource.id}>{resource.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          {pageResources.length ? (
            <div className="space-y-6">
              {Object.entries(pageResources.reduce<Record<string, ResourceRecord[]>>((groups, resource) => {
                const manualItem = selectedItems.find((item) => item.resourceId === resource.id);
                const section = manualItem && manualItem.sectionTitle !== "Collected material"
                  ? manualItem.sectionTitle
                  : resource.type === "link" ? "Articles and links"
                  : ["file", "image", "audio"].includes(resource.type) ? "Files and media"
                  : ["note", "idea"].includes(resource.type) ? "Notes and ideas"
                  : resource.type === "code" ? "Code snippets"
                  : resource.type === "quote" ? "Quotes"
                  : "Tasks";
                (groups[section] ??= []).push(resource);
                return groups;
              }, {})).map(([section, items]) => (
                <section key={section} className="space-y-3">
                  <h4 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{section}</h4>
                  {items.map((resource) => {
                    const Icon = getTypeIcon(resource.type);
                    const href = getResourceHref(resource);
                    const manualItem = selectedItems.find((item) => item.resourceId === resource.id);
                    return (
                      <Card key={resource.id}>
                        <CardContent className="flex min-w-0 items-start gap-3 p-4">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                            <Icon className="size-5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold">{resource.title}</h4>
                              <Badge variant="outline">{resource.type}</Badge>
                              {manualItem && <Badge variant="secondary">Added by you</Badge>}
                            </div>
                            {(resource.description || resource.content) && (
                              <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                                {resource.description || resource.content}
                              </p>
                            )}
                            <div className="mt-3 flex flex-wrap items-center gap-3">
                              {href && <a href={href} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline">Open original <ExternalLink className="size-3.5" /></a>}
                              <button type="button" onClick={() => props.onEditResource(resource)} className="text-sm text-muted-foreground hover:text-foreground">Edit capture</button>
                              {manualItem && !ruleMatchIds.has(resource.id) && (
                                <button type="button" onClick={() => props.onRemoveKnowledgePageItem(selectedPage.id, manualItem.id)} className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-destructive">
                                  <Trash2 className="size-3.5" /> Remove from page
                                </button>
                              )}
                            </div>
                            {resource.tags.length > 0 && (
                              <div className="mt-3 flex flex-wrap gap-1.5">
                                {resource.tags.map((tag) => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    );
                  })}
                </section>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
              <BookOpen className="mx-auto size-8 text-primary" />
              <h4 className="mt-3 font-semibold">No captures match yet</h4>
              <p className="mt-1 text-sm text-muted-foreground">Change this page's filters or add captures from your workspace.</p>
            </div>
          )}
        </section>
        {builderDialog}
        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this Knowledge Page?</AlertDialogTitle>
              <AlertDialogDescription>The page and its links are removed. Your original captures stay safe.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep page</AlertDialogCancel>
              <AlertDialogAction onClick={handleDeletePage}>Delete page</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    );
  }

  return (
    <section data-component-id="SA-GATHER-KNOWLEDGE-PAGES-VIEW" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Knowledge Pages</h2>
          <p className="mt-1 text-sm text-muted-foreground">Turn your captures into living articles about the things you study.</p>
        </div>
        <Button onClick={() => setIsBuilderOpen(true)}><Plus /> Build a page</Button>
      </div>
      {props.knowledgePages.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {props.knowledgePages.map((page) => {
            const count = props.resources.filter((resource) =>
              matchesPageRules(page, resource) ||
              props.knowledgePageItems.some((item) =>
                item.pageId === page.id && item.resourceId === resource.id
              )
            ).length;
            return (
              <button key={page.id} type="button" onClick={() => { setSelectedPageId(page.id); setDocumentDraft(null); }} className="text-left">
                <Card className="h-full transition-all hover:-translate-y-0.5 hover:shadow-md">
                  <CardContent className="p-5">
                    <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><BookOpen className="size-5" /></div>
                    <h3 className="mt-4 line-clamp-2 font-semibold">{page.title}</h3>
                    <p className="mt-1 line-clamp-2 min-h-10 text-sm text-muted-foreground">{page.description || "A page for your growing research."}</p>
                    <div className="mt-4 flex items-center gap-2">
                      <Badge variant="secondary">{count} captures</Badge>
                      <span className="text-xs text-muted-foreground">Updated {new Date(page.updated_at).toLocaleDateString()}</span>
                    </div>
                  </CardContent>
                </Card>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
          <BookOpen className="size-9 text-primary" />
          <h3 className="mt-4 text-lg font-semibold">Build your first Knowledge Page</h3>
          <p className="mt-1 max-w-md text-sm leading-6 text-muted-foreground">Choose a topic, add filters, and Gather brings matching captures into one clean article. Add your own writing at the top.</p>
          <Button className="mt-5" onClick={() => setIsBuilderOpen(true)}><Plus /> Build a page</Button>
        </div>
      )}
      {builderDialog}
    </section>
  );
}
