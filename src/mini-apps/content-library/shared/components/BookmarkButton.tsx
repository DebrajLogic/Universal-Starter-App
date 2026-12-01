"use client";

// =============================================================================
// BOOKMARK BUTTON (Save a resource without leaving the page)
// =============================================================================
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check } from "lucide-react";
import { toggleBookmark } from "../../features/bookmarks/bookmark.actions";

export function BookmarkButton({
  contentId,
  isSaved,
}: {
  contentId: string;
  isSaved: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(isSaved);

  // Keep the button quick, then refresh the server-owned library list.
  async function toggle() {
    setBusy(true);
    try {
      await toggleBookmark(contentId);
      setSaved((current) => !current);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={() => void toggle()}
      disabled={busy}
      aria-label={saved ? "Remove from my library" : "Save to my library"}
      className="inline-flex items-center gap-2 rounded-full border border-color_3 px-3 py-2 text-xs font-semibold text-color_4 transition hover:border-color_6 hover:bg-color_3 disabled:opacity-50"
    >
      {saved ? <Check size={14} /> : <Bookmark size={14} />}
      {saved ? "Saved" : "Save"}
    </button>
  );
}
