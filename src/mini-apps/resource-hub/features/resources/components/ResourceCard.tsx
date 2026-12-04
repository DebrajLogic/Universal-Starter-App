import { FileText, Globe2, Heart, Layers3, Pencil, RotateCcw, Trash2, X } from "lucide-react";
import type { ResourceCollectionRecord, ResourceRecord } from "../../../shared/types/resource.types";

type Props = {
  resource: ResourceRecord;
  collections: ResourceCollectionRecord[];
  onEdit: (resource: ResourceRecord) => void;
  onFavorite: (id: string) => void;
  onStatusChange: (id: string, status: "inbox" | "library" | "trash") => void;
  onDelete: (id: string) => void;
  onAssignCollection: (resourceId: string, collectionId: string, include: boolean) => void;
};

function getFileTypeLabel(resource: ResourceRecord): string {
  const mime = resource.mimeType || "";
  const extension = resource.fileName?.split(".").pop()?.toLowerCase() || "";
  if (mime === "application/pdf" || extension === "pdf") return "PDF";
  if (mime.startsWith("image/") || ["jpg", "jpeg", "png", "gif", "webp", "avif"].includes(extension)) return "Image";
  if (mime.startsWith("video/") || ["mp4", "mov", "webm", "mkv"].includes(extension)) return "Video";
  if (mime.startsWith("audio/") || ["mp3", "wav", "m4a", "ogg"].includes(extension)) return "Audio";
  if (["xls", "xlsx", "csv", "ods"].includes(extension)) return "Spreadsheet";
  if (["ppt", "pptx", "odp"].includes(extension)) return "Presentation";
  if (["doc", "docx", "odt", "rtf"].includes(extension)) return "Document";
  if (["zip", "7z", "rar", "tar", "gz"].includes(extension)) return "Archive";
  if (["txt", "md", "log"].includes(extension)) return "Text";
  if (["js", "jsx", "ts", "tsx", "py", "html", "css", "json"].includes(extension)) return "Code";
  return "File";
}
function formatSize(size?: number) {
  if (!size) return "0 B";
  if (size < 1024) return size + " B";
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + " KB";
  return (size / (1024 * 1024)).toFixed(1) + " MB";
}

