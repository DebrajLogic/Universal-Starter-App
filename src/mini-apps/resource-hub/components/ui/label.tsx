// SA-RESOURCE-HUB-SHADCN-LABEL
// Keep every form field connected to a clear, readable label.
import * as React from "react";
import * as LabelPrimitive from "@radix-ui/react-label";
import { cn } from "../../shared/lib/utils";

export function Label({ className, ...props }: React.ComponentProps<typeof LabelPrimitive.Root>) {
  return <LabelPrimitive.Root data-slot="label" className={cn("text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70", className)} {...props} />;
}