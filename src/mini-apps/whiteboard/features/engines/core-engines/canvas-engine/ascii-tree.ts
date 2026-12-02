// ============================================================================
// WB-ASCII-TREE
// Shows each block once, using folder ownership rather than connection wires.
// A wire describes a relationship; it does not create another folder parent.
// ============================================================================

import type {
  WhiteboardFlowNode,
  WhiteboardNodeData,
} from "../../../node-system/node.types";

function getNodeData(node: WhiteboardFlowNode): WhiteboardNodeData | null {
  return node.type === "whiteboard" ? node.data : null;
}

function getNodeTitle(node: WhiteboardFlowNode): string {
  return getNodeData(node)?.title ?? "";
}

function getParentId(node: WhiteboardFlowNode): string | undefined {
  const data = getNodeData(node);
  return node.parentId ?? data?.treeParentId;
}

function sortByCanvasPosition(
  first: WhiteboardFlowNode,
  second: WhiteboardFlowNode,
): number {
  return first.position.y - second.position.y
    || first.position.x - second.position.x
    || getNodeTitle(first).localeCompare(getNodeTitle(second));
}

/** SA-WB-STRUCTURE-TREE — prints the real folder tree without repeating wired nodes. */
export function buildAsciiTree(nodes: WhiteboardFlowNode[]): string {
  const visibleNodes = nodes.filter((node) => {
    const data = getNodeData(node);
    return node.type !== "spine" && data?.kind !== "ring";
  });

  if (visibleNodes.length === 0) return "BOARD\\n└── (empty)";

  const nodesById = new Map(visibleNodes.map((node) => [node.id, node]));
  const childrenByParent = new Map<string, WhiteboardFlowNode[]>();
  const topLevel: WhiteboardFlowNode[] = [];

  visibleNodes.forEach((node) => {
    const parentId = getParentId(node);
    if (!parentId || parentId === node.id || !nodesById.has(parentId)) {
      topLevel.push(node);
      return;
    }

    const children = childrenByParent.get(parentId) ?? [];
    children.push(node);
    childrenByParent.set(parentId, children);
  });

  childrenByParent.forEach((children) => children.sort(sortByCanvasPosition));
  topLevel.sort(sortByCanvasPosition);

  const root = topLevel.find((node) => getNodeData(node)?.kind === "root");
  const visited = new Set<string>();
  const lines = ["BOARD"];

  const visit = (
    node: WhiteboardFlowNode,
    prefix: string,
    isLast: boolean,
  ) => {
    if (visited.has(node.id)) return;

    lines.push(prefix + (isLast ? "└── " : "├── ") + getNodeTitle(node));
    visited.add(node.id);

    const children = childrenByParent.get(node.id) ?? [];
    children.forEach((child, index) => {
      const childPrefix = prefix + (isLast ? "    " : "│   ");
      visit(child, childPrefix, index === children.length - 1);
    });
  };

  if (root) {
    visit(root, "", true);

    const unlinked = topLevel.filter((node) => node.id !== root.id);
    if (unlinked.length > 0) {
      lines.push("UNLINKED");
      unlinked.forEach((node, index) => {
        visit(node, "", index === unlinked.length - 1);
      });
    }
  } else {
    topLevel.forEach((node, index) => {
      visit(node, "", index === topLevel.length - 1);
    });
  }

  // A broken parent link or a saved cycle must not hide a block from the preview.
  const hiddenNodes = visibleNodes
    .filter((node) => !visited.has(node.id))
    .sort(sortByCanvasPosition);

  if (hiddenNodes.length > 0) {
    lines.push("UNLINKED");
    hiddenNodes.forEach((node, index) => {
      visit(node, "", index === hiddenNodes.length - 1);
    });
  }

  return lines.join("\\n");
}
