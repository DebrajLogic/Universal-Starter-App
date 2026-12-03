"use client";

// ============================================================================
// SA-WB-NODE-ACTIONS-CONTEXT
// Gives every node type the same safe access to rename, spacer, and wire actions.
// ============================================================================
import { createContext } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { WhiteboardMode } from "../node.types";

export interface WhiteboardNodeActions {
  mode: WhiteboardMode;
  editingNodeId: string | null;
  onStartRename: (id: string) => void;
  onCommitRename: (id: string, title: string) => void;
  onCancelRename: () => void;
  onAddRing: () => void;
  onStartFreeWire: (id: string, event: ReactPointerEvent<HTMLElement>) => void;
}

export const WhiteboardNodeActionsContext = createContext<WhiteboardNodeActions | null>(null);

/** SA-WB-CONTINUOUS-EDGE-ANCHORS — invisible anchors keep wires attached while the pointer chooses the exact point. */
