"use client";

// ============================================================================
// SA-WB-RUBBER-BAND-EDGE
// Keeps connections smooth and predictable while the board stays responsive.
// React Flow's smooth-step path avoids expensive obstacle searches on every drag.
// ============================================================================

import {
  BaseEdge,
  getSmoothStepPath,
} from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";

/** SA-WB-SMOOTH-CONNECTION — draws a clean wire without slowing node movement. */
export function RubberBandEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  markerEnd,
  markerStart,
  style,
  interactionWidth,
}: EdgeProps) {
  const [path] = getSmoothStepPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    borderRadius: 16,
    offset: 32,
  });

  return (
    <g data-component-id="SA-WB-RUBBER-BAND-EDGE" data-edge-id={id}>
      <BaseEdge
        path={path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={style}
        interactionWidth={interactionWidth ?? 24}
      />
    </g>
  );
}
