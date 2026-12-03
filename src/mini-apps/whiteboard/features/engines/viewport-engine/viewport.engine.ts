// ============================================================================
// SA-WB-VIEWPORT-ENGINE
// Owns board navigation defaults and screen-to-canvas conversion.
// Views ask for board actions instead of repeating React Flow options.
// ============================================================================
"use client";

import { useCallback } from "react";
import { useReactFlow } from "@xyflow/react";
import { reportWhiteboardEngineActivity } from "../engine-activity/engine-activity.store";

/** SA-WB-VIEWPORT-CONTROLS — keeps fit and zoom behavior consistent across tools. */
export function useWhiteboardViewport() {
  const { fitView, screenToFlowPosition, zoomIn, zoomOut } = useReactFlow();

  const fitBoard = useCallback(() => {
    reportWhiteboardEngineActivity("viewport");
    return fitView({ padding: 0.25, duration: 240 });
  }, [fitView]);
  const fitSelection = useCallback(
    (nodeIds: string[]) => {
      if (nodeIds.length === 0) return Promise.resolve(false);
      reportWhiteboardEngineActivity("viewport");
      return fitView({
        nodes: nodeIds.map((id) => ({ id })),
        padding: 0.32,
        duration: 240,
      });
    },
    [fitView],
  );

  const screenToCanvasPosition = useCallback(
    (position: Parameters<typeof screenToFlowPosition>[0]) => {
      reportWhiteboardEngineActivity("viewport");
      return screenToFlowPosition(position);
    },
    [screenToFlowPosition],
  );
  const zoomInWithActivity = useCallback(
    (...args: Parameters<typeof zoomIn>) => {
      reportWhiteboardEngineActivity("viewport");
      return zoomIn(...args);
    },
    [zoomIn],
  );
  const zoomOutWithActivity = useCallback(
    (...args: Parameters<typeof zoomOut>) => {
      reportWhiteboardEngineActivity("viewport");
      return zoomOut(...args);
    },
    [zoomOut],
  );

  return {
    fitBoard,
    fitSelection,
    screenToCanvasPosition,
    zoomIn: zoomInWithActivity,
    zoomOut: zoomOutWithActivity,
  };
}
