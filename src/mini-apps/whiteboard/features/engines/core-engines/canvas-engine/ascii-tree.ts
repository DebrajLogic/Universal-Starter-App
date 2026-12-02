// ============================================================================
// WB-ASCII-TREE
// Turns real connections and container membership into one readable tree.
// Every Next.js block appears under the app root because each one has a real spine branch.
// ============================================================================
import type { Edge } from "@xyflow/react";
import type {
  WhiteboardFlowNode,
  WhiteboardNodeData,
  WhiteboardSpineData,
} from "../../../node-system/node.types";

function getNodeTitle(node: WhiteboardFlowNode): string {
  if (node.type === "spine") {
    return (node.data as WhiteboardSpineData).title;
  }

  return (node.data as WhiteboardNodeData).title;
}

export function buildAsciiTree(
  nodes: WhiteboardFlowNode[],
  edges: Edge[],
): string {
  const visibleNodes = nodes.filter((node) => node.type !== "spine");
  if (visibleNodes.length === 0) return "BOARD\n└── (empty)";

  const nodesById = new Map<string, WhiteboardFlowNode>(
    visibleNodes.map((node) => [node.id, node] as const),
  );
  const outgoing = new Map<string, Array<{ node: WhiteboardFlowNode; label: string }>>();
  const incoming = new Set<string>();

  const addChild = (parentId: string, childId: string, label = "") => {
    const parentExists = nodesById.has(parentId);
    const child = nodesById.get(childId);
    if (!parentExists || !child) return;

    const current = outgoing.get(parentId) ?? [];
    if (!current.some((item) => item.node.id === childId)) {
      current.push({ node: child, label });
      outgoing.set(parentId, current);
    }
    incoming.add(childId);
  };

  // Root-line branches appear under the application root; custom wires keep their own links.
  edges.forEach((edge) => {
    const isRootBranch = (edge.data as { starterAttachment?: boolean } | undefined)
      ?.starterAttachment;
    if (isRootBranch) {
      const child = nodesById.get(edge.target);
      const childData = child?.type === "whiteboard" ? child.data : undefined;
      if (!childData?.treeParentId || childData.treeParentId === "application-root") {
        addChild("application-root", edge.target);
      }
      return;
    }

    addChild(edge.source, edge.target,
      typeof edge.label === "string" ? edge.label : "");
  });

  // Containers and starter blocks create tree structure without adding visible wires.
  visibleNodes.forEach((node) => {
    const data = node.data as WhiteboardNodeData;
    const parentId = node.parentId ?? data.treeParentId;
    if (parentId) addChild(parentId, node.id);
  });

  const visited = new Set<string>();
  const lines = ["BOARD"];

  const visit = (
    node: WhiteboardFlowNode,
    prefix: string,
    isLast: boolean,
    wireLabel = "",
  ) => {
    const connector = isLast ? "└── " : "├── ";
    const label = wireLabel ? " [" + wireLabel + "]" : "";
    lines.push(prefix + connector + getNodeTitle(node) + label);
    visited.add(node.id);

    const children = outgoing.get(node.id) ?? [];
    children.forEach((child, index) => {
      const isChildLast = index === children.length - 1;
      const childPrefix = prefix + (isLast ? "    " : "│   ");

      if (visited.has(child.node.id)) {
        const branch = isChildLast ? "└── " : "├── ";
        lines.push(childPrefix + branch + "↳ " + getNodeTitle(child.node));
        return;
      }

      visit(child.node, childPrefix, isChildLast, child.label);
    });
  };

  const roots = visibleNodes.filter((node) => !incoming.has(node.id));
  roots.forEach((root, index) => {
    visit(root, "", index === roots.length - 1);
  });

  const unlinked = visibleNodes.filter((node) => !visited.has(node.id));
  if (unlinked.length > 0) {
    lines.push("UNLINKED");
    unlinked.forEach((node, index) => {
      if (!visited.has(node.id)) visit(node, "", index === unlinked.length - 1);
    });
  }

  return lines.join("\n");
}
