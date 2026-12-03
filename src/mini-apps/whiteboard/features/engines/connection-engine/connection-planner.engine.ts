// ============================================================================
// SA-WB-CONNECTION-PLANNER
// Prepares valid Structure links and moves the child to meet its route.
// Keeping this beside connection rules stops the graph store from drawing wires.
// ============================================================================

import type { Connection } from "@xyflow/react";
import type {
  WhiteboardBoardSnapshot,
  WhiteboardEdgeAnchors,
  WhiteboardFlowNode,
} from "../../node-system/node.types";
import { getWhiteboardAbsolutePosition, getWhiteboardNodeSize } from "../object-engine/object-operations.engine";
import { STRUCTURE_WIRE_DROP } from "../../wire-system/wire.config";

/** SA-WB-STRUCTURE-CHILD-ALIGNMENT — lines the child up with the wire's right-angle run. */
function moveStructureChildToWireLevel(
  board: WhiteboardBoardSnapshot,
  sourceNode: Extract<WhiteboardFlowNode, { type: "whiteboard" }>,
  targetNode: Extract<WhiteboardFlowNode, { type: "whiteboard" }>,
): WhiteboardFlowNode[] {
  const nodesById = new Map(board.nodes.map((node) => [node.id, node]));
  const sourcePosition = getWhiteboardAbsolutePosition(sourceNode, nodesById);
  const sourceSize = getWhiteboardNodeSize(sourceNode);
  const targetPosition = getWhiteboardAbsolutePosition(targetNode, nodesById);
  const targetSize = getWhiteboardNodeSize(targetNode);

  const desiredTargetTop = sourcePosition.y + sourceSize.height
    + STRUCTURE_WIRE_DROP - targetSize.height / 2;
  const verticalDelta = desiredTargetTop - targetPosition.y;
  const desiredTargetLeft = sourcePosition.x + sourceSize.width + 48;
  const horizontalDelta = Math.max(0, desiredTargetLeft - targetPosition.x);

  if (Math.abs(verticalDelta) < 0.1 && horizontalDelta === 0) {
    return board.nodes;
  }

  const movingIds = new Set<string>([targetNode.id]);
  const pending = [targetNode.id];

  while (pending.length > 0) {
    const parentId = pending.pop();
    if (!parentId) continue;

    board.nodes.forEach((node) => {
      if (
        node.type === "whiteboard"
        && node.data.treeParentId === parentId
        && !movingIds.has(node.id)
      ) {
        movingIds.add(node.id);
        pending.push(node.id);
      }
    });
  }

  return board.nodes.map((node) => {
    if (!movingIds.has(node.id)) return node;
    if (node.parentId && movingIds.has(node.parentId)) return node;

    return {
      ...node,
      position: {
        x: node.position.x + horizontalDelta,
        y: node.position.y + verticalDelta,
      },
    };
  });
}

/** SA-WB-STRUCTURE-CONNECTION — uses the same source and target handles every time. */
export function prepareWhiteboardStructureConnection(
  board: WhiteboardBoardSnapshot,
  connection: Connection,
): {
  connection: Connection;
  nodes: WhiteboardFlowNode[];
  anchors?: WhiteboardEdgeAnchors;
} {
  const sourceNode = board.nodes.find((node) => node.id === connection.source);
  const targetNode = board.nodes.find((node) => node.id === connection.target);

  if (
    sourceNode?.type !== "whiteboard"
    || targetNode?.type !== "whiteboard"
    || sourceNode.data.kind === "ring"
    || targetNode.data.kind === "root"
    || targetNode.data.kind === "ring"
  ) {
    return { connection, nodes: board.nodes };
  }

  return {
    connection: {
      ...connection,
      sourceHandle: "free-bottom",
      targetHandle: "target-free-left",
    },
    nodes: moveStructureChildToWireLevel(board, sourceNode, targetNode),
    anchors: {
      source: { side: "bottom", offset: 0 },
      target: { side: "left", offset: 0 },
    },
  };
}
