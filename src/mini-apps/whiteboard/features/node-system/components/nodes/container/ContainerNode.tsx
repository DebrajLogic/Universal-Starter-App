"use client";

// ============================================================================
// SA-WB-CONTAINER-NODE
// Keeps container presentation in its own component folder while reusing the base.
// Change this type here; shared node behaviour stays in WhiteboardBaseNode.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

export function ContainerNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="container" />;
}
