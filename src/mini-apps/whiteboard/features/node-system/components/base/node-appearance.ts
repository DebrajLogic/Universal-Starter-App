// ============================================================================
// SA-WB-NODE-APPEARANCE
// Gives each node folder control over its own icon, color, and shape.
// The base reads this contract so common layout changes stay in one place.
// ============================================================================
import type { LucideIcon } from "lucide-react";

export type WhiteboardNodeLayout = "root" | "ring" | "container" | "folder" | "card";

export interface WhiteboardNodeAppearance {
  icon: LucideIcon;
  tone: string;
  layout: WhiteboardNodeLayout;
}
