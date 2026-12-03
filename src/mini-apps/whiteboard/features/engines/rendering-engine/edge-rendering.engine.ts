// ============================================================================
// SA-WB-RENDERING-ENGINE
// Turns saved edge data into the display edges used by the canvas.
// Saved edges stay untouched; filters and renderer choices live in this layer.
// ============================================================================
import type { Edge } from "@xyflow/react";
import type { WhiteboardRoleFilter } from "../../node-system/node.types";
import {
  DEFAULT_WHITEBOARD_WIRE_TYPE,
  getWhiteboardWireEdgeType,
  isWhiteboardWireType,
} from "../../wire-system/wire.config";

/** SA-WB-EDGE-RENDER-MODEL — preserves starter lines and applies the active role filter. */
export function getWhiteboardRenderableEdges(
  edges: Edge[],
  roleFilter: WhiteboardRoleFilter,
): Edge[] {
  return edges.map((edge) => {
    const edgeData = edge.data as {
      role?: string;
      starterAttachment?: boolean;
      wireType?: unknown;
    } | undefined;
    const role = edgeData?.role ?? "public";
    const wireType = isWhiteboardWireType(edgeData?.wireType)
      ? edgeData.wireType
      : DEFAULT_WHITEBOARD_WIRE_TYPE;

    return {
      ...edge,
      type: edgeData?.starterAttachment
        ? "rubberBand"
        : getWhiteboardWireEdgeType(wireType),
      hidden: !edgeData?.starterAttachment
        && roleFilter !== "all"
        && role !== roleFilter,
    };
  });
}
