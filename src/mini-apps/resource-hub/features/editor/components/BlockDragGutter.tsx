"use client";
// SA-GATHER-BLOCK-DRAG-GUTTER
// Show the active block's drag grip and actions without crowding the editor coordinator.
import type { DragEvent } from "react";
import { BookmarkPlus, Copy, GripVertical, MoreHorizontal, Star, Trash2 } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../../../components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../../../components/ui/tooltip";
export type GatherHoveredBlock = { id: string; top: number; left: number };

// Apply the active outline directly to the real ProseMirror block.
// Inline styles keep the cue visible even if theme CSS does not load.
export function setBlockHighlight(element: HTMLElement, isActive: boolean) {
  if (!isActive) {
    element.removeAttribute("data-gather-block-hovered");
    element.style.removeProperty("background-color");
    element.style.removeProperty("outline");
    element.style.removeProperty("outline-offset");
    element.style.removeProperty("border-radius");
    element.style.removeProperty("box-shadow");
    return;
  }

  element.setAttribute("data-gather-block-hovered", "true");
  element.style.setProperty(
    "background-color",
    "color-mix(in srgb, var(--muted) 88%, transparent)",
    "important",
  );
  element.style.setProperty(
    "outline",
    "2px solid color-mix(in srgb, var(--muted-foreground) 58%, transparent)",
    "important",
  );
  element.style.setProperty("outline-offset", "2px", "important");
  element.style.setProperty("border-radius", "0.4rem", "important");
  element.style.setProperty(
    "box-shadow",
    "0 0 0 2px color-mix(in srgb, var(--muted-foreground) 12%, transparent)",
    "important",
  );
}
type CaptureKind = "note" | "code" | "idea" | "tip" | "quote" | "task";
type Props = { block: GatherHoveredBlock | null; onDragStart: (event: DragEvent<HTMLButtonElement>) => void; onFavorite: () => void; onCopy: () => void; onSaveAs: (kind: CaptureKind) => void; onDelete: () => void };
export function BlockDragGutter({ block, onDragStart, onFavorite, onCopy, onSaveAs, onDelete }: Props) {
 if (!block) return null;
 return (<TooltipProvider delayDuration={350}>
  <Tooltip><TooltipTrigger asChild><Button data-component-id="SA-GATHER-BLOCK-DRAG-HANDLE" type="button" size="icon" variant="outline" aria-label="Drag block" title="Drag block" draggable onDragStart={onDragStart} className="absolute z-40 size-8 cursor-grab border-border bg-popover text-muted-foreground shadow-md hover:bg-accent hover:text-foreground active:cursor-grabbing" style={{top:block.top,left:0}}><GripVertical className="size-4"/></Button></TooltipTrigger><TooltipContent side="left">Drag this block into a collection or article</TooltipContent></Tooltip>
  <div data-component-id="SA-GATHER-BLOCK-ACTION-OVERLAY" role="toolbar" aria-label="Block actions" className="absolute z-30 flex items-center gap-0 rounded-md border border-border/80 bg-popover/95 p-0.5 text-popover-foreground shadow-md backdrop-blur" style={{top:block.top,left:block.left}} onMouseDown={e=>e.preventDefault()}>
   <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="Favourite block" onClick={onFavorite}><Star className="size-3.5"/></Button></TooltipTrigger><TooltipContent>Favourite</TooltipContent></Tooltip>
   <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="Copy block" onClick={onCopy}><Copy className="size-3.5"/></Button></TooltipTrigger><TooltipContent>Copy block</TooltipContent></Tooltip>
   <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border"/>
   <DropdownMenu><Tooltip><TooltipTrigger asChild><DropdownMenuTrigger asChild><Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="Save block"><BookmarkPlus className="size-3.5"/></Button></DropdownMenuTrigger></TooltipTrigger><TooltipContent>Save block as…</TooltipContent></Tooltip><DropdownMenuContent align="end" className="w-44"><DropdownMenuLabel>Save this block as</DropdownMenuLabel><DropdownMenuSeparator/>{(["note","idea","tip","quote","task","code"] as const).map(kind=><DropdownMenuItem key={kind} onSelect={()=>onSaveAs(kind)}>{kind[0].toUpperCase()+kind.slice(1)}</DropdownMenuItem>)}</DropdownMenuContent></DropdownMenu>
   <Tooltip><TooltipTrigger asChild><Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm text-destructive hover:bg-destructive/10 hover:text-destructive" aria-label="Delete block" onClick={onDelete}><Trash2 className="size-3.5"/></Button></TooltipTrigger><TooltipContent>Delete block</TooltipContent></Tooltip>
   <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border"/>
   <DropdownMenu><Tooltip><TooltipTrigger asChild><DropdownMenuTrigger asChild><Button type="button" size="icon" variant="ghost" className="size-7 rounded-sm" aria-label="More block actions"><MoreHorizontal className="size-3.5"/></Button></DropdownMenuTrigger></TooltipTrigger><TooltipContent>More actions</TooltipContent></Tooltip><DropdownMenuContent align="end" className="w-44"><DropdownMenuItem disabled>More actions will be added here</DropdownMenuItem></DropdownMenuContent></DropdownMenu>
  </div></TooltipProvider>);
}
