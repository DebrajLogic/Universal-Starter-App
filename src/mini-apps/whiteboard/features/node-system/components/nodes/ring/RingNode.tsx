"use client";

// ============================================================================
// SA-WB-RING-NODE
// Keeps ring presentation in its own component folder while reusing the base.
// Change this type here; shared node behaviour stays in WhiteboardBaseNode.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";
import { RING_NODE_CAPABILITIES } from "./ring.behavior";

export function RingNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="ring" canStartWire={RING_NODE_CAPABILITIES.canStartWire} />;
}
