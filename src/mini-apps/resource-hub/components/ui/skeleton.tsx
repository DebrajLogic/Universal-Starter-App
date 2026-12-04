// SA-RESOURCE-HUB-SHADCN-SKELETON
// Hold the page shape while saved resources load.
import * as React from "react";
import { cn } from "../../shared/lib/utils";

export function Skeleton({ className, ...props }: React.ComponentProps<"div">) {
  return <div data-slot="skeleton" className={cn("animate-pulse rounded-md bg-muted", className)} {...props} />;
}