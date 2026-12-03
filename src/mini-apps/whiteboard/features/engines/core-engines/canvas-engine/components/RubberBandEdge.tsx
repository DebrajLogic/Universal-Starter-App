"use client";

// ============================================================================
// SA-WB-RUBBER-BAND-EDGE
// Makes the visible wire respond to the pointer, then gives selected wires
// one clear center control instead of green endpoint dots.
// ============================================================================
import { useState } from "react";
import { motion } from "motion/react";
import { BaseEdge, EdgeLabelRenderer, Position, useReactFlow, useViewport } from "@xyflow/react";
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

/** SA-WB-WIRE-HOVER-HIT-AREA — keeps a 12px invisible target over the visible wire. */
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
  selected,
}: EdgeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { deleteElements } = useReactFlow();
  const { zoom } = useViewport();
  const screenHitWidth = 12 / Math.max(zoom, 0.01);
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
  const labelX = (source.x + 3 * c1x + 3 * c2x + target.x) / 8;
  const labelY = (source.y + 3 * c1y + 3 * c2y + target.y) / 8;
  const isActive = isHovered || Boolean(selected);

  return (
    <g data-component-id="SA-WB-RUBBER-BAND-EDGE" data-edge-id={id}>
      <BaseEdge
        path={path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={{ ...style, opacity: 0 }}
        interactionWidth={interactionWidth ?? screenHitWidth}
      />
      <path
        d={path}
        fill="none"
        stroke="transparent"
        strokeWidth={screenHitWidth}
        strokeLinecap="round"
        pointerEvents="stroke"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={(event) => {
          const related = event.relatedTarget as Element | null;
          if (related?.closest("[data-component-id='SA-WB-WIRE-CENTER-CONTROL']")) return;
          setIsHovered(false);
        }}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
      />
      <motion.path
        d={path}
        initial={false}
        animate={{
          d: path,
          strokeWidth: (isActive ? 5 : 3) / Math.max(zoom, 0.01),
          filter: isActive
            ? "drop-shadow(0 0 7px rgba(103,232,249,.95))"
            : "drop-shadow(0 0 2px rgba(103,232,249,.28))",
        }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        fill="none"
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={{
          ...style,
          fill: "none",
          strokeLinecap: "round",
          strokeLinejoin: "round",
          pointerEvents: "none",
        }}
      />
      {isActive && (
        <EdgeLabelRenderer>
          <div
            data-component-id="SA-WB-WIRE-CENTER-CONTROL"
            data-inspector-name="Delete the selected wire from its center handle"
            className="nodrag nopan"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
              position: "absolute",
              transform: "translate(-50%, -50%) translate(" + labelX + "px, " + labelY + "px)",
              pointerEvents: "all",
            }}
          >
            <button
              type="button"
              aria-label="Delete connection"
              title="Delete connection"
              onClick={(event) => {
                event.stopPropagation();
                void deleteElements({ edges: [{ id }] });
              }}
              className="whiteboard-wire-center-control"
            >
              Delete
            </button>
          </div>
        </EdgeLabelRenderer>
      )}
    </g>
  );
}
