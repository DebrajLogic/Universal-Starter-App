"use client";

// ============================================================================
// SA-WB-COMPONENT-NODE
// Owns the component look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Component } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const COMPONENT_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Component,
  tone: "border-fuchsia-200 bg-fuchsia-900/95",
  layout: "card",
};

export function ComponentNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="component" appearance={COMPONENT_APPEARANCE} />;
}
