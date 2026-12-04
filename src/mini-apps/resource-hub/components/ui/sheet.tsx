// SA-RESOURCE-HUB-SHADCN-SHEET
// Turn the desktop sidebar into a small-screen drawer.
import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { cn } from "../../shared/lib/utils";
import { useGatherTheme } from "../../shared/hooks/useGatherTheme";

export const Sheet = DialogPrimitive.Root;
export const SheetTrigger = DialogPrimitive.Trigger;
export const SheetClose = DialogPrimitive.Close;
export const SheetPortal = DialogPrimitive.Portal;
export function SheetOverlay({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  return <DialogPrimitive.Overlay className={cn("fixed inset-0 z-50 bg-black/45", className)} {...props} />;
}
export function SheetContent({ side = "left", className, children, ...props }: React.ComponentProps<typeof DialogPrimitive.Content> & { side?: "left" | "right" | "top" | "bottom" }) {
  const theme = useGatherTheme();
  const sideClass = { left: "inset-y-0 left-0 h-full w-[min(19rem,85vw)] border-r", right: "inset-y-0 right-0 h-full w-[min(19rem,85vw)] border-l", top: "inset-x-0 top-0 border-b", bottom: "inset-x-0 bottom-0 border-t" }[side];
  return <SheetPortal><SheetOverlay /><DialogPrimitive.Content data-slot="sheet-content" data-theme={theme} className={cn("resource-hub-theme fixed z-50 bg-background p-5 text-foreground shadow-xl outline-none", sideClass, className)} {...props}>{children}<DialogPrimitive.Close className="absolute right-4 top-4 rounded-md p-1 text-muted-foreground hover:bg-muted"><X className="size-4" /><span className="sr-only">Close</span></DialogPrimitive.Close></DialogPrimitive.Content></SheetPortal>;
}
export function SheetHeader({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("flex flex-col gap-1.5", className)} {...props} />;
}
export function SheetTitle({ className, ...props }: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn("text-lg font-semibold", className)} {...props} />;
}