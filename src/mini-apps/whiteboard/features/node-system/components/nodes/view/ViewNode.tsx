"use client";

// ============================================================================
// SA-WB-VIEW-NODE
// Owns the view look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { File } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const VIEW_APPEARANCE: WhiteboardNodeAppearance = {
  icon: File,
  tone: "border-violet-200 bg-violet-900/95",
  layout: "card",
};

export function ViewNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="view" appearance={VIEW_APPEARANCE} />;
}
