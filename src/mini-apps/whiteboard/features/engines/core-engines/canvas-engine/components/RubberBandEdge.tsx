"use client";
import { motion } from "motion/react";
import { BaseEdge, Position } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
function getDirection(position: Position): { x: number; y: number } {
  switch (position) {
    case Position.Left: return { x: -1, y: 0 };
    case Position.Right: return { x: 1, y: 0 };
    case Position.Top: return { x: 0, y: -1 };
    case Position.Bottom: return { x: 0, y: 1 };
    default: return { x: 1, y: 0 };
  }
}
/** SA-WB-ELASTIC-WIRE-PATH — gives each wire a tight curve and spring-settled movement. */
export function RubberBandEdge({ id, sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition, markerEnd, markerStart, style, interactionWidth }: EdgeProps) {
  const distance = Math.hypot(targetX - sourceX, targetY - sourceY);
  const pull = Math.max(34, Math.min(170, distance * 0.4));
  const sourceDirection = getDirection(sourcePosition); const targetDirection = getDirection(targetPosition);
  const c1x = sourceX + sourceDirection.x * pull; const c1y = sourceY + sourceDirection.y * pull;
  const c2x = targetX + targetDirection.x * pull; const c2y = targetY + targetDirection.y * pull;
  const path = "M " + sourceX + "," + sourceY + " C " + c1x + "," + c1y + " " + c2x + "," + c2y + " " + targetX + "," + targetY;
  return (
    <g data-component-id="SA-WB-RUBBER-BAND-EDGE" data-edge-id={id}>
      <BaseEdge path={path} markerEnd={markerEnd} markerStart={markerStart} style={{ ...style, opacity: 0 }} interactionWidth={interactionWidth ?? 24} />
      <motion.path d={path} initial={false} animate={{ d: path }} transition={{ type: "spring", stiffness: 245, damping: 25, mass: 0.7 }} fill="none" markerEnd={markerEnd} markerStart={markerStart} style={{ ...style, fill: "none", strokeLinecap: "round", strokeLinejoin: "round", pointerEvents: "none" }} />
    </g>
  );
}
