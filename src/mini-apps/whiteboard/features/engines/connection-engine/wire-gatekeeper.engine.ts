// ============================================================================
// SA-WB-WIRE-GATEKEEPER-ENGINE
// Allows many blocks to feed the root line or a spacer, but never lets either
// receiver become a wire source. Starter layout links do not block real wires.
// ============================================================================
import type { Edge } from "@xyflow/react";
import type { WhiteboardFlowNode } from "../../node-system/node.types";
import { getWhiteboardNodeCapabilities } from "../../node-system/node-behavior";

export function canCreateWhiteboardWire(
  sourceId: string,
  targetId: string,
  edges: Edge[],
  nodes: WhiteboardFlowNode[],
): boolean {
  if (!sourceId || !targetId || sourceId === targetId) return false;

  const sourceNode = nodes.find((node) => node.id === sourceId);
  const targetNode = nodes.find((node) => node.id === targetId);

  // Each component owns its permissions; every engine reads the same contract.
  const sourceCapabilities = getWhiteboardNodeCapabilities(sourceNode);
  const targetCapabilities = getWhiteboardNodeCapabilities(targetNode);
  if (!sourceCapabilities?.canStartWire || !targetCapabilities?.canReceiveWire) return false;

  // Starter layout links are visual scaffolding, not user-created connections.
  const userEdges = edges.filter((edge) =>
    !(edge.data as { starterAttachment?: boolean } | undefined)?.starterAttachment,
  );

  return !userEdges.some((edge) =>
    (edge.source === sourceId && edge.target === targetId)
    || (edge.source === targetId && edge.target === sourceId),
  );
}
