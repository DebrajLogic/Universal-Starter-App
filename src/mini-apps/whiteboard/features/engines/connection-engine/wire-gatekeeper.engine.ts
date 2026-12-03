// ============================================================================
// SA-WB-WIRE-GATEKEEPER-ENGINE
// Rejects self-links and duplicate links before they enter the saved graph.
// ============================================================================
import type { Edge } from "@xyflow/react";

export function canCreateWhiteboardWire(
  sourceId: string,
  targetId: string,
  edges: Edge[],
): boolean {
  if (!sourceId || !targetId || sourceId === targetId) return false;

  return !edges.some((edge) =>
    (edge.source === sourceId && edge.target === targetId)
    || (edge.source === targetId && edge.target === sourceId),
  );
}
