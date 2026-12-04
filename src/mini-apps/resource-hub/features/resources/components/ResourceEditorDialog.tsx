"use client";

// SA-RESOURCE-HUB-RESOURCE-EDITOR
// Save a link, note, or file in one small form that works on phones too.
import { useEffect, useState, type FormEvent } from "react";
import { File, FileText, Link2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../components/ui/dialog";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "../../../components/ui/tabs";
import { Textarea } from "../../../components/ui/textarea";
import type { ResourceRecord, ResourceKind } from "../resource.types";
import type { ResourceCollectionRecord } from "../resource.types";
import type { ResourceEditorValues } from "../../../shared/types/view.types";

type ResourceEditorDialogProps = {
  open: boolean;
  isSaving: boolean;
  initialResource: ResourceRecord | null;
  collections: ResourceCollectionRecord[];
  onOpenChange: (open: boolean) => void;
  onSave: (values: ResourceEditorValues) => Promise<void>;
};

export function ResourceEditorDialog({ open, isSaving, initialResource, collections, onOpenChange, onSave }: ResourceEditorDialogProps) {
  const [type, setType] = useState<ResourceKind>("link");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [url, setUrl] = useState("");
  const [content, setContent] = useState("");
  const [tags, setTags] = useState("");
  const [collectionId, setCollectionId] = useState("none");
  const [file, setFile] = useState<File | undefined>();
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    setType(initialResource?.type ?? "link");
    setTitle(initialResource?.title ?? "");
    setDescription(initialResource?.description ?? "");
    setUrl(initialResource?.url ?? "");
    setContent(initialResource?.content ?? "");
    setTags(initialResource?.tags.join(", ") ?? "");
    setCollectionId(initialResource?.collectionId ?? "none");
    setFile(undefined);
    setFormError("");
  }, [open, initialResource]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (type === "file" && !initialResource && !file) {
      setFormError("Choose a file before saving.");
      return;
    }
    if (file && file.size > 20 * 1024 * 1024) {
      setFormError("Files must be 20 MB or smaller.");
      return;
    }
    if (type === "link" && !url.trim()) {
      setFormError("Add a web address first.");
      return;
    }
    if (type === "note" && !content.trim()) {
      setFormError("Write a note first.");
      return;
    }

    await onSave({
      title: title.trim() || file?.name || "",
      description: description.trim(),
      type,
      ...(type === "link" ? { url: url.trim() } : {}),
      ...(type === "note" ? { content } : {}),
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 12),
      collectionId: collectionId === "none" ? null : collectionId,
      ...(file ? { file } : {}),
    });
  }

  const isEditing = Boolean(initialResource);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit resource" : "Save something useful"}</DialogTitle>
          <DialogDescription>Keep the details short. You can sort it later.</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {!isEditing && (
            <Tabs value={type} onValueChange={(value) => setType(value as ResourceKind)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="link"><Link2 className="mr-1.5 size-4" />Link</TabsTrigger>
                <TabsTrigger value="note"><FileText className="mr-1.5 size-4" />Note</TabsTrigger>
                <TabsTrigger value="file"><File className="mr-1.5 size-4" />File</TabsTrigger>
              </TabsList>
            </Tabs>
          )}
          <div className="space-y-2">
            <Label htmlFor="resource-title">Title</Label>
            <Input id="resource-title" autoFocus placeholder="Give it a clear name" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={160} required={type !== "file"} />
          </div>
          {type === "link" && (
            <div className="space-y-2">
              <Label htmlFor="resource-url">Web address</Label>
              <Input id="resource-url" type="url" placeholder="https://example.com" value={url} onChange={(event) => setUrl(event.target.value)} required />
            </div>
          )}
          {type === "note" && (
            <div className="space-y-2">
              <Label htmlFor="resource-content">Your note</Label>
              <Textarea id="resource-content" rows={6} placeholder="Capture the idea while it is fresh..." value={content} onChange={(event) => setContent(event.target.value)} required />
            </div>
          )}
          {type === "file" && (
            <div className="space-y-2">
              <Label htmlFor="resource-file">File</Label>
              {initialResource?.fileName ? (
                <p className="rounded-lg border bg-muted px-3 py-2 text-sm text-muted-foreground">{initialResource.fileName}</p>
              ) : (
                <Input id="resource-file" type="file" onChange={(event) => setFile(event.target.files?.[0])} />
              )}
              <p className="text-xs text-muted-foreground">Maximum file size: 20 MB.</p>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="resource-description">Short description <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Textarea id="resource-description" rows={2} placeholder="Why is this worth keeping?" value={description} onChange={(event) => setDescription(event.target.value)} maxLength={1000} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="resource-tags">Tags <span className="font-normal text-muted-foreground">(comma separated)</span></Label>
            <Input id="resource-tags" placeholder="design, research, ideas" value={tags} onChange={(event) => setTags(event.target.value)} />
          </div>
          <div className="space-y-2">
            <Label>Collection</Label>
            <Select value={collectionId} onValueChange={setCollectionId}>
              <SelectTrigger><SelectValue placeholder="Choose a collection" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">No collection</SelectItem>
                {collections.map((collection) => <SelectItem key={collection.id} value={collection.id}>{collection.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? "Saving..." : isEditing ? "Save changes" : "Save resource"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}