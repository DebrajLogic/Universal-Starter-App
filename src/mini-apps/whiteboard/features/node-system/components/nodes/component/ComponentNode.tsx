"use client";

// ============================================================================
// SA-WB-COMPONENT-NODE
// Keeps component presentation in its own component folder while reusing the base.
// Change this type here; shared node behaviour stays in WhiteboardBaseNode.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

export function ComponentNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="component" />;
}
