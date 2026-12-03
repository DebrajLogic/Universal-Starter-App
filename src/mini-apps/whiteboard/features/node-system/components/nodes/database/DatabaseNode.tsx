"use client";

// ============================================================================
// SA-WB-DATABASE-NODE
// Owns the database look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Database } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const DATABASE_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Database,
  tone: "border-orange-200 bg-orange-900/95",
  layout: "card",
};

export function DatabaseNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="database" appearance={DATABASE_APPEARANCE} />;
}