// COMPONENT INSPECTOR: Keep this label tied to each saved resource card.
export function ResourceCard({ resource, collections, onEdit, onFavorite, onStatusChange, onDelete, onAssignCollection }: Props) {
  const isTrashed = resource.status === "trash";
  const fileUrl = resource.fileId ? "/api/mainapp/files/" + resource.fileId + "?scope=resource_hub" : "";
  const assignedCollections = collections.filter((item) => resource.collectionIds.includes(item.id));
  const availableCollections = collections.filter((item) => !resource.collectionIds.includes(item.id));

  return (
    <article data-component-id="RH-RESOURCE-CARD" data-inspector-name="Resource Hub Resource Card" data-source="src/mini-apps/resource-hub/features/resources/components/ResourceCard.tsx" className="flex min-h-64 flex-col rounded-2xl border border-color_3 bg-color_2 p-4 shadow-sm transition hover:border-color_6/60">
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-color_6/10 text-color_6">
          {resource.kind === "file" ? <FileText size={19} /> : resource.kind === "link" ? <Globe2 size={19} /> : <Layers3 size={19} />}
        </div>
        {!isTrashed && <button type="button" onClick={() => onFavorite(resource.id)} aria-label={resource.isFavorite ? "Remove from favorites" : "Add to favorites"} aria-pressed={resource.isFavorite} className={"rounded-lg border p-2 " + (resource.isFavorite ? "border-pink-500/40 bg-pink-500/10 text-pink-400" : "border-color_3 text-color_5 hover:text-color_4")}><Heart size={16} fill={resource.isFavorite ? "currentColor" : "none"} /></button>}
      </div>
      <div className="mt-4 min-w-0 flex-1">
        <h3 className="break-words font-semibold text-color_4">{resource.title}</h3>
        <p className="mt-1 line-clamp-2 min-h-10 text-sm leading-5 text-color_5">{resource.description || resource.fileName || (resource.kind === "link" ? resource.sourceUrl : "Personal note")}</p>
        {resource.kind === "note" && resource.body && <p className="mt-3 line-clamp-3 whitespace-pre-wrap rounded-lg bg-color_1/70 p-3 text-xs leading-5 text-color_5">{resource.body}</p>}
        {resource.kind === "file" && <p className="mt-3 truncate text-xs text-color_5">{getFileTypeLabel(resource)} · {resource.fileName} · {formatSize(resource.sizeBytes)}</p>}
        {resource.kind === "link" && resource.sourceUrl && <a href={resource.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 block truncate text-xs text-color_6 hover:underline">{resource.sourceUrl}</a>}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {resource.category && <span className="rounded-full bg-color_6/10 px-2.5 py-1 text-[10px] font-semibold text-color_6">{resource.category}</span>}
          {resource.tags.map((tag) => <span key={tag} className="rounded-full border border-color_3 px-2.5 py-1 text-[10px] text-color_5">#{tag}</span>)}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-color_3 pt-3">
        {resource.kind === "file" && fileUrl && <>
          {["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp", "image/avif", "text/plain"].includes(resource.mimeType || "") &&
            <a href={fileUrl + "&view=1"} target="_blank" rel="noreferrer" className="rounded-lg border border-color_3 px-3 py-2 text-xs font-semibold text-color_5 hover:text-color_4">Preview</a>}
          <a href={fileUrl} className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white hover:opacity-90">Download</a>
        </>}
        {resource.kind === "link" && resource.sourceUrl && <a href={resource.sourceUrl} target="_blank" rel="noreferrer" className="rounded-lg bg-color_6 px-3 py-2 text-xs font-semibold text-white hover:opacity-90">Open link</a>}
        {!isTrashed && <button type="button" onClick={() => onEdit(resource)} className="rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 hover:text-color_4"><Pencil size={13} className="mr-1 inline" /> Edit</button>}
        {isTrashed ? <>
          <button type="button" onClick={() => onStatusChange(resource.id, "library")} className="rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 hover:text-color_4"><RotateCcw size={13} className="mr-1 inline" /> Restore</button>
          <button type="button" onClick={() => onDelete(resource.id)} className="rounded-lg border border-red-500/40 px-3 py-2 text-xs text-red-400 hover:bg-red-500/10"><Trash2 size={13} className="mr-1 inline" /> Delete forever</button>
        </> : <>
          {resource.status === "inbox" && <button type="button" onClick={() => onStatusChange(resource.id, "library")} className="rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 hover:text-color_4">Move to Library</button>}
          {resource.status === "library" && <button type="button" onClick={() => onStatusChange(resource.id, "inbox")} className="rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 hover:text-color_4">Move to Inbox</button>}
          <button type="button" onClick={() => onStatusChange(resource.id, "trash")} className="rounded-lg border border-color_3 px-3 py-2 text-xs text-color_5 hover:text-red-400"><Trash2 size={13} className="mr-1 inline" /> Trash</button>
        </>}
      </div>
      {!isTrashed && collections.length > 0 && <div className="mt-3 space-y-2">
        {assignedCollections.length > 0 && <div className="flex flex-wrap gap-1">{assignedCollections.map((item) => <span key={item.id} className="inline-flex items-center gap-1 rounded-full bg-color_6/10 px-2 py-1 text-[10px] text-color_6">{item.name}<button type="button" onClick={() => onAssignCollection(resource.id, item.id, false)} aria-label={"Remove from " + item.name}><X size={10} /></button></span>)}</div>}
        {availableCollections.length > 0 && <select aria-label={"Add " + resource.title + " to a collection"} value="" onChange={(event) => { if (event.target.value) onAssignCollection(resource.id, event.target.value, true); }} className="w-full rounded-lg border border-color_3 bg-color_1 px-2 py-1.5 text-xs text-color_5">
          <option value="">Add to collection...</option>
          {availableCollections.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>}
      </div>}
    </article>
  );
}
