"use client";

// ============================================================================
// SA-WB-NOTE-NODE
// Owns the note look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { StickyNote } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";

const NOTE_APPEARANCE: WhiteboardNodeAppearance = {
  icon: StickyNote,
  tone: "border-amber-200 bg-amber-900/95",
  layout: "card",
};

export function NoteNode(props: NodeProps) {
  return <WhiteboardBaseNode {...props} componentKind="note" appearance={NOTE_APPEARANCE} />;
}
