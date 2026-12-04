// SA-RESOURCE-HUB-RESOURCE-CARD
// Show the useful details first and tuck secondary actions into one menu.
import { useState } from "react";
import { ArrowUpRight, FileText, File, Folder, Heart, Link2, MoreHorizontal, Pencil, RotateCcw, Send, Star, Trash2 } from "lucide-react";
import { Badge } from "../..//components/ui/badge";
import { Button } from "../../components/ui/button";
import { Card, CardContent, CardHeader } from "../../components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../components/ui/alert-dialog";
import type { ResourceRecord } from "../../features/resources/resource.types";
import type { ResourceHubViewProps } from "../types/view.types";

type ResourceCardProps = Pick<ResourceHubViewProps, "onEditResource" | "onToggleFavorite" | "onSetStatus" | "onDeleteResource" | "isPending"> & {
  resource: ResourceRecord;
  collectionName?: string;
  mode?: "normal" | "trash";
};

function getResourceIcon(type: ResourceRecord["type"]) {
  if (type === "link") return Link2;
  if (type === "file") return File;
  return FileText;
}

function formatDate(value?: string) {
  if (!value) return "Just added";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(new Date(value));
}

export function ResourceCard({ resource, collectionName, mode = "normal", isPending, onEditResource, onToggleFavorite, onSetStatus, onDeleteResource }: ResourceCardProps) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const Icon = getResourceIcon(resource.type);
  const preview = resource.content || resource.description;
  const resourceHref = resource.type === "file"
    ? `/api/resource-hub/files/${resource.fileId}`
    : resource.url;

  return (
    <Card data-component-id="SA-RESOURCE-HUB-RESOURCE-CARD" className="group flex min-w-0 flex-col gap-0 transition-all hover:-translate-y-0.5 hover:shadow-md">
      <CardHeader className="flex-row items-start justify-between gap-3 p-4 pb-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
            <Icon className="size-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">{resource.type}</p>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{formatDate(resource.created_at)}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {mode === "normal" && (
            <Button variant="ghost" size="icon-sm" aria-label={resource.isFavorite ? "Remove from favorites" : "Add to favorites"} disabled={isPending} onClick={() => onToggleFavorite(resource)}>
              <Star className={resource.isFavorite ? "size-4 fill-amber-400 text-amber-500" : "size-4 text-muted-foreground"} />
            </Button>
          )}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="Resource actions" disabled={isPending}>
                <MoreHorizontal className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {mode === "normal" ? (
                <>
                  <DropdownMenuItem onSelect={() => onEditResource(resource)}><Pencil /> Edit details</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onToggleFavorite(resource)}><Heart /> {resource.isFavorite ? "Remove favorite" : "Add favorite"}</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => onSetStatus(resource, resource.status === "inbox" ? "active" : "inbox")}>
                    {resource.status === "inbox" ? <Folder /> : <Send />}
                    {resource.status === "inbox" ? "Move to Library" : "Move to Inbox"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => onSetStatus(resource, "trash")}><Trash2 /> Move to Trash</DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem onSelect={() => onSetStatus(resource, "active")}><RotateCcw /> Restore to Library</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setIsDeleteOpen(true)}><Trash2 /> Delete forever</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col p-4 pt-2">
        <h3 className="line-clamp-2 min-h-12 text-[15px] font-semibold leading-6 tracking-tight">
          {resourceHref ? (
            <a href={resourceHref} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1.5 outline-none hover:text-primary focus-visible:underline">
              {resource.title}<ArrowUpRight className="mt-1 size-3.5 shrink-0 opacity-50" />
            </a>
          ) : resource.title}
        </h3>
        {preview && <p className="mt-2 line-clamp-3 min-h-[3.75rem] whitespace-pre-wrap text-sm leading-5 text-muted-foreground">{preview}</p>}
        {resource.type === "file" && resource.fileName && <p className="mt-2 truncate text-xs text-muted-foreground">{resource.fileName}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-1.5 pt-4">
          {collectionName && <Badge variant="secondary"><Folder className="size-3" />{collectionName}</Badge>}
          {resource.tags.slice(0, 3).map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
          {resource.tags.length > 3 && <Badge variant="muted">+{resource.tags.length - 3}</Badge>}
        </div>
      </CardContent>
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this resource forever?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone. Any uploaded file is removed too.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => onDeleteResource(resource)}>Delete forever</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}