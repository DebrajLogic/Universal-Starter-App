"use client";

// =============================================================================
// RESOURCE CARD (Help readers spot the right item at a glance)
// =============================================================================
import Link from "next/link";
import {
  ArrowUpRight,
  BookOpen,
  Bookmark,
  File,
  FileText,
  Headphones,
  Link2,
  NotebookPen,
  PlayCircle,
  Pencil,
} from "lucide-react";
import type { LibraryResource, ResourceType } from "../types/content.types";
import { BookmarkButton } from "./BookmarkButton";

const typeIcons: Record<ResourceType, typeof BookOpen> = {
  article: BookOpen,
  link: Link2,
  video: PlayCircle,
  podcast: Headphones,
  document: FileText,
  note: NotebookPen,
  file: File,
};

// One card keeps search results and featured picks visually consistent.
export function ResourceCard({
  resource,
  isSaved = false,
  signedIn = false,
  canEditResources = false,
  onToggleBookmark,
}: {
  resource: LibraryResource;
  isSaved?: boolean;
  signedIn?: boolean;
  canEditResources?: boolean;
  onToggleBookmark: (contentId: string) => Promise<void>;
}) {
  const Icon = typeIcons[resource.type] || BookOpen;

  return (
    <article
      data-inspector-name="INDEX-RESOURCE-CARD"
      data-component="ResourceCard"
      className="group flex h-full flex-col overflow-hidden rounded-2xl border border-color_3 bg-color_2 transition hover:-translate-y-0.5 hover:border-color_6/50"
    >
      <Link
        href={"/content_library/resource/" + resource.id}
        className="flex flex-1 flex-col"
      >
        <div className="relative flex h-36 items-end overflow-hidden bg-gradient-to-br from-indigo-500/20 via-violet-500/10 to-color_3 p-5">
          {resource.thumbnail ? (
            <img
              src={resource.thumbnail}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute -right-5 -top-8 h-40 w-40 rounded-full border-[24px] border-white/5" />
          )}
          <span className="relative inline-flex items-center gap-2 rounded-full border border-white/10 bg-black/35 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur">
            <Icon size={14} />
            {resource.type}
          </span>
          {resource.isFeatured && (
            <span className="absolute right-4 top-4 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-indigo-950">
              Featured
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-5">
          <div className="mb-3 flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wide text-color_5">
            {resource.categoryName && <span>{resource.categoryName}</span>}
            <span>{resource.readTime} min read</span>
          </div>
          <h3 className="text-lg font-semibold leading-snug text-color_4 group-hover:text-color_6">
            {resource.title}
          </h3>
          <p className="mt-2 line-clamp-3 text-sm leading-6 text-color_5">
            {resource.description || "A useful resource, ready to explore."}
          </p>
          <div className="mt-auto flex items-center justify-between pt-5 text-xs text-color_5">
            <span>{resource.authorName || "Index editors"}</span>
            <ArrowUpRight size={16} />
          </div>
        </div>
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-color_3 px-5 py-3">
        <span className="text-xs text-color_5">
          {resource.tags.slice(0, 2).join(" · ")}
        </span>
        <div className="flex items-center gap-3">
          {canEditResources && (
            <Link
              href={"/content_library/admin/content/" + resource.id}
              aria-label={"Edit " + resource.title}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-color_6 hover:text-color_4"
            >
              <Pencil size={13} /> Edit
            </Link>
          )}
          {signedIn ? (
            <BookmarkButton
              contentId={resource.id}
              isSaved={isSaved}
              onToggleBookmark={onToggleBookmark}
            />
          ) : (
            <Link
              href={"/login?next=%2Fcontent_library%2Fresource%2F" + resource.id}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-color_5 hover:text-color_4"
            >
              <Bookmark size={14} /> Sign in to save
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}
