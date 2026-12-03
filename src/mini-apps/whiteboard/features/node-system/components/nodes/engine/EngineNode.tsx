"use client";

// ============================================================================
// SA-WB-ENGINE-NODE
// Owns the engine look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Workflow } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const ENGINE_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Workflow,
  tone: "border-emerald-200 bg-emerald-900/95",
  layout: "card",
};

export function EngineNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="engine" appearance={ENGINE_APPEARANCE} />;
}
