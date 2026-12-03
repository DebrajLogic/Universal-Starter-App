"use client";

// ============================================================================
// SA-WB-RING-NODE
// Owns the ring look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { GripHorizontal } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";
import { RING_NODE_CAPABILITIES } from "./ring.behavior";

const RING_APPEARANCE: WhiteboardNodeAppearance = {
  icon: GripHorizontal,
  tone: "border-lime-300 bg-lime-400/10 text-lime-100",
  layout: "ring",
};

export function RingNode(props: NodeProps) {
  return (
    <WhiteboardBaseNode
      {...props}
      componentKind="ring"
      appearance={RING_APPEARANCE}
      canStartWire={RING_NODE_CAPABILITIES.canStartWire}
    />
  );
}
