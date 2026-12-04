"use client";

// SA-GATHER-TAGS-VIEW
// Turn tags into quick filters so related captures are one click away.
import { useMemo, useState } from "react";
import { ArrowLeft, Tag } from "lucide-react";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function TagsView(props: ResourceHubViewProps) {
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    props.resources.filter((item) => item.status !== "trash").forEach((item) => {
      item.tags.forEach((tag) => counts.set(tag, (counts.get(tag) ?? 0) + 1));
    });
    return [...counts.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [props.resources]);

  if (selectedTag) {
    return (
      <section data-component-id="SA-GATHER-TAG-DETAIL-VIEW" className="space-y-5">
        <Button variant="ghost" size="sm" onClick={() => setSelectedTag(null)}><ArrowLeft /> All tags</Button>
        <div className="flex items-center gap-2">
          <Tag className="size-5 text-primary" />
          <h2 className="text-xl font-semibold">{selectedTag}</h2>
        </div>
        <ResourceGrid
          {...props}
          showAdd={false}
          resources={props.resources.filter((item) =>
            item.status !== "trash" &&
            item.tags.some((tag) => tag.toLowerCase() === selectedTag.toLowerCase())
          )}
          emptyTitle="No captures use this tag"
          emptyDescription="Add this tag to a capture to see it here."
        />
      </section>
    );
  }

  return (
    <section data-component-id="SA-GATHER-TAGS-VIEW" className="space-y-5">
      <div>
        <h2 className="text-lg font-semibold">Tags</h2>
        <p className="mt-1 text-sm text-muted-foreground">Small labels. Fast ways to find related things.</p>
      </div>
      {tagCounts.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {tagCounts.map(([tag, count]) => (
            <button key={tag} type="button" onClick={() => setSelectedTag(tag)} className="flex items-center justify-between rounded-xl border bg-card p-4 text-left transition-colors hover:bg-muted">
              <span className="flex min-w-0 items-center gap-2"><Tag className="size-4 shrink-0 text-primary" /><span className="truncate font-medium">{tag}</span></span>
              <Badge variant="secondary">{count}</Badge>
            </button>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed bg-card px-6 py-12 text-center">
          <Tag className="mx-auto size-8 text-primary" />
          <h3 className="mt-4 font-semibold">No tags yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">Add tags when you capture something or edit it later.</p>
        </div>
      )}
    </section>
  );
}
