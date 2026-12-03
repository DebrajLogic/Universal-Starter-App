"use client";

// ============================================================================
// SA-WB-WIRE-EDGE-BASE
// Gives all wire types the same hover, selection, and delete controls.
// ============================================================================
import { useState } from "react";
import { motion } from "motion/react";
import {
  BaseEdge,
  EdgeLabelRenderer,
  useReactFlow,
  useViewport,
} from "@xyflow/react";
import type { EdgeProps } from "@xyflow/react";

import { getWhiteboardWireStyle } from "../../wire.config";
import type { WhiteboardWireType } from "../../wire.types";
import {
  applyWhiteboardAnchorOffset,
  getWhiteboardWireGeometry,
} from "../../wire-routing";
import type { WhiteboardEdgeAnchor } from "../../../node-system/node.types";

interface WireEdgeData {
  anchors?: {
    source?: WhiteboardEdgeAnchor;
    target?: WhiteboardEdgeAnchor;
  };
  starterAttachment?: boolean;
}

interface WireEdgeBaseProps extends EdgeProps {
  wireType: WhiteboardWireType;
  routing: "orthogonal" | "curved";
  componentId: string;
}

/** SA-WB-WIRE-EDGE-BASE-VIEW — one shared interaction layer for every wire. */
export function WireEdgeBase({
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
  data,
  selected,
  wireType,
  routing,
  componentId,
}: WireEdgeBaseProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { deleteElements } = useReactFlow();
  const { zoom } = useViewport();
  const safeZoom = Math.max(zoom, 0.01);
  const hitWidth = 12 / safeZoom;
  const edgeData = data as WireEdgeData | undefined;
  const wireStyle = getWhiteboardWireStyle(wireType);
  const source = applyWhiteboardAnchorOffset(
    sourceX,
    sourceY,
    edgeData?.anchors?.source,
  );
  const target = applyWhiteboardAnchorOffset(
    targetX,
    targetY,
    edgeData?.anchors?.target,
  );
  const geometry = getWhiteboardWireGeometry(
    source.x,
    source.y,
    target.x,
    target.y,
    sourcePosition,
    targetPosition,
    routing,
  );

  // Starter links keep their quiet blue scaffold look. Real wires use the
  // selected wire type, not the color of the block they happen to touch.
  const isStarterAttachment = Boolean(edgeData?.starterAttachment);
  const starterStroke = typeof style?.stroke === "string"
    ? style.stroke
    : "#38BDF8";
  const starterWidth = typeof style?.strokeWidth === "number"
    ? style.strokeWidth
    : 2.6;
  const stroke = isStarterAttachment ? starterStroke : wireStyle.color;
  const strokeWidth = isStarterAttachment
    ? starterWidth
    : wireStyle.strokeWidth;
  const isActive = isHovered || Boolean(selected);

  return (
    <g data-component-id={componentId} data-edge-id={id}>
      <BaseEdge
        path={geometry.path}
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={{ ...style, opacity: 0 }}
        interactionWidth={hitWidth}
      />
      <path
        d={geometry.path}
        fill="none"
        stroke="transparent"
        strokeWidth={hitWidth}
        strokeLinecap="round"
        pointerEvents="stroke"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={(event) => {
          const related = event.relatedTarget;
          if (
            related instanceof Element
            && related.closest(
              "[data-component-id='SA-WB-WIRE-CENTER-CONTROL']",
            )
          ) return;

          setIsHovered(false);
        }}
        onFocus={() => setIsHovered(true)}
        onBlur={() => setIsHovered(false)}
      />
      <motion.path
        d={geometry.path}
        initial={false}
        animate={{
          d: geometry.path,
          strokeWidth: (isActive ? strokeWidth + 2 : strokeWidth) / safeZoom,
          filter: isActive
            ? "drop-shadow(0 0 7px " + stroke + ")"
            : "drop-shadow(0 0 2px " + stroke + ")",
        }}
        transition={{ type: "spring", stiffness: 500, damping: 30 }}
        fill="none"
        markerEnd={markerEnd}
        markerStart={markerStart}
        style={{
          ...style,
          fill: "none",
          stroke,
          strokeWidth: strokeWidth / safeZoom,
          strokeLinecap: "round",
          strokeLinejoin: "round",
          pointerEvents: "none",
        }}
      />
      {isActive && (
        <EdgeLabelRenderer>
          <div
            data-component-id="SA-WB-WIRE-CENTER-CONTROL"
            data-inspector-name="Delete this wire from its center handle"
            className="nodrag nopan"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
            style={{
              position: "absolute",
              transform:
                "translate(-50%, -50%) translate("
                + geometry.labelX + "px, " + geometry.labelY + "px)",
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
