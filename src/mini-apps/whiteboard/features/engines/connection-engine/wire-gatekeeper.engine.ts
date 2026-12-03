// ============================================================================
// SA-WB-WIRE-GATEKEEPER-ENGINE
// Allows many blocks to feed the root line or a spacer, but never lets either
// receiver become a wire source. Starter layout links do not block real wires.
// ============================================================================
import type { Edge } from "@xyflow/react";
import type { WhiteboardFlowNode } from "../../node-system/node.types";

export function canCreateWhiteboardWire(
  sourceId: string,
  targetId: string,
  edges: Edge[],
  nodes: WhiteboardFlowNode[],
): boolean {
  if (!sourceId || !targetId || sourceId === targetId) return false;

  const sourceNode = nodes.find((node) => node.id === sourceId);
  const targetNode = nodes.find((node) => node.id === targetId);

  // The spine and spacer are receivers. A drag can never start a wire from either one.
  if (
    sourceNode?.type === "spine"
    || (sourceNode?.type === "whiteboard" && sourceNode.data.kind === "ring")
  ) return false;

  // The spacer only accepts incoming wires. It never sends or fans them out.
  if (
    targetNode?.type === "whiteboard"
    && targetNode.data.kind === "ring"
    && sourceNode?.type !== "whiteboard"
  ) return false;

  // Starter layout links are visual scaffolding, not user-created connections.
  const userEdges = edges.filter((edge) =>
    !(edge.data as { starterAttachment?: boolean } | undefined)?.starterAttachment,
  );

  return !userEdges.some((edge) =>
    (edge.source === sourceId && edge.target === targetId)
    || (edge.source === targetId && edge.target === sourceId),
  );
}
