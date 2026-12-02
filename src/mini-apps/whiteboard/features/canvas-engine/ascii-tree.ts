// ============================================================================
// WB-ASCII-TREE
// Builds a readable tree from the same nodes and wires shown on the canvas.
// A visited set keeps loops and cross-links from repeating forever.
// ============================================================================
import type { Edge } from "@xyflow/react";
import type {
  WhiteboardFlowNode,
  WhiteboardNodeData,
  WhiteboardSpineData,
} from "../node-system/node.types";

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
  if (nodes.length === 0) return "BOARD\n└── (empty)";

  const nodesById = new Map<string, WhiteboardFlowNode>(
    nodes.map((node) => [node.id, node] as const),
  );
  const outgoing = new Map<string, Edge[]>();
  const incoming = new Set<string>();

  edges.forEach((edge) => {
    const current = outgoing.get(edge.source) ?? [];
    current.push(edge);
    outgoing.set(edge.source, current);
    incoming.add(edge.target);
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

    const children = (outgoing.get(node.id) ?? [])
      .map((edge) => ({
        node: nodesById.get(edge.target),
        label: typeof edge.label === "string" ? edge.label : "",
      }))
      .filter((item): item is {
        node: WhiteboardFlowNode;
        label: string;
      } => Boolean(item.node));

    children.forEach((child, index) => {
      const isChildLast = index === children.length - 1;
      const childPrefix = prefix + (isLast ? "    " : "│   ");

      if (visited.has(child.node.id)) {
        const branch = isChildLast ? "└── " : "├── ";
        lines.push(
          childPrefix + branch + "↳ " + getNodeTitle(child.node),
        );
        return;
      }

      visit(child.node, childPrefix, isChildLast, child.label);
    });
  };

  const roots = nodes.filter((node) => !incoming.has(node.id));
  roots.forEach((root, index) => {
    visit(root, "", index === roots.length - 1);
  });

  const unlinked = nodes.filter((node) => !visited.has(node.id));
  if (unlinked.length > 0) {
    lines.push("UNLINKED");
    unlinked.forEach((node, index) => {
      if (!visited.has(node.id)) {
        visit(node, "", index === unlinked.length - 1);
      }
    });
  }

  return lines.join("\n");
}
