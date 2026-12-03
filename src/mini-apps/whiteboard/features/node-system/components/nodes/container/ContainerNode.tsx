"use client";

// ============================================================================
// SA-WB-CONTAINER-NODE
// Owns the container look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Layers3 } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const CONTAINER_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Layers3,
  tone: "border-cyan-200/80 bg-cyan-900/45",
  layout: "container",
};

export function ContainerNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="container" appearance={CONTAINER_APPEARANCE} />;
}
