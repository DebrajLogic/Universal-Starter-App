"use client";

// SA-GATHER-INTAKE-STUDIO
// Give every new thought one calm home, then make saving a useful piece easy.
import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { DragEvent as ReactDragEvent } from "react";
import {
  ArrowLeft, BookOpen, Check, ChevronLeft, ChevronRight, Folder,
  Menu, Moon, Plus, Search, Star, Sun, X,
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
const RichTextEditor = dynamic(
  () => import("../../features/editor/components/RichTextEditor").then((module) => module.RichTextEditor),
  { ssr: false, loading: () => <div className="min-h-[58vh] animate-pulse rounded-lg bg-muted/30" /> },
);
import { EditorErrorBoundary } from "../../features/editor/components/EditorErrorBoundary";
import type { IntakeSessionRecord } from "../../features/intake/intake-session.types";
import type { ResourceCollectionRecord } from "../../features/resources/resource.types";
import type { KnowledgePageRecord } from "../../features/knowledge-pages/knowledge-page.types";

type IntakeSaveInput = {
  title: string;
  document: Record<string, unknown>;
};

type IntakeCaptureInput = {
  title: string;
  content: string;
  document: Record<string, unknown>;
  type: "note" | "code";
  sourceSessionId: string;
  sourceBlockId: string;
  existingResourceId?: string;
  collectionIds?: string[];
  knowledgePageId?: string;
  isFavorite?: boolean;
};

type IntakeStudioViewProps = {
  sessions: IntakeSessionRecord[];
  sessionId?: string;
  collections: ResourceCollectionRecord[];
  knowledgePages: KnowledgePageRecord[];
  theme: "dark" | "light";
  onThemeToggle: () => void;
  onBack: () => void;
  onCreateSession: () => Promise<void>;
  onSelectSession: (id: string) => void;
  onSaveSession: (id: string, input: IntakeSaveInput) => Promise<void>;
  onCapture: (input: IntakeCaptureInput) => Promise<void>;
  onImageUploaded: (resource: unknown) => void;
};

type DraggedBlock = {
  id: string;
  title: string;
  content: string;
  type: "note" | "code";
  resourceId?: string;
  document: Record<string, unknown>;
};

const EMPTY_DOCUMENT: JSONContent = {
  type: "doc",
  content: [{ type: "paragraph" }],
};

function findBlock(
  node: JSONContent,
  blockId: string,
): JSONContent | null {
  if (node.attrs?.gatherBlockId === blockId) return node;
  for (const child of node.content ?? []) {
    const found = findBlock(child, blockId);
    if (found) return found;
  }
  return null;
}

function wrapBlock(block: JSONContent): JSONContent {
  if (block.type === "listItem") {
    return { type: "doc", content: [{ type: "bulletList", content: [block] }] };
  }
  if (block.type === "taskItem") {
    return { type: "doc", content: [{ type: "taskList", content: [block] }] };
  }
  return { type: "doc", content: [block] };
}

function getBlockText(block: JSONContent): string {
  if (typeof block.text === "string") return block.text;
  return (block.content ?? []).map(getBlockText).filter(Boolean).join(" ");
}

function makeDraggedBlock(
  document: JSONContent,
  blockId: string,
): DraggedBlock | null {
  const block = findBlock(document, blockId);
  if (!block) return null;

  const content = getBlockText(block).trim();
  if (!content && block.type !== "image") return null;

  const title = content.split(/\s+/).slice(0, 10).join(" ").slice(0, 72)
    || (block.type === "image" ? "Captured image" : "Untitled block");
  const wrapped = wrapBlock(block);
  return {
    id: blockId,
    title,
    content,
    type: block.type === "codeBlock" ? "code" : "note",
    ...(typeof block.attrs?.resourceId === "string"
      ? { resourceId: block.attrs.resourceId }
      : {}),
    document: wrapped as Record<string, unknown>,
  };
}

function createSelectionBlock(text: string): DraggedBlock {
  const paragraphs = text.split(/\r?\n+/).map((line) => ({
    type: "paragraph",
    content: line ? [{ type: "text", text: line }] : [],
  }));
  return {
    id: `selection-${crypto.randomUUID()}`,
    title: text.split(/\s+/).slice(0, 10).join(" ").slice(0, 72),
    content: text,
    type: "note",
    document: { type: "doc", content: paragraphs },
  };
}

// Keep the session date identical on the server and browser.
function formatSessionDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];

  return `${months[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export function IntakeStudioView({
  sessions,
  sessionId,
  collections,
  knowledgePages,
  theme,
  onThemeToggle,
  onBack,
  onCreateSession,
  onSelectSession,
  onSaveSession,
  onCapture,
  onImageUploaded,
}: IntakeStudioViewProps) {
  // Wait until hydration before showing dates that may vary by browser locale.
  const [hasMounted, setHasMounted] = useState(false);

  useEffect(() => {
    setHasMounted(true);
  }, []);

  const selectedSession = sessionId
    ? sessions.find((session) => session.id === sessionId) ?? null
    : sessions[0] ?? null;
  const [title, setTitle] = useState(selectedSession?.title ?? "Untitled session");
  const [draftDocument, setDraftDocument] = useState<JSONContent>(
    (selectedSession?.document as JSONContent | undefined) ?? EMPTY_DOCUMENT,
  );
  const [isDirty, setIsDirty] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "saving" | "error">("saved");
  const [search, setSearch] = useState("");
  const [panelTab, setPanelTab] = useState<"articles" | "collections">("articles");
  const [mobilePanel, setMobilePanel] = useState<"left" | "right" | null>(null);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [selectedText, setSelectedText] = useState("");
  const [captureMessage, setCaptureMessage] = useState("");
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const editorShellRef = useRef<HTMLDivElement>(null);
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveTimerRef = useRef<number | null>(null);
  const editVersionRef = useRef(0);
  const documentRef = useRef(draftDocument);

  useEffect(() => {
    documentRef.current = draftDocument;
  }, [draftDocument]);

  useEffect(() => {
    setTitle(selectedSession?.title ?? "Untitled session");
    setDraftDocument(
      (selectedSession?.document as JSONContent | undefined) ?? EMPTY_DOCUMENT,
    );
    setIsDirty(false);
    setSaveState("saved");
  }, [selectedSession?.id]);

  useEffect(() => {
    if (!selectedSession || !isDirty) return;
    const version = editVersionRef.current;
    const snapshot = {
      title: title.trim() || "Untitled session",
      document: draftDocument as Record<string, unknown>,
    };
    const timeout = window.setTimeout(() => {
      saveTimerRef.current = null;
      setSaveState("saving");
      saveQueueRef.current = saveQueueRef.current
        .catch(() => undefined)
        .then(() => onSaveSession(selectedSession.id, snapshot))
        .then(() => {
          if (editVersionRef.current === version) {
            setIsDirty(false);
            setSaveState("saved");
          }
        })
        .catch(() => {
          if (editVersionRef.current === version) setSaveState("error");
        });
    }, 750);
    saveTimerRef.current = timeout;
    return () => {
      window.clearTimeout(timeout);
      if (saveTimerRef.current === timeout) saveTimerRef.current = null;
    };
  }, [draftDocument, isDirty, onSaveSession, selectedSession?.id, title]);

  useEffect(() => {
    const shell = editorShellRef.current;
    if (!shell) return;

    let root: HTMLElement | null = null;
    let blockObserver: MutationObserver | null = null;
    const blockSelector = [
      ":scope > p", ":scope > h1", ":scope > h2", ":scope > h3",
      ":scope > blockquote", ":scope > .gather-code-block",
      ":scope > ul > li", ":scope > ol > li", ":scope > table",
      ":scope > .gather-image-node-view",
    ].join(", ");

    function markBlocks() {
      if (!root) return;
      root.querySelectorAll<HTMLElement>(blockSelector).forEach((element) => {
        if (!element.dataset.gatherBlockId) {
          element.dataset.gatherBlockId = crypto.randomUUID();
        }
        element.draggable = true;
        element.classList.add("gather-draggable-block");
      });
    }

    function handleDragStart(event: Event) {
      const dragEvent = event as DragEvent;
      const target = dragEvent.target instanceof HTMLElement
        ? dragEvent.target.closest<HTMLElement>("[data-gather-block-id]")
        : null;
      const id = target?.dataset.gatherBlockId;
      if (!id || !dragEvent.dataTransfer) return;

      const selected = window.getSelection()?.toString().trim() ?? "";
      const blockText = target?.innerText.trim() ?? "";
      const block = selected && selected !== blockText
        ? createSelectionBlock(selected)
        : makeDraggedBlock(documentRef.current, id);
      if (!block) return;
      dragEvent.dataTransfer.effectAllowed = "copy";
      dragEvent.dataTransfer.setData(
        "application/x-gather-block",
        JSON.stringify(block),
      );
      dragEvent.dataTransfer.setData("text/plain", block.content);
    }

    function attachEditor() {
      const nextRoot = shell.querySelector<HTMLElement>(".gather-editor-content");
      if (!nextRoot || nextRoot === root) return;

      root?.removeEventListener("dragstart", handleDragStart);
      blockObserver?.disconnect();
      root = nextRoot;
      markBlocks();
      blockObserver = new MutationObserver(markBlocks);
      blockObserver.observe(root, { childList: true, subtree: true });
      root.addEventListener("dragstart", handleDragStart);
    }

    const shellObserver = new MutationObserver(attachEditor);
    shellObserver.observe(shell, { childList: true, subtree: true });
    attachEditor();

    return () => {
      shellObserver.disconnect();
      blockObserver?.disconnect();
      root?.removeEventListener("dragstart", handleDragStart);
    };
  }, [selectedSession?.id]);

  useEffect(() => {
    function updateSelection() {
      const selection = window.getSelection()?.toString().trim() ?? "";
      setSelectedText(selection);
    }
    window.document.addEventListener("selectionchange", updateSelection);
    return () => window.document.removeEventListener("selectionchange", updateSelection);
  }, []);

  const filteredCollections = useMemo(() => {
    const query = search.trim().toLowerCase();
    return collections.filter((item) =>
      !query || `${item.name} ${item.description}`.toLowerCase().includes(query)
    );
  }, [collections, search]);

  const filteredPages = useMemo(() => {
    const query = search.trim().toLowerCase();
    return knowledgePages.filter((item) =>
      !query || `${item.title} ${item.description} ${JSON.stringify(item.document ?? {})}`.toLowerCase().includes(query)
    );
  }, [knowledgePages, search]);

  function markChanged() {
    editVersionRef.current += 1;
    setIsDirty(true);
  }

  function handleDocumentChange(next: { document: JSONContent; text: string }) {
    setDraftDocument(next.document);
    markChanged();
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    markChanged();
  }

  async function flushCurrentSession() {
    if (!selectedSession || !isDirty) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const version = editVersionRef.current;
    const snapshot = {
      title: title.trim() || "Untitled session",
      document: draftDocument as Record<string, unknown>,
    };
    setSaveState("saving");
    const save = saveQueueRef.current
      .catch(() => undefined)
      .then(() => onSaveSession(selectedSession.id, snapshot));
    saveQueueRef.current = save.then(() => undefined, () => undefined);
    await save;

    if (editVersionRef.current === version) {
      setIsDirty(false);
      setSaveState("saved");
    }
  }

  async function handleBack() {
    try {
      await flushCurrentSession();
      onBack();
    } catch {
      setSaveState("error");
    }
  }

  async function handleSelectSession(id: string) {
    try {
      await flushCurrentSession();
      onSelectSession(id);
      setMobilePanel(null);
    } catch {
      setSaveState("error");
    }
  }

  async function handleNewSession() {
    setIsCreatingSession(true);
    try {
      await flushCurrentSession();
      await onCreateSession();
      setMobilePanel(null);
    } catch {
      setSaveState("error");
    } finally {
      setIsCreatingSession(false);
    }
  }

  async function captureBlock(
    block: DraggedBlock,
    destination: { collectionId?: string; knowledgePageId?: string; isFavorite?: boolean },
  ) {
    if (!selectedSession) return;
    await onCapture({
      title: block.title || "Captured thought",
      content: block.content,
      document: block.document,
      type: block.type,
      sourceSessionId: selectedSession.id,
      sourceBlockId: block.id,
      ...(block.resourceId ? { existingResourceId: block.resourceId } : {}),
      ...(destination.collectionId
        ? { collectionIds: [destination.collectionId] }
        : {}),
      ...(destination.knowledgePageId
        ? { knowledgePageId: destination.knowledgePageId }
        : {}),
      ...(destination.isFavorite ? { isFavorite: true } : {}),
    });
    setCaptureMessage(
      destination.knowledgePageId ? "Added to article."
        : destination.collectionId ? "Added to collection."
        : destination.isFavorite ? "Saved to favorites."
        : "Saved to Inbox.",
    );
  }

  async function handleDrop(
    event: ReactDragEvent<HTMLElement>,
    destination: { collectionId?: string; knowledgePageId?: string; isFavorite?: boolean },
  ) {
    event.preventDefault();
    const raw = event.dataTransfer.getData("application/x-gather-block");
    try {
      if (raw) {
        await captureBlock(JSON.parse(raw) as DraggedBlock, destination);
        return;
      }
      const selected = event.dataTransfer.getData("text/plain").trim();
      if (selected) await captureBlock(createSelectionBlock(selected), destination);
    } catch {
      setSaveState("error");
    }
  }

  async function captureSelectedText(
    destination: { collectionId?: string; knowledgePageId?: string; isFavorite?: boolean },
  ) {
    if (!selectedText) return;
    await captureBlock(createSelectionBlock(selectedText), destination);
    setSelectedText("");
    window.getSelection()?.removeAllRanges();
  }

  function dropProps(
    destination: { collectionId?: string; knowledgePageId?: string },
  ) {
    return {
      onDragOver: (event: ReactDragEvent<HTMLElement>) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "copy";
      },
      onDrop: (event: ReactDragEvent<HTMLElement>) =>
        void handleDrop(event, destination),
    };
  }

  const leftPanel = (
    <aside data-component-id="SA-GATHER-INTAKE-SESSIONS-PANEL" className="flex h-full min-h-0 flex-col border-r border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Your space</p>
          <h2 className="mt-1 font-semibold">Intake sessions</h2>
        </div>
        <Button size="icon" variant="ghost" aria-label="New intake session" onClick={() => void handleNewSession()} disabled={isCreatingSession}>
          <Plus className="size-4" />
        </Button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto p-3">
        <Button variant="outline" className="mb-3 w-full justify-start" onClick={() => void handleNewSession()} disabled={isCreatingSession}>
          <Plus className="size-4" /> New session
        </Button>
        <p className="px-2 pb-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">Recent sessions</p>
        <div className="space-y-1">
          {sessions.map((session) => {
            const active = session.id === selectedSession?.id;
            return (
              <button
                key={session.id}
                type="button"
                onClick={() => void handleSelectSession(session.id)}
                className={`w-full rounded-lg px-3 py-3 text-left transition-colors ${active ? "bg-accent text-accent-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}
              >
                <span className="block truncate text-sm font-medium">{session.title}</span>
                <span className="mt-1 block text-xs opacity-70">{hasMounted ? formatSessionDate(session.updated_at) : "\u00a0"}</span>
              </button>
            );
          })}
          {!sessions.length && <p className="px-2 py-5 text-sm text-muted-foreground">Your sessions will show up here.</p>}
        </div>
      </div>
      <div className="border-t border-border p-3">
        <Button variant="ghost" className="w-full justify-start text-muted-foreground" onClick={() => void handleBack()}>
          <ArrowLeft className="size-4" /> Back to Gather
        </Button>
      </div>
    </aside>
  );

  const rightPanel = (
    <aside data-component-id="SA-GATHER-INTAKE-DESTINATIONS-PANEL" className="flex h-full min-h-0 flex-col border-l border-border bg-card">
      <div className="border-b border-border p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">Send a thought somewhere</p>
        <h2 className="mt-1 font-semibold">Your destinations</h2>
        <div className="relative mt-3">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Find an article or collection..." className="h-9 pl-9" />
        </div>
        <div className="mt-3 grid grid-cols-2 rounded-lg bg-muted p-1">
          <button type="button" onClick={() => setPanelTab("articles")} className={`rounded-md px-2 py-1.5 text-xs font-medium ${panelTab === "articles" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>Articles</button>
          <button type="button" onClick={() => setPanelTab("collections")} className={`rounded-md px-2 py-1.5 text-xs font-medium ${panelTab === "collections" ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"}`}>Collections</button>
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
              {selectedText && (
                <Button size="sm" variant="ghost" className="mt-2 h-7 w-full justify-start text-xs" onMouseDown={(event) => event.preventDefault()} onClick={() => void captureSelectedText({ knowledgePageId: page.id })}>
                  <Plus className="size-3" /> Save selection here
                </Button>
              )}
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
              {selectedText && (
                <Button size="sm" variant="ghost" className="mt-2 h-7 w-full justify-start text-xs" onMouseDown={(event) => event.preventDefault()} onClick={() => void captureSelectedText({ collectionId: collection.id })}>
                  <Plus className="size-3" /> Save selection here
                </Button>
              )}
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

  const workspaceGridClass = isLeftPanelOpen && isRightPanelOpen
    ? "lg:grid-cols-[250px_minmax(0,1fr)_300px]"
    : isLeftPanelOpen
      ? "lg:grid-cols-[250px_minmax(0,1fr)]"
      : isRightPanelOpen
        ? "lg:grid-cols-[minmax(0,1fr)_300px]"
        : "lg:grid-cols-1";

  return (
    <div data-component-id="SA-GATHER-INTAKE-ENGINE" className="resource-hub-theme flex h-svh min-h-[560px] flex-col overflow-hidden" data-theme={theme}>
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-background px-3 sm:px-5">
        <Button size="icon" variant="ghost" aria-label="Back to Gather" onClick={() => void handleBack()}><ArrowLeft className="size-4" /></Button>
        <div className="hidden min-w-0 items-center gap-2 sm:flex">
          <span className="text-sm font-semibold">Gather</span>
          <span className="text-muted-foreground">/</span>
          <span className="text-sm text-muted-foreground">Intake</span>
        </div>
        <div className="min-w-0 flex-1 sm:ml-5">
          <Input
            aria-label="Session title"
            value={title}
            onChange={(event) => handleTitleChange(event.target.value)}
            className="h-9 max-w-sm border-transparent bg-transparent px-2 text-sm font-medium shadow-none focus-visible:border-border"
            maxLength={160}
          />
        </div>
        {captureMessage && <span className="hidden text-xs text-primary sm:inline" role="status">{captureMessage}</span>}
        <Button size="icon" variant="ghost" className="hidden lg:inline-flex" aria-label={isLeftPanelOpen ? "Hide sessions panel" : "Show sessions panel"} onClick={() => setIsLeftPanelOpen((open) => !open)}>
          {isLeftPanelOpen ? <ChevronLeft className="size-4" /> : <ChevronRight className="size-4" />}
        </Button>
        <Button size="icon" variant="ghost" className="hidden lg:inline-flex" aria-label={isRightPanelOpen ? "Hide destinations panel" : "Show destinations panel"} onClick={() => setIsRightPanelOpen((open) => !open)}>
          {isRightPanelOpen ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </Button>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground" role="status">
          {saveState === "saved" ? <Check className="size-3.5 text-emerald-500" /> : null}
          {saveState === "saving" ? "Saving..." : saveState === "error" ? "Save failed" : "Saved"}
        </span>
        <Button size="icon" variant="ghost" aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"} onClick={onThemeToggle}>
          {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
        </Button>
        <Button size="icon" variant="ghost" className="lg:hidden" aria-label="Open sessions" onClick={() => setMobilePanel("left")}><Menu className="size-4" /></Button>
        <Button size="icon" variant="ghost" className="lg:hidden" aria-label="Open destinations" onClick={() => setMobilePanel("right")}><Folder className="size-4" /></Button>
      </header>

      <div className={`grid min-h-0 flex-1 grid-cols-1 ${workspaceGridClass}`}>
        {isLeftPanelOpen && <div className="hidden min-h-0 lg:block">{leftPanel}</div>}
        <main data-component-id="SA-GATHER-INTAKE-WRITING-CANVAS" className="min-h-0 min-w-0 overflow-y-auto bg-background">
          <div className="mx-auto w-full max-w-4xl px-5 py-8 sm:px-10 sm:py-12 lg:px-14">
            <div className="mb-7 flex items-center justify-between gap-3">
              <p className="text-xs font-medium uppercase tracking-[0.16em] text-muted-foreground">A clear space to think</p>
              {selectedText && (
                <div className="flex items-center gap-2">
                  <span className="hidden rounded-full bg-accent px-3 py-1 text-xs text-accent-foreground sm:inline">
                    {selectedText.length} characters selected
                  </span>
                  <Button size="sm" variant="outline" onMouseDown={(event) => event.preventDefault()} onClick={() => void captureSelectedText({})}>
                    <Plus className="size-3.5" /> Save selection
                  </Button>
                  <Button size="sm" variant="ghost" onMouseDown={(event) => event.preventDefault()} onClick={() => void captureSelectedText({ isFavorite: true })}>
                    <Star className="size-3.5" /> Favorite
                  </Button>
                </div>
              )}
            </div>
            <div ref={editorShellRef} className="gather-intake-editor">
              <EditorErrorBoundary>
                <RichTextEditor
                  key={selectedSession?.id ?? "empty-intake"}
                  value={draftDocument}
                  placeholder="Start writing. Paste anything. Sort it out later..."
                  onChange={handleDocumentChange}
                  onImageUploaded={onImageUploaded}
                  appearance="minimal"
                />
              </EditorErrorBoundary>
            </div>
            <p className="mt-8 text-center text-xs text-muted-foreground">Your thoughts stay here until you decide where they belong.</p>
          </div>
        </main>
        {isRightPanelOpen && <div className="hidden min-h-0 lg:block">{rightPanel}</div>}
      </div>

      {mobilePanel && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button type="button" aria-label="Close panel" className="absolute inset-0 bg-black/55" onClick={() => setMobilePanel(null)} />
          <div className={`relative z-10 h-full w-[min(88vw,340px)] ${mobilePanel === "right" ? "ml-auto" : ""}`}>
            <div className="absolute right-2 top-2 z-20">
              <Button size="icon" variant="outline" aria-label="Close panel" onClick={() => setMobilePanel(null)}><X className="size-4" /></Button>
            </div>
            {mobilePanel === "left" ? leftPanel : rightPanel}
          </div>
        </div>
      )}
    </div>
  );
}
