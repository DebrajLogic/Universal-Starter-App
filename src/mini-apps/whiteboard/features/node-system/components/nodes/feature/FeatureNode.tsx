"use client";

// ============================================================================
// SA-WB-FEATURE-NODE
// Owns the feature look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Code2 } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const FEATURE_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Code2,
  tone: "border-fuchsia-200 bg-fuchsia-900/95",
  layout: "card",
};

export function FeatureNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="feature" appearance={FEATURE_APPEARANCE} />;
}
