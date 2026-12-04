"use client";

// =============================================================================
// BOOKMARK BUTTON (Save a resource without leaving the page)
// =============================================================================
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Check } from "lucide-react";

export function BookmarkButton({
  contentId,
  isSaved,
  onToggleBookmark,
}: {
  contentId: string;
  isSaved: boolean;
  onToggleBookmark: (contentId: string) => Promise<void>;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(isSaved);
  const [error, setError] = useState("");

  // Keep the button quick, then refresh the server-owned library list.
  async function toggle() {
    setBusy(true);
    setError("");
    try {
      await onToggleBookmark(contentId);
      setSaved((current) => !current);
      router.refresh();
    } catch (actionError) {
      setError(actionError instanceof Error ? actionError.message : "Could not save this resource.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      data-inspector-name="INDEX-BOOKMARK-ACTION"
      data-component="BookmarkButton"
      onClick={() => void toggle()}
      disabled={busy}
      aria-label={saved ? "Remove from my library" : "Save to my library"}
      title={error || undefined}
      className="inline-flex items-center gap-2 rounded-full border border-color_3 px-3 py-2 text-xs font-semibold text-color_4 transition hover:border-color_6 hover:bg-color_3 disabled:opacity-50"
    >
      {saved ? <Check size={14} /> : <Bookmark size={14} />}
      {saved ? "Saved" : "Save"}
    </button>
  );
}
