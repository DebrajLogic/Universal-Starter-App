"use client";

// SA-GATHER-INTAKE-STUDIO
// Give every new thought one calm home, then make saving a useful piece easy.
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import type { DragEvent as ReactDragEvent } from "react";
import {
  ArrowLeft, Check, ChevronLeft, ChevronRight, Folder,
  Menu, Moon, Plus, Star, Sun, X,
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { createIntakeSelectionBlock, EMPTY_INTAKE_DOCUMENT, hasMeaningfulIntakeContent, type GatherDraggedBlock } from "../../features/intake/intake-document.engine";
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
import { useIntakeBlockDrag } from "../../features/intake/hooks/useIntakeBlockDrag";
import { IntakeSessionsPanel } from "../../features/intake/components/IntakeSessionsPanel";
import { IntakeDestinationsPanel } from "../../features/intake/components/IntakeDestinationsPanel";

type IntakeSaveInput = {
  title: string;
  document: Record<string, unknown>;
};

type IntakeCaptureInput = {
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
};

type IntakeStudioViewProps = {
  sessions: IntakeSessionRecord[];
  sessionId?: string;
  draftStorageKey: string;
  collections: ResourceCollectionRecord[];
  knowledgePages: KnowledgePageRecord[];
  theme: "dark" | "light";
  onThemeToggle: () => void;
  onBack: () => void;
  onCreateSession: () => void | Promise<void>;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => Promise<void>;
  onSaveSession: (id: string | null, input: IntakeSaveInput) => Promise<IntakeSessionRecord>;
  onCapture: (input: IntakeCaptureInput) => Promise<void>;
  onImageUploaded: (resource: unknown) => void;
};

type DraggedBlock = GatherDraggedBlock;

function clearStoredIntakeDraft(key: string) {
  try { window.localStorage.removeItem(key); } catch { /* Storage can be blocked; database saving still works. */ }
}

function storeIntakeDraft(key: string, value: { title: string; document: JSONContent }) {
  try { window.localStorage.setItem(key, JSON.stringify(value)); } catch { /* Storage can be blocked; autosave remains the safety net. */ }
}

export function IntakeStudioView({
  sessions,
  sessionId,
  draftStorageKey,
  collections,
  knowledgePages,
  theme,
  onThemeToggle,
  onBack,
  onCreateSession,
  onSelectSession,
  onDeleteSession,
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
    : null;
  const [title, setTitle] = useState(selectedSession?.title ?? "Untitled session");
  const [draftDocument, setDraftDocument] = useState<JSONContent>(
    (selectedSession?.document as JSONContent | undefined) ?? EMPTY_INTAKE_DOCUMENT,
  );
  const [isDirty, setIsDirty] = useState(false);
  const [saveState, setSaveState] = useState<"saved" | "unsaved" | "saving" | "error">("saved");
  const [search, setSearch] = useState("");
  const [panelTab, setPanelTab] = useState<"articles" | "collections">("articles");
  const [mobilePanel, setMobilePanel] = useState<"left" | "right" | null>(null);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  const [selectedText, setSelectedText] = useState("");
  const [captureMessage, setCaptureMessage] = useState("");
  const [isCreatingSession, setIsCreatingSession] = useState(false);
  const saveQueueRef = useRef<Promise<IntakeSessionRecord | null>>(Promise.resolve(null));
  const activeSessionIdRef = useRef<string | null>(sessionId ?? null);
  const saveTimerRef = useRef<number | null>(null);
  const editVersionRef = useRef(0);
  const justCreatedSessionIdRef = useRef<string | null>(null);
  const lastSavedSessionRef = useRef<IntakeSessionRecord | null>(null);
  const [isDraftHydrated, setIsDraftHydrated] = useState(false);
  const documentRef = useRef(draftDocument);

  const handleBlockDragStart = useIntakeBlockDrag(documentRef);

  useEffect(() => {
    documentRef.current = draftDocument;
  }, [draftDocument]);

  useEffect(() => {
    if (selectedSession?.id && justCreatedSessionIdRef.current === selectedSession.id) {
      justCreatedSessionIdRef.current = null;
      clearStoredIntakeDraft(draftStorageKey);
      return;
    }
    lastSavedSessionRef.current = selectedSession;
    activeSessionIdRef.current = selectedSession?.id ?? null;
    setTitle(selectedSession?.title ?? "Untitled session");
    setDraftDocument(
      (selectedSession?.document as JSONContent | undefined) ?? EMPTY_INTAKE_DOCUMENT,
    );
    setIsDirty(false);
    setSaveState("saved");
  }, [selectedSession?.id, draftStorageKey]);

  // Restore a private browser draft before the first database session exists.
  useEffect(() => {
    if (sessionId) {
      setIsDraftHydrated(true);
      return;
    }
    try {
      const rawDraft = window.localStorage.getItem(draftStorageKey);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft) as { title?: string; document?: JSONContent };
        if (draft.document?.type === "doc") {
          setTitle(typeof draft.title === "string" ? draft.title : "Untitled session");
          setDraftDocument(draft.document);
          setIsDirty(hasMeaningfulIntakeContent(draft.document));
        }
      }
    } catch {
      clearStoredIntakeDraft(draftStorageKey);
    } finally {
      setIsDraftHydrated(true);
    }
  }, [draftStorageKey, sessionId]);

  useEffect(() => {
    if (!isDraftHydrated || selectedSession) return;
    const timeout = window.setTimeout(() => {
      storeIntakeDraft(draftStorageKey, { title, document: draftDocument });
    }, 1800);
    return () => window.clearTimeout(timeout);
  }, [draftDocument, draftStorageKey, isDraftHydrated, selectedSession, title]);

  useEffect(() => {
    if (!isDirty || !hasMeaningfulIntakeContent(draftDocument)) return;
    const version = editVersionRef.current;
    const snapshot = {
      title: title.trim() || "Untitled session",
      document: draftDocument as Record<string, unknown>,
    };
    const timeout = window.setTimeout(() => {
      saveTimerRef.current = null;
      setSaveState("saving");
      saveQueueRef.current = saveQueueRef.current
        .catch(() => null)
        .then((previousSession) => onSaveSession(
          selectedSession?.id ?? activeSessionIdRef.current ?? previousSession?.id ?? null,
          snapshot,
        ))
        .then((savedSession) => {
          activeSessionIdRef.current = savedSession.id;
          if (!selectedSession) {
            justCreatedSessionIdRef.current = savedSession.id;
            lastSavedSessionRef.current = savedSession;
            clearStoredIntakeDraft(draftStorageKey);
          }
          if (editVersionRef.current === version) {
            setIsDirty(false);
            setSaveState("saved");
          }
          return savedSession;
        })
        .catch(() => {
          if (editVersionRef.current === version) setSaveState("error");
          return null;
        });
    }, 5000);
    saveTimerRef.current = timeout;
    return () => {
      window.clearTimeout(timeout);
      if (saveTimerRef.current === timeout) saveTimerRef.current = null;
    };
  }, [draftDocument, draftStorageKey, isDirty, onSaveSession, selectedSession?.id, title]);



  useEffect(() => {
    function updateSelection() {
      const selection = window.getSelection()?.toString().trim() ?? "";
      setSelectedText(selection);
    }
    window.document.addEventListener("selectionchange", updateSelection);
    return () => window.document.removeEventListener("selectionchange", updateSelection);
  }, []);

  function markChanged() {
    editVersionRef.current += 1;
    setIsDirty(true);
    setSaveState("unsaved");
  }

  function handleDocumentChange(next: { document: JSONContent; text: string }) {
    setDraftDocument(next.document);
    markChanged();
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    markChanged();
  }

  async function flushCurrentSession(): Promise<IntakeSessionRecord | null> {
    if (!isDirty || !hasMeaningfulIntakeContent(draftDocument)) return selectedSession;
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
      .catch(() => null)
      .then((previousSession) => onSaveSession(
        selectedSession?.id ?? activeSessionIdRef.current ?? previousSession?.id ?? null,
        snapshot,
      ));
    saveQueueRef.current = save;
    const savedSession = await save;
    activeSessionIdRef.current = savedSession.id;
    if (!selectedSession) {
      justCreatedSessionIdRef.current = savedSession.id;
      lastSavedSessionRef.current = savedSession;
      clearStoredIntakeDraft(draftStorageKey);
    }

    if (editVersionRef.current === version) {
      setIsDirty(false);
      setSaveState("saved");
    }
    return savedSession;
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

  async function handleDeleteSession(id: string) {
    const session = sessions.find((item) => item.id === id);
    const name = session?.title || "this session";
    if (!window.confirm(`Delete "${name}"? This cannot be undone.`)) return;
    try {
      await onDeleteSession(id);
    } catch {
      setSaveState("error");
    }
  }

  async function handleNewSession() {
    setIsCreatingSession(true);
    try {
      await flushCurrentSession();
      // Reset the canvas even when the user starts another draft on the same URL.
      setTitle("Untitled session");
      setDraftDocument(EMPTY_INTAKE_DOCUMENT);
      setIsDirty(false);
      setSaveState("saved");
      lastSavedSessionRef.current = null;
      activeSessionIdRef.current = null;
      justCreatedSessionIdRef.current = null;
      clearStoredIntakeDraft(draftStorageKey);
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
    resourceType?: IntakeCaptureInput["type"],
  ) {
    const sourceSession = selectedSession ?? lastSavedSessionRef.current ?? await flushCurrentSession();
    if (!sourceSession) return;
    await onCapture({
      title: block.title || "Captured thought",
      content: block.content,
      document: block.document,
      type: resourceType ?? block.type,
      sourceSessionId: sourceSession.id,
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

  async function handleEditorBlockCapture(
    block: DraggedBlock,
    resourceType: IntakeCaptureInput["type"],
    isFavorite: boolean,
    document: JSONContent,
  ) {
    // Save the exact editor snapshot before linking a block to a resource.
    documentRef.current = document;
    setDraftDocument(document);
    markChanged();
    const version = editVersionRef.current;
    const snapshot = { title: title.trim() || "Untitled session", document: document as Record<string, unknown> };
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    setSaveState("saving");
    try {
      const save = saveQueueRef.current.catch(() => null).then((previousSession) => onSaveSession(
        selectedSession?.id ?? activeSessionIdRef.current ?? previousSession?.id ?? null,
        snapshot,
      ));
      saveQueueRef.current = save;
      const savedSession = await save;
      activeSessionIdRef.current = savedSession.id;
      lastSavedSessionRef.current = savedSession;
      if (!selectedSession) justCreatedSessionIdRef.current = savedSession.id;
      if (editVersionRef.current === version) { setIsDirty(false); setSaveState("saved"); }
      await captureBlock(block, { isFavorite }, resourceType);
    } catch {
      setSaveState("error");
    }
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
      if (selected) await captureBlock(createIntakeSelectionBlock(selected), destination);
    } catch {
      setSaveState("error");
    }
  }

  async function captureSelectedText(
    destination: { collectionId?: string; knowledgePageId?: string; isFavorite?: boolean },
  ) {
    if (!selectedText) return;
    await captureBlock(createIntakeSelectionBlock(selectedText), destination);
    setSelectedText("");
    window.getSelection()?.removeAllRanges();
  }

  const leftPanel = (
    <IntakeSessionsPanel
      sessions={sessions}
      activeSessionId={selectedSession?.id}
      hasMounted={hasMounted}
      isCreatingSession={isCreatingSession}
      onNewSession={() => void handleNewSession()}
      onSelectSession={(id) => void handleSelectSession(id)}
      onDeleteSession={(id) => void handleDeleteSession(id)}
      onBack={() => void handleBack()}
    />
  );

  const rightPanel = (
    <IntakeDestinationsPanel
      collections={collections}
      knowledgePages={knowledgePages}
      search={search}
      onSearchChange={setSearch}
      panelTab={panelTab}
      onPanelTabChange={setPanelTab}
      selectedText={selectedText}
      onCaptureSelectedText={(destination) => void captureSelectedText(destination)}
      onDrop={(event, destination) => void handleDrop(event, destination)}
    />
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
          {saveState === "saving" ? "Saving..." : saveState === "unsaved" ? "Unsaved changes" : saveState === "error" ? "Save failed" : "Saved"}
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
            <div className="gather-intake-editor">
              <EditorErrorBoundary>
                <RichTextEditor
                  key={selectedSession?.id ?? "empty-intake"}
                  value={draftDocument}
                  placeholder="Start writing. Paste anything. Sort it out later..."
                  onChange={handleDocumentChange}
                  onImageUploaded={onImageUploaded}
                  onBlockDragStart={handleBlockDragStart}
                  onCaptureBlock={(block, type, isFavorite, document) => void handleEditorBlockCapture(block, type, isFavorite, document)}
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
