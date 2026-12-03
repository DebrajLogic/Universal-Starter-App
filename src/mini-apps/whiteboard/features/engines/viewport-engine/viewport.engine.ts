// ============================================================================
// SA-WB-VIEWPORT-ENGINE
// Owns board navigation defaults and screen-to-canvas conversion.
// Views ask for board actions instead of repeating React Flow options.
// ============================================================================
"use client";

import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";

/** SA-WB-VIEWPORT-CONTROLS — keeps fit and zoom behavior consistent across tools. */
export function useWhiteboardViewport() {
  const { fitView, screenToFlowPosition, zoomIn, zoomOut } = useReactFlow();

  const fitBoard = useCallback(
    () => fitView({ padding: 0.25, duration: 240 }),
    [fitView],
  );
  const fitSelection = useCallback(
    (nodeIds: string[]) => {
      if (nodeIds.length === 0) return Promise.resolve(false);
      return fitView({
        nodes: nodeIds.map((id) => ({ id })),
        padding: 0.32,
        duration: 240,
      });
    },
    [fitView],
  );

  return {
    fitBoard,
    fitSelection,
    screenToCanvasPosition: screenToFlowPosition,
    zoomIn,
    zoomOut,
  };
}
