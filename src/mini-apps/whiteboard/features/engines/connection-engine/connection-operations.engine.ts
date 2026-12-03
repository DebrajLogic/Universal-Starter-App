// ============================================================================
// SA-WB-CONNECTION-OPERATIONS
// Owns the full connect and reconnect rules before the graph store saves them.
// Every input path uses the same gatekeeper, route planner, and wire appearance.
// ============================================================================

import { reconnectEdge as reconnectFlowEdge } from "@xyflow/react";
import type { Connection, Edge } from "@xyflow/react";
import type {
  WhiteboardBoardSnapshot,
  WhiteboardEdgeAnchors,
  WhiteboardFlowNode,
} from "../../node-system/node.types";
import {
  DEFAULT_WHITEBOARD_WIRE_TYPE,
  getWhiteboardWireStyle,
} from "../../wire-system/wire.config";
import type { WhiteboardWireType } from "../../wire-system/wire.types";
import { canCreateWhiteboardWire } from "./wire-gatekeeper.engine";
import { prepareWhiteboardStructureConnection } from "./connection-planner.engine";
import { reportWhiteboardEngineActivity } from "../engine-activity/engine-activity.store";

export function prepareWhiteboardConnection(
  board: WhiteboardBoardSnapshot,
  connection: Connection,
  anchors: WhiteboardEdgeAnchors | undefined,
  wireType: WhiteboardWireType,
): {
  connection: Connection;
  nodes: WhiteboardFlowNode[];
  anchors?: WhiteboardEdgeAnchors;
} | null {
  reportWhiteboardEngineActivity("connection");
  if (!canCreateWhiteboardWire(
    connection.source,
    connection.target,
    board.edges,
    board.nodes,
  )) return null;

  if (wireType !== "structure") {
    return { connection, nodes: board.nodes, anchors };
  }

  const prepared = prepareWhiteboardStructureConnection(board, connection);
  return {
    ...prepared,
    anchors: prepared.anchors ?? anchors,
  };
}

/** SA-WB-WIRE-EDGE-DATA — saves the wire type and its matching display style. */
export function createWhiteboardWireEdge(
  connection: Connection,
  anchors: WhiteboardEdgeAnchors | undefined,
  wireType: WhiteboardWireType = DEFAULT_WHITEBOARD_WIRE_TYPE,
): Connection & Omit<Edge, "id"> {
  const style = getWhiteboardWireStyle(wireType);
  return {
    ...connection,
    type: style.edgeType,
    animated: false,
    selectable: true,
    focusable: true,
    interactionWidth: 12,
    data: {
      role: "public",
      wireType,
      stroke: style.color,
      ...(anchors ? { anchors } : {}),
    },
    style: {
      stroke: style.color,
      strokeWidth: style.strokeWidth,
      strokeOpacity: 0.96,
    },
  };
}

/** SA-WB-WIRE-RECONNECT — keeps the old wire type and rejects invalid endpoints. */
export function reconnectWhiteboardWire(
  board: WhiteboardBoardSnapshot,
  oldEdge: Edge,
  connection: Connection,
): { nodes: WhiteboardFlowNode[]; edges: Edge[] } | null {
  reportWhiteboardEngineActivity("connection");
  const edgeData = oldEdge.data as {
    wireType?: WhiteboardWireType;
    starterAttachment?: boolean;
  } | undefined;
  const isStructureWire = !edgeData?.starterAttachment
    && (!edgeData?.wireType || edgeData.wireType === "structure");
  const wireType = edgeData?.wireType ?? DEFAULT_WHITEBOARD_WIRE_TYPE;
  const prepared: {
    connection: Connection;
    nodes: WhiteboardFlowNode[];
    anchors?: WhiteboardEdgeAnchors;
  } = isStructureWire
    ? prepareWhiteboardStructureConnection(board, connection)
    : { connection, nodes: board.nodes, anchors: undefined };
  const remainingEdges = board.edges.filter((edge) => edge.id !== oldEdge.id);

  if (!canCreateWhiteboardWire(
    prepared.connection.source,
    prepared.connection.target,
    remainingEdges,
    board.nodes,
  )) return null;

  const edges = reconnectFlowEdge(oldEdge, prepared.connection, board.edges)
    .map((edge) => ({
      ...edge,
      type: edge.type ?? oldEdge.type ?? "rubberBand",
      ...(prepared.anchors
        ? { data: { ...edge.data, anchors: prepared.anchors, wireType } }
        : {}),
    }));

  return { nodes: prepared.nodes, edges };
}
