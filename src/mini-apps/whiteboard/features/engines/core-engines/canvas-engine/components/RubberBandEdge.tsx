"use client";

import { motion } from "motion/react";
import { BaseEdge, Position } from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";
import type { WhiteboardEdgeAnchor } from "../../../../node-system/node.types";

function getDirection(position: Position): { x: number; y: number } {
  switch (position) {
    case Position.Left: return { x: -1, y: 0 };
    case Position.Right: return { x: 1, y: 0 };
    case Position.Top: return { x: 0, y: -1 };
    case Position.Bottom: return { x: 0, y: 1 };
    default: return { x: 1, y: 0 };
  }
}

function applyAnchorOffset(x: number, y: number, anchor?: WhiteboardEdgeAnchor) {
  if (!anchor) return { x, y };
  if (anchor.side === "left" || anchor.side === "right") return { x, y: y + anchor.offset };
  return { x: x + anchor.offset, y };
}

/** SA-WB-ELASTIC-WIRE-PATH — springs from the exact border touch point, not a fixed connector dot. */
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
  data,
}: EdgeProps) {
  const anchors = data?.anchors as { source?: WhiteboardEdgeAnchor; target?: WhiteboardEdgeAnchor } | undefined;
  const source = applyAnchorOffset(sourceX, sourceY, anchors?.source);
  const target = applyAnchorOffset(targetX, targetY, anchors?.target);
  const distance = Math.hypot(target.x - source.x, target.y - source.y);
  const pull = Math.max(34, Math.min(170, distance * 0.4));
  const sourceDirection = getDirection(sourcePosition);
  const targetDirection = getDirection(targetPosition);
  const c1x = source.x + sourceDirection.x * pull;
  const c1y = source.y + sourceDirection.y * pull;
  const c2x = target.x + targetDirection.x * pull;
  const c2y = target.y + targetDirection.y * pull;
  const path = "M " + source.x + "," + source.y + " C " + c1x + "," + c1y + " " + c2x + "," + c2y + " " + target.x + "," + target.y;

  return (
    <g data-component-id="SA-WB-RUBBER-BAND-EDGE" data-edge-id={id}>
      <BaseEdge path={path} markerEnd={markerEnd} markerStart={markerStart} style={{ ...style, opacity: 0 }} interactionWidth={interactionWidth ?? 24} />
      <motion.path d={path} initial={false} animate={{ d: path }} transition={{ type: "spring", stiffness: 245, damping: 25, mass: 0.7 }} fill="none" markerEnd={markerEnd} markerStart={markerStart} style={{ ...style, fill: "none", strokeLinecap: "round", strokeLinejoin: "round", pointerEvents: "none" }} />
    </g>
  );
}
