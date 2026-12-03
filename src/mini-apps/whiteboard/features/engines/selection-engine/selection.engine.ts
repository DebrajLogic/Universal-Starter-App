// ============================================================================
// SA-WB-SELECTION-ENGINE
// Keeps parent and child selections from being moved as separate groups.
// The view asks for the top-level selected blocks before grouping them.
// ============================================================================
import type { WhiteboardFlowNode } from "../../node-system/node.types";

/** SA-WB-TOP-LEVEL-SELECTION — returns only selected blocks without a selected parent. */
export function getWhiteboardTopLevelSelection(
  nodes: WhiteboardFlowNode[],
): string[] {
  const selectedNodes = nodes.filter((node) =>
    node.type === "whiteboard"
    && node.selected
    && node.data.kind !== "root"
    && node.data.kind !== "ring",
  );
  const selectedIds = new Set(selectedNodes.map((node) => node.id));
  const nodesById = new Map(nodes.map((node) => [node.id, node]));

  return selectedNodes
    .filter((node) => {
      let parentId = node.parentId;
      const visited = new Set<string>();
      while (parentId && !visited.has(parentId)) {
        if (selectedIds.has(parentId)) return false;
        visited.add(parentId);
        parentId = nodesById.get(parentId)?.parentId;
      }
      return true;
    })
    .map((node) => node.id);
}
