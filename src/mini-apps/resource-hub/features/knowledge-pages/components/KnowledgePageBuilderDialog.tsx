"use client";

// SA-GATHER-KNOWLEDGE-PAGE-BUILDER
// Build a living topic page with simple filters, not AI guesses.
import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, File, FileText, Image, Link2, Mic, Code2, CheckSquare, Lightbulb, Quote } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Checkbox } from "../../../components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../components/ui/dialog";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";
import type { ResourceCollectionRecord, ResourceKind } from "../../resources/resource.types";
import type { KnowledgePageFilters, KnowledgePageRecord } from "../knowledge-page.types";
import type { KnowledgePageCreateInput } from "../../../shared/types/view.types";

const TYPE_OPTIONS: { value: ResourceKind; label: string; icon: typeof FileText }[] = [
  { value: "note", label: "Notes", icon: FileText },
  { value: "idea", label: "Ideas", icon: Lightbulb },
  { value: "link", label: "Links", icon: Link2 },
  { value: "file", label: "Files", icon: File },
  { value: "image", label: "Images", icon: Image },
  { value: "audio", label: "Audio", icon: Mic },
  { value: "code", label: "Code", icon: Code2 },
  { value: "quote", label: "Quotes", icon: Quote },
  { value: "task", label: "Tasks", icon: CheckSquare },
];

type KnowledgePageBuilderDialogProps = {
  open: boolean;
  isSaving: boolean;
  initialPage?: KnowledgePageRecord | null;
  collections: ResourceCollectionRecord[];
  onOpenChange: (open: boolean) => void;
  onSave: (input: KnowledgePageCreateInput) => Promise<unknown>;
};

export function KnowledgePageBuilderDialog({
  open,
  isSaving,
  initialPage = null,
  collections,
  onOpenChange,
  onSave,
}: KnowledgePageBuilderDialogProps) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState("");
  const [collectionIds, setCollectionIds] = useState<string[]>([]);
  const [types, setTypes] = useState<ResourceKind[]>([]);
  const [includeInbox, setIncludeInbox] = useState(false);
  const [includeArchive, setIncludeArchive] = useState(false);
  const [match, setMatch] = useState<"any" | "all">("any");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!open) return;
    setTitle(initialPage?.title ?? "");
    setDescription(initialPage?.description ?? "");
    setQuery(initialPage?.filters.query ?? "");
    setTags(initialPage?.filters.tags.join(", ") ?? "");
    setCollectionIds(initialPage?.filters.collectionIds ?? []);
    setTypes(initialPage?.filters.types ?? []);
    setIncludeInbox(initialPage?.filters.includeInbox ?? false);
    setIncludeArchive(initialPage?.filters.includeArchive ?? false);
    setMatch(initialPage?.filters.match ?? "any");
    setFormError("");
  }, [open, initialPage]);

  function toggleValue<T extends string>(
    values: T[],
    value: T,
    checked: boolean,
    update: (next: T[]) => void,
  ) {
    update(checked ? [...new Set([...values, value])] : values.filter((item) => item !== value));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    if (!title.trim()) {
      setFormError("Give your page a title.");
      return;
    }

    const filters: KnowledgePageFilters = {
      query: query.trim(),
      tags: tags.split(",").map((tag) => tag.trim()).filter(Boolean).slice(0, 20),
      collectionIds,
      types,
      includeInbox,
      includeArchive,
      match,
    };

    try {
      await onSave({ title: title.trim(), description: description.trim(), filters });
      onOpenChange(false);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The page could not be created.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2"><BookOpen className="size-5 text-primary" /> {initialPage ? "Edit Knowledge Page" : "Build a Knowledge Page"}</DialogTitle>
          <DialogDescription>
            Give it a topic. Choose what belongs. Gather keeps the page up to date.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="knowledge-page-title">Page title</Label>
            <Input id="knowledge-page-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="How to build a strong brand" maxLength={120} required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="knowledge-page-description">Short introduction <span className="font-normal text-muted-foreground">(optional)</span></Label>
            <Input id="knowledge-page-description" value={description} onChange={(event) => setDescription(event.target.value)} placeholder="What are you trying to understand?" maxLength={500} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="knowledge-page-query">Find captures that mention</Label>
            <Input id="knowledge-page-query" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="brand strategy, positioning, customer trust..." maxLength={160} />
            <p className="text-xs text-muted-foreground">Gather checks titles, notes, links, descriptions, and tags. No AI reading or guessing.</p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="knowledge-page-tags">Include tags</Label>
            <Input id="knowledge-page-tags" value={tags} onChange={(event) => setTags(event.target.value)} placeholder="marketing, research, strategy" />
          </div>
          {collections.length > 0 && (
            <div className="space-y-2">
              <Label>Include collections</Label>
              <div className="grid gap-2 rounded-xl border p-3 sm:grid-cols-2">
                {collections.map((collection) => (
                  <label key={collection.id} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                    <Checkbox checked={collectionIds.includes(collection.id)} onCheckedChange={(checked) => toggleValue(collectionIds, collection.id, checked === true, setCollectionIds)} />
                    <span className="truncate">{collection.name}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className="space-y-2">
            <Label>Capture types</Label>
            <div className="grid grid-cols-2 gap-2 rounded-xl border p-3 sm:grid-cols-3">
              {TYPE_OPTIONS.map(({ value, label, icon: Icon }) => (
                <label key={value} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-muted">
                  <Checkbox checked={types.includes(value)} onCheckedChange={(checked) => toggleValue(types, value, checked === true, setTypes)} />
                  <Icon className="size-4 text-muted-foreground" />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Match these rules</Label>
              <Select value={match} onValueChange={(value) => setMatch(value as "any" | "all")}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="any">Match any selected rule</SelectItem>
                  <SelectItem value="all">Match every selected rule</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Also include</Label>
              <div className="space-y-2 rounded-xl border p-3">
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={includeInbox} onCheckedChange={(checked) => setIncludeInbox(checked === true)} />
                  Inbox captures
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <Checkbox checked={includeArchive} onCheckedChange={(checked) => setIncludeArchive(checked === true)} />
                  Archived captures
                </label>
              </div>
            </div>
          </div>
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSaving}>{isSaving ? "Saving..." : initialPage ? "Save changes" : "Build page"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
