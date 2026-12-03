"use client";

// ============================================================================
// SA-WB-FEATURE-NODE
// Keeps feature presentation in its own component folder while reusing the base.
// Change this type here; shared node behaviour stays in WhiteboardBaseNode.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

export function FeatureNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="feature" />;
}
