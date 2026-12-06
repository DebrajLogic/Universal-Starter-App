// SA-GATHER-CAPTURE-CARD
// Show the useful details first and keep archive, restore, and edit actions close.
import { useState } from "react";
import {
  Archive, ArrowUpRight, CheckSquare, Code2, File, FileAudio, FileText, Scissors,
  Folder, Heart, Image, Lightbulb, Link2, MoreHorizontal, Pencil, Quote,
  RotateCcw, Send, Star, Trash2,
} from "lucide-react";
import { Badge } from "../../../components/ui/badge";
import { Button } from "../../../components/ui/button";
import { Card, CardContent, CardHeader } from "../../../components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../../components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "../../../components/ui/alert-dialog";
import type { ResourceRecord } from "../../../features/resources/resource.types";
import type { ResourceHubViewProps } from "../types/view.types";

type ResourceCardProps = Pick<
  ResourceHubViewProps,
  "onEditResource" | "onSplitResource" | "onToggleFavorite" | "onSetStatus" | "onDeleteResource" | "isPending"
> & {
  resource: ResourceRecord;
  layout?: "grid" | "list";
  collectionNames?: string[];
  mode?: "normal" | "trash";
};

function getResourceIcon(type: ResourceRecord["type"]) {
  if (type === "link") return Link2;
  if (type === "file") return File;
  if (type === "image") return Image;
  if (type === "audio") return FileAudio;
  if (type === "idea" || type === "tip") return Lightbulb;
  if (type === "code") return Code2;
  if (type === "quote") return Quote;
  if (type === "task") return CheckSquare;
  return FileText;
}

function formatDate(value?: string) {
  if (!value) return "Just added";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Just added";
  return new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(date);
}

export function ResourceCard({
  resource,
  layout = "grid",
  collectionNames = [],
  mode = "normal",
  isPending,
  onEditResource,
  onSplitResource,
  onToggleFavorite,
  onSetStatus,
  onDeleteResource,
}: ResourceCardProps) {
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const Icon = getResourceIcon(resource.type);
  const preview = resource.content || resource.description;
  const resourceHref = resource.fileId
    ? `/api/resource-hub/files/${resource.fileId}`
    : resource.url;

  return (
    <Card data-component-id="SA-GATHER-CAPTURE-CARD" data-layout={layout} className={`group flex min-w-0 gap-0 transition-all hover:shadow-md ${layout === "list" ? "flex-col sm:flex-row sm:items-center" : "flex-col hover:-translate-y-0.5"}`}>
      <CardHeader className={`flex-row items-start justify-between gap-3 p-4 pb-2 ${layout === "list" ? "sm:w-52 sm:shrink-0" : ""}`}>
        <div className="flex min-w-0 items-center gap-2.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><Icon className="size-5" /></div>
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
            <DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label="Capture actions" disabled={isPending}><MoreHorizontal className="size-4" /></Button></DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {mode === "normal" ? (
                <>
                  <DropdownMenuItem onSelect={() => onEditResource(resource)}><Pencil /> Edit capture</DropdownMenuItem>
                  {(resource.type === "note" || resource.type === "idea") && (resource.originalContent || resource.content) && (
                    <DropdownMenuItem onSelect={() => onSplitResource(resource)}><Scissors /> Split brain dump</DropdownMenuItem>
                  )}
                  <DropdownMenuItem onSelect={() => onToggleFavorite(resource)}><Heart /> {resource.isFavorite ? "Remove favorite" : "Add favorite"}</DropdownMenuItem>
                  {resource.status === "archive" ? (
                    <DropdownMenuItem onSelect={() => onSetStatus(resource, "active")}><RotateCcw /> Restore from Archive</DropdownMenuItem>
                  ) : (
                    <>
                      <DropdownMenuItem onSelect={() => onSetStatus(resource, resource.status === "inbox" ? "active" : "inbox")}>
                        {resource.status === "inbox" ? <Folder /> : <Send />}
                        {resource.status === "inbox" ? "Move to Everything" : "Move to Inbox"}
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => onSetStatus(resource, "archive")}><Archive /> Archive capture</DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => onSetStatus(resource, "trash")}><Trash2 /> Move to Trash</DropdownMenuItem>
                </>
              ) : (
                <>
                  <DropdownMenuItem onSelect={() => onSetStatus(resource, "active")}><RotateCcw /> Restore to Everything</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive focus:text-destructive" onSelect={() => setIsDeleteOpen(true)}><Trash2 /> Delete forever</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </CardHeader>
      <CardContent className={`flex flex-1 flex-col p-4 pt-2 ${layout === "list" ? "sm:flex-row sm:items-center sm:gap-5" : ""}`}>
        <h3 className={layout === "list" ? "min-w-0 flex-1 text-[15px] font-semibold leading-6 tracking-tight" : "line-clamp-2 min-h-12 text-[15px] font-semibold leading-6 tracking-tight"}>
          {resourceHref ? <a href={resourceHref} target="_blank" rel="noreferrer" className="inline-flex items-start gap-1.5 outline-none hover:text-primary focus-visible:underline">{resource.title}<ArrowUpRight className="mt-1 size-3.5 shrink-0 opacity-50" /></a> : resource.title}
        </h3>
        {preview && <p className={layout === "list" ? "mt-1 line-clamp-2 whitespace-pre-wrap text-sm leading-5 text-muted-foreground sm:mt-0 sm:w-[32%]" : "mt-2 line-clamp-3 min-h-[3.75rem] whitespace-pre-wrap text-sm leading-5 text-muted-foreground"}>{preview}</p>}
        {resource.fileName && <p className="mt-2 truncate text-xs text-muted-foreground">{resource.fileName}</p>}
        {resource.type === "task" && <Badge variant="outline" className="mt-2 w-fit">{resource.taskStatus ?? "todo"}</Badge>}
        <div className={`mt-auto flex flex-wrap items-center gap-1.5 pt-4 ${layout === "list" ? "sm:mt-0 sm:max-w-[24%] sm:pt-0" : ""}`}>
          {collectionNames.map((name) => <Badge key={name} variant="secondary"><Folder className="size-3" />{name}</Badge>)}
          {resource.tags.slice(0, 3).map((tag) => <Badge key={tag} variant="outline">{tag}</Badge>)}
          {resource.tags.length > 3 && <Badge variant="muted">+{resource.tags.length - 3}</Badge>}
        </div>
      </CardContent>
      <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader><AlertDialogTitle>Delete this capture forever?</AlertDialogTitle><AlertDialogDescription>This cannot be undone. Any uploaded file is removed too.</AlertDialogDescription></AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive hover:bg-destructive/90" onClick={() => onDeleteResource(resource)}>Delete forever</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
