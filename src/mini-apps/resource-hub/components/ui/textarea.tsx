// SA-RESOURCE-HUB-SHADCN-TEXTAREA
// Give longer notes and descriptions the same calm form style.
import * as React from "react";
import { cn } from "../../shared/lib/utils";

export function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn("flex min-h-28 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm shadow-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 disabled:cursor-not-allowed disabled:opacity-50", className)}
      {...props}
    />
  );
}