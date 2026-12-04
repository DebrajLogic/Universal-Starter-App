"use client";

// SA-RESOURCE-HUB-COLLECTIONS-VIEW
// Group related resources and keep each collection easy to rename or remove.
import { useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Folder, MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../components/ui/alert-dialog";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "../../components/ui/dropdown-menu";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceCollectionRecord, ResourceRecord } from "../../features/resources/resource.types";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function CollectionsView(props: ResourceHubViewProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceCollectionRecord | null>(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const selected = props.collections.find((item) => item.id === selectedId) ?? null;
  const hasCollection = (item: ResourceRecord, id: string) => (item.collectionIds ?? (item.collectionId ? [item.collectionId] : [])).includes(id);
  const countResources = (id: string) => props.resources.filter((item) => hasCollection(item, id) && item.status !== "trash").length;

  useEffect(() => {
    if (!isDialogOpen) return;
    setName(editing?.name ?? "");
    setDescription(editing?.description ?? "");
    setFormError("");
  }, [isDialogOpen, editing]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    setIsSaving(true);
    try {
      if (editing) await props.onUpdateCollection(editing.id, { name, description });
      else await props.onCreateCollection({ name, description });
      setIsDialogOpen(false);
      setEditing(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The collection could not be saved.");
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete() {
    if (!editing) return;
    setFormError("");
    setIsDeleting(true);
    try {
      await props.onDeleteCollection(editing.id);
      setIsDeleteOpen(false);
      setEditing(null);
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "The collection could not be deleted.");
    } finally {
      setIsDeleting(false);
    }
  }

  if (selected) {
    const resources = props.resources.filter((item) => hasCollection(item, selected.id) && item.status !== "trash");
    return (
      <section data-component-id="SA-RESOURCE-HUB-COLLECTION-DETAIL-VIEW" className="space-y-5">
        <Button variant="ghost" size="sm" onClick={() => setSelectedId(null)}><ArrowLeft /> All collections</Button>
        <div className="flex flex-wrap items-start gap-3">
          <div><div className="flex items-center gap-2"><Folder className="size-5 text-primary" /><h2 className="text-xl font-semibold">{selected.name}</h2></div><p className="mt-1 text-sm text-muted-foreground">{selected.description || "Resources in this collection."}</p></div>
        </div>
        <ResourceGrid {...props} showAdd={false} resources={resources} emptyTitle="This collection is empty" emptyDescription="Edit a resource and add it to this collection." />
      </section>
    );
  }

  return (
    <section data-component-id="SA-RESOURCE-HUB-COLLECTIONS-VIEW" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Collections</h2><p className="mt-1 text-sm text-muted-foreground">Make a place for every project, topic, or idea.</p></div>
        <Button onClick={() => { setEditing(null); setIsDialogOpen(true); }}><Plus /> New collection</Button>
      </div>
      {props.collections.length ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {props.collections.map((collection) => (
            <Card key={collection.id} className="transition-shadow hover:shadow-md">
              <CardHeader className="flex-row items-start justify-between gap-3">
                <div className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary"><Folder className="size-5" /></div>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Collection actions"><MoreHorizontal /></Button></DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem onSelect={() => { setEditing(collection); setIsDialogOpen(true); }}><Pencil /> Rename or edit</DropdownMenuItem>
                    <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => { setEditing(collection); setFormError(""); setIsDeleteOpen(true); }}><Trash2 /> Delete collection</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </CardHeader>
              <CardContent>
                <Button type="button" variant="ghost" className="h-auto w-full flex-col items-start justify-start whitespace-normal px-0 py-0 text-left" onClick={() => setSelectedId(collection.id)}>
                  <span className="line-clamp-1 text-base font-semibold">{collection.name}</span>
                  <span className="mt-1 line-clamp-2 min-h-10 text-sm font-normal text-muted-foreground">{collection.description || "A place for related resources."}</span>
                  <Badge variant="secondary" className="mt-3">{countResources(collection.id)} resources</Badge>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
          <Folder className="size-8 text-primary" /><h3 className="mt-4 font-semibold">Create your first collection</h3><p className="mt-1 max-w-sm text-sm text-muted-foreground">Group resources by project, topic, or anything that makes sense to you.</p>
          <Button className="mt-5" onClick={() => { setEditing(null); setIsDialogOpen(true); }}><Plus /> New collection</Button>
        </div>
      )}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? "Edit collection" : "New collection"}</DialogTitle><DialogDescription>Give this group a name you will remember.</DialogDescription></DialogHeader>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="space-y-2"><Label htmlFor="collection-name">Name</Label><Input id="collection-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} required /></div>
            <div className="space-y-2"><Label htmlFor="collection-description">Description <span className="font-normal text-muted-foreground">(optional)</span></Label><Textarea id="collection-description" rows={3} value={description} onChange={(event) => setDescription(event.target.value)} maxLength={240} /></div>
            {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
            <DialogFooter><Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Cancel</Button><Button type="submit" disabled={isSaving || props.isPending}>{isSaving || props.isPending ? "Saving..." : "Save collection"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete this collection?</AlertDialogTitle><AlertDialogDescription>The resources stay in your library. They are simply removed from this collection.</AlertDialogDescription></AlertDialogHeader>
          {formError && <p role="alert" className="text-sm text-destructive">{formError}</p>}
          <AlertDialogFooter><AlertDialogCancel>Keep collection</AlertDialogCancel><Button variant="destructive" disabled={isDeleting} onClick={handleDelete}>{isDeleting ? "Deleting..." : "Delete collection"}</Button></AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}