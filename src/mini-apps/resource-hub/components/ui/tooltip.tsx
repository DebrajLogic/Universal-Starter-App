// SA-RESOURCE-HUB-SHADCN-TOOLTIP
// Explain icon-only actions without adding permanent labels to the screen.
import * as React from "react";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "../../shared/lib/utils";
import { useGatherTheme } from "../../shared/hooks/useGatherTheme";

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;
export function TooltipContent({ className, sideOffset = 5, ...props }: React.ComponentProps<typeof TooltipPrimitive.Content>) {
  const theme = useGatherTheme();
  return <TooltipPrimitive.Portal><TooltipPrimitive.Content data-slot="tooltip-content" data-theme={theme} sideOffset={sideOffset} className={cn("resource-hub-theme z-50 overflow-hidden rounded-md bg-foreground px-3 py-1.5 text-xs text-background shadow-md", className)} {...props} /></TooltipPrimitive.Portal>;
}