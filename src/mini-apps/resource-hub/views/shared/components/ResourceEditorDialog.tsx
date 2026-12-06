"use client";

// SA-GATHER-UNIVERSAL-CAPTURE-DIALOG
// Capture first, add detail only when it helps, and keep the form phone-friendly.
import { useEffect, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import {
  CheckSquare, Code2, File, FileText, Image, Lightbulb, Link2, Mic, Quote,
} from "lucide-react";
import type { JSONContent } from "@tiptap/core";
import { Button } from "../../../components/ui/button";
import { Checkbox } from "../../../components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../components/ui/dialog";
import { Input } from "../../../components/ui/input";
import { Textarea } from "../../../components/ui/textarea";
import { Label } from "../../../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs";
const RichTextEditor = dynamic(
  () => import("../../../features/editor/components/RichTextEditor").then((module) => module.RichTextEditor),
  { ssr: false, loading: () => <div className="min-h-[220px] animate-pulse rounded-lg bg-muted/30" /> },
);
import { AudioCaptureRecorder } from "../../../features/editor/components/AudioCaptureRecorder";
import type {
  ResourceCollectionRecord,
  ResourceKind,
  ResourceRecord,
  ResourceTaskStatus,
} from "../../../shared/types";
import type { ResourceEditorValues } from "../types/view.types";

const MAX_CAPTURE_FILE_BYTES = 20 * 1024 * 1024;

function textToDocument(value: string): JSONContent {
  const paragraphs = value.split(/\r?\n/).map((line) => ({
    type: "paragraph",
    ...(line ? { content: [{ type: "text", text: line }] } : {}),
  }));
  return { type: "doc", content: paragraphs.length ? paragraphs : [{ type: "paragraph" }] };
}

function getFirstLine(value: string) {
  return value.split(/\r?\n/).map((line) => line.trim()).find(Boolean)?.slice(0, 100) ?? "";
}

type ResourceEditorDialogProps = {
  open: boolean;
  isSaving: boolean;
  initialResource: ResourceRecord | null;
  collections: ResourceCollectionRecord[];
  onOpenChange: (open: boolean) => void;
  onSave: (values: ResourceEditorValues) => Promise<void>;
};

export function ResourceEditorDialog({
  open,
  isSaving,
  initialResource,
  collections,
  onOpenChange,
  onSave,
}: ResourceEditorDialogProps) {
  const [type, setType] = useState<ResourceKind>("note");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [document, setDocument] = useState<JSONContent | null>(null);
  const [tags, setTags] = useState("");
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [codeLanguage, setCodeLanguage] = useState("javascript");
  const [taskStatus, setTaskStatus] = useState<ResourceTaskStatus>("todo");
  const [dueAt, setDueAt] = useState("");
  const [sourceTitle, setSourceTitle] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [file, setFile] = useState<File | undefined>();
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;

    const savedContent = initialResource?.content ?? "";
    setType(initialResource?.type ?? "note");
    setTitle(initialResource?.title ?? "");
    setDescription(initialResource?.description ?? "");
    setUrl(initialResource?.url ?? "");
    setContent(savedContent);
    setDocument(
      (initialResource?.document as JSONContent | undefined) ??
      textToDocument(savedContent),
    );
    setTags(initialResource?.tags.join(", ") ?? "");
    setCollectionIds(
      initialResource?.collectionIds ??
      (initialResource?.collectionId ? [initialResource.collectionId] : []),
    );
    setCodeLanguage(initialResource?.codeLanguage ?? "javascript");
    setTaskStatus(initialResource?.taskStatus ?? "todo");
    setDueAt(initialResource?.dueAt?.slice(0, 10) ?? "");
    setSourceTitle(initialResource?.sourceTitle ?? "");
    setSourceUrl(initialResource?.sourceUrl ?? "");
    setFile(undefined);
    setFormError("");
  }, [open, initialResource]);

  function toggleCollection(id: string, checked: boolean) {
    setCollectionIds((current) => checked
      ? [...new Set([...current, id])]
      : current.filter((value) => value !== id));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");

    const isUpload = type === "file" || type === "image" || type === "audio";
    if (isUpload && !initialResource && !file) {
      setFormError("Choose a file before saving.");
      return;
    }
    if (file && file.size > MAX_CAPTURE_FILE_BYTES) {
      setFormError("Files must be 20 MB or smaller.");
      return;
    }
    if (type === "link" && !url.trim()) {
      setFormError("Add a web address first.");
      return;
    }
    if (!title.trim() && !content.trim() && !url.trim() && !file) {
      setFormError("Write something or add a title before saving.");
      return;
    }

    let suggestedTitle = getFirstLine(content);
    if (!suggestedTitle && url.trim()) {
      try { suggestedTitle = new URL(url).hostname; } catch { suggestedTitle = ""; }
    }

    await onSave({
      title: title.trim() || file?.name || suggestedTitle || "Quick capture",
      description: description.trim(),
      type,
      ...(type === "link" ? { url: url.trim() } : {}),
      ...(content ? { content } : {}),
      ...(document ? { document: document as Record<string, unknown> } : {}),
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20),
      collectionId: collectionIds[0] ?? null,
      collectionIds,
      ...(type === "code" ? { codeLanguage } : {}),
      ...(type === "task" ? {
        taskStatus,
        ...(dueAt ? { dueAt: new Date(`${dueAt}T00:00:00.000Z`).toISOString() } : {}),
      } : {}),
      ...(type === "quote" ? {
        ...(sourceTitle.trim() ? { sourceTitle: sourceTitle.trim() } : {}),
        ...(sourceUrl.trim() ? { sourceUrl: sourceUrl.trim() } : {}),
      } : {}),
      ...(file ? { file } : {}),
    });
  }

  const isEditing = Boolean(initialResource);
  const isUpload = type === "file" || type === "image" || type === "audio";
  const canWrite = !isUpload && type !== "link";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit capture" : "What do you want to capture?"}</DialogTitle>
          <DialogDescription>
            Get it out of your head. You can organize it later.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {!isEditing && (
            <Tabs value={type} onValueChange={(value) => setType(value as ResourceKind)}>
              <TabsList className="grid h-auto w-full grid-cols-3 gap-1 sm:grid-cols-3">
                <TabsTrigger value="note"><FileText className="mr-1.5 size-4" />Note</TabsTrigger>
                <TabsTrigger value="idea"><Lightbulb className="mr-1.5 size-4" />Idea</TabsTrigger>
                <TabsTrigger value="tip"><Lightbulb className="mr-1.5 size-4" />Tip</TabsTrigger>
                <TabsTrigger value="link"><Link2 className="mr-1.5 size-4" />Link</TabsTrigger>
                <TabsTrigger value="image"><Image className="mr-1.5 size-4" />Image</TabsTrigger>
                <TabsTrigger value="audio"><Mic className="mr-1.5 size-4" />Audio</TabsTrigger>
                <TabsTrigger value="code"><Code2 className="mr-1.5 size-4" />Code</TabsTrigger>
                <TabsTrigger value="quote"><Quote className="mr-1.5 size-4" />Quote</TabsTrigger>
                <TabsTrigger value="task"><CheckSquare className="mr-1.5 size-4" />Task</TabsTrigger>
                <TabsTrigger value="file"><File className="mr-1.5 size-4" />File</TabsTrigger>
              </TabsList>
            </Tabs>
          )}

          <div className="space-y-2">
            <Label htmlFor="resource-title">Title <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input
              id="resource-title"
              autoFocus
              placeholder="Give it a name, or just start writing below"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={160}
            />
          </div>

          {type === "link" && (
            <div className="space-y-2">
              <Label htmlFor="resource-url">Web address</Label>
              <Input
                id="resource-url"
                type="url"
                placeholder="https://example.com"
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                required
              />
            </div>
          )}

          {canWrite && (
            <div className="space-y-2">
              <Label>Your writing</Label>
              <RichTextEditor
                value={document}
                placeholder={
                  type === "idea" ? "Get the idea down. No need to organize it..." :
                  type === "tip" ? "Capture a useful tip someone can act on..." :
                  type === "code" ? "Write code, then choose a language in the code block..." :
                  type === "quote" ? "Paste or write the quote..." :
                  type === "task" ? "What needs to get done?" :
                  "Start writing. You can format it as you go..."
                }
                onChange={(next) => {
                  setDocument(next.document);
                  setContent(next.text);
                }}
              />
            </div>
          )}

          {type === "audio" && !initialResource && (
            <div className="space-y-3">
              <AudioCaptureRecorder disabled={isSaving} onRecordingReady={setFile} />
              <div className="space-y-2">
                <Label htmlFor="resource-audio-file">Or upload an audio file</Label>
                <Input id="resource-audio-file" type="file" accept="audio/*" onChange={(event) => setFile(event.target.files?.[0])} />
              </div>
            </div>
          )}

          {type === "audio" && initialResource?.fileName && (
            <p className="rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">{initialResource.fileName}</p>
          )}

          {isUpload && type !== "audio" && (
            <div className="space-y-2">
              <Label htmlFor="resource-file">Choose a file</Label>
              {initialResource?.fileName ? (
                <p className="rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">
                  {initialResource.fileName}
                </p>
              ) : (
                <Input
                  id="resource-file"
                  type="file"
                  accept={type === "image" ? "image/*" : type === "audio" ? "audio/*" : undefined}
                  onChange={(event) => setFile(event.target.files?.[0])}
                />
              )}
              <p className="text-xs text-muted-foreground">
                Images and audio are detected from the file. Maximum size: 20 MB.
              </p>
            </div>
          )}

          {type === "audio" && (
            <div className="space-y-2">
              <Label htmlFor="audio-transcript">Transcript <span className="font-normal text-muted-foreground">(optional, write it yourself)</span></Label>
              <Textarea id="audio-transcript" rows={4} value={content} onChange={(event) => setContent(event.target.value)} placeholder="Add a manual transcript or a few key lines..." />
            </div>
          )}

          {type === "quote" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="quote-source-title">Source name</Label>
                <Input id="quote-source-title" value={sourceTitle} onChange={(event) => setSourceTitle(event.target.value)} placeholder="Book, person, article..." />
              </div>
              <div className="space-y-2">
                <Label htmlFor="quote-source-url">Source link</Label>
                <Input id="quote-source-url" type="url" value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="https://..." />
              </div>
            </div>
          )}

          {type === "task" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Task status</Label>
                <Select value={taskStatus} onValueChange={(value) => setTaskStatus(value as ResourceTaskStatus)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todo">To do</SelectItem>
                    <SelectItem value="doing">In progress</SelectItem>
                    <SelectItem value="done">Done</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="task-due-date">Due date</Label>
                <Input id="task-due-date" type="date" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
              </div>
            </div>
          )}

          {type === "code" && (
            <div className="space-y-2">
              <Label htmlFor="code-language">Default language</Label>
              <Select value={codeLanguage} onValueChange={setCodeLanguage}>
                <SelectTrigger id="code-language"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["javascript", "typescript", "python", "html", "css", "json", "sql", "bash", "rust", "go", "java", "plaintext"].map((language) => (
                    <SelectItem key={language} value={language}>{language}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">Each code block can also choose its own language.</p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="resource-description">Short description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input
              id="resource-description"
              placeholder="Add a little context if it helps"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={1000}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="resource-tags">Tags <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input
              id="resource-tags"
              placeholder="design, research, ideas"
              value={tags}
              onChange={(event) => setTags(event.target.value)}
            />
          </div>

          {collections.length > 0 && (
            <div className="space-y-2">
              <Label>Collections <span className="font-normal text-muted-foreground">(optional, choose more than one)</span></Label>
              <div className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
                {collections.map((collection) => (
                  <label key={collection.id} htmlFor={`resource-collection-${collection.id}`} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                    <Checkbox
                      id={`resource-collection-${collection.id}`}
                      checked={collectionIds.includes(collection.id)}
                      onCheckedChange={(checked) => toggleCollection(collection.id, checked === true)}
                    />
                    <span className="truncate">{collection.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>
              {isSaving ? "Saving..." : isEditing ? "Save changes" : "Capture"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
