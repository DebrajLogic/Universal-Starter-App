"use client";

// ============================================================================
// SA-WB-SECTION-NODE
// Owns the section look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Layers3 } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const SECTION_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Layers3,
  tone: "border-indigo-300 bg-indigo-900/95",
  layout: "card",
};

export function SectionNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="section" appearance={SECTION_APPEARANCE} />;
}
