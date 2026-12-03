"use client";

// ============================================================================
// SA-WB-ROOT-NODE
// Keeps root presentation in its own component folder while reusing the base.
// Change this type here; shared node behaviour stays in WhiteboardBaseNode.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";
import { useContext } from "react";
import { GripHorizontal } from "lucide-react";
import { WhiteboardNodeActionsContext } from "../../node-context";

export function RootNode(props: NodeProps) {
  const actions = useContext(WhiteboardNodeActionsContext);

  return (
    <WhiteboardBaseNode {...props} componentKind="root">
      <button
        type="button"
        data-component-id="SA-WB-ROOT-ADD-SPACER"
        data-inspector-name="Add a movable spacer on the root line"
        aria-label="Add group spacer"
        title="Add a spacer to park connected components together"
        onClick={(event) => {
          event.stopPropagation();
          actions?.onAddRing();
        }}
        className="nodrag nopan absolute -bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1 rounded-full border border-lime-300/40 bg-slate-950 px-2 py-1 text-[9px] font-semibold text-lime-100 shadow-lg transition hover:bg-lime-950"
      >
        <GripHorizontal size={11} />
        + Spacer
      </button>
    </WhiteboardBaseNode>
  );
}
