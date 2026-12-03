"use client";

// ============================================================================
// SA-WB-SHARED-NODE
// Owns the shared look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Layers3 } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const SHARED_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Layers3,
  tone: "border-amber-200 bg-amber-900/95",
  layout: "card",
};

export function SharedNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="shared" appearance={SHARED_APPEARANCE} />;
}
