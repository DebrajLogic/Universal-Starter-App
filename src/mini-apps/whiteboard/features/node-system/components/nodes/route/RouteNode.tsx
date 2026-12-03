"use client";

// ============================================================================
// SA-WB-ROUTE-NODE
// Owns the route look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Workflow } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const ROUTE_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Workflow,
  tone: "border-sky-200 bg-sky-900/95",
  layout: "card",
};

export function RouteNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="route" appearance={ROUTE_APPEARANCE} />;
}
