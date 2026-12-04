"use client";

// SA-GATHER-TIPS-VIEW
// Keep practical advice separate from raw ideas so useful guidance is easy to find.
import { Lightbulb } from "lucide-react";
import { ResourceGrid } from "../../shared/components/ResourceGrid";
import type { ResourceHubViewProps } from "../../shared/types/view.types";

export function TipsView(props: ResourceHubViewProps) {
  const tips = props.resources.filter((item) => item.type === "tip" && item.status !== "trash");

  return (
    <section data-component-id="SA-GATHER-TIPS-VIEW" className="space-y-6">
      <div className="flex items-start gap-3 rounded-xl border bg-card p-4 sm:p-5">
        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-secondary text-primary">
          <Lightbulb className="size-5" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight">Tips worth keeping</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Practical advice, small lessons, and useful shortcuts you want to remember.
          </p>
        </div>
      </div>
      <ResourceGrid
        {...props}
        resources={tips}
        emptyTitle="No tips saved yet"
        emptyDescription="Save a useful tip from Intake or capture one here."
      />
    </section>
  );
}
