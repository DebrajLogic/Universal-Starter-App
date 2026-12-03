// ============================================================================
// WB-ASCII-TREE
// Reports real wire groups so the preview never invents parent-child links.
// Canvas position and saved folder hints never count as connections.
// ============================================================================

import type { Edge } from "@xyflow/react";

import type {
  WhiteboardFlowNode,
  WhiteboardMode,
} from "../../../node-system/node.types";

export interface AsciiTreeLine {
  text: string;
  isFloating: boolean;
}

export interface AsciiTreePreview {
  text: string;
  lines: AsciiTreeLine[];
}

function getNodeTitle(node: WhiteboardFlowNode): string {
  return node.type === "whiteboard" ? node.data.title : "";
}

function sortByCanvasPosition(
  first: WhiteboardFlowNode,
  second: WhiteboardFlowNode,
): number {
  return first.position.y - second.position.y
    || first.position.x - second.position.x
    || getNodeTitle(first).localeCompare(getNodeTitle(second));
}

/** SA-WB-REAL-WIRE-GROUPS — finds groups using only visible, user-drawn wires. */
function getConnectedGroups(
  nodes: WhiteboardFlowNode[],
  edges: Edge[],
): WhiteboardFlowNode[][] {
  const nodesById = new Map(nodes.map((node) => [node.id, node]));
  const neighbors = new Map<string, Set<string>>(
    nodes.map((node) => [node.id, new Set<string>()]),
  );

  edges.forEach((edge) => {
    const edgeData = edge.data as
      | { starterAttachment?: boolean }
      | undefined;

    // The Next.js spine adds these wires to keep cards attached visually.
    // They are layout guides, not connections a person drew.
    if (edgeData?.starterAttachment) return;

    const source = nodesById.get(edge.source);
    const target = nodesById.get(edge.target);

    // Ignore spine, spacer, deleted-node, and other non-component links.
    if (
      !source
      || !target
      || source.type !== "whiteboard"
      || target.type !== "whiteboard"
      || source.data.kind === "ring"
      || target.data.kind === "ring"
    ) return;

    neighbors.get(source.id)?.add(target.id);
    neighbors.get(target.id)?.add(source.id);
  });

  const visited = new Set<string>();
  const groups: WhiteboardFlowNode[][] = [];

  nodes.forEach((startNode) => {
    if (visited.has(startNode.id)) return;

    const group: WhiteboardFlowNode[] = [];
    const pending = [startNode.id];

    while (pending.length > 0) {
      const currentId = pending.pop();
      if (!currentId || visited.has(currentId)) continue;

      visited.add(currentId);
      const currentNode = nodesById.get(currentId);
      if (!currentNode) continue;

      group.push(currentNode);
      neighbors.get(currentId)?.forEach((neighborId) => {
        if (!visited.has(neighborId)) pending.push(neighborId);
      });
    }

    groups.push(group.sort(sortByCanvasPosition));
  });

  return groups;
}

/** SA-WB-STRUCTURE-TREE — prints the real wire groups in the board's tree layout. */
export function buildAsciiTree(
  nodes: WhiteboardFlowNode[],
  edges: Edge[],
  mode: WhiteboardMode,
): AsciiTreePreview {
  const visibleNodes = nodes.filter(
    (node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> =>
      node.type === "whiteboard" && node.data.kind !== "ring",
  );
  const root = mode === "nextjs"
    ? visibleNodes.find((node) => node.data.kind === "root")
    : undefined;
  const groups = getConnectedGroups(visibleNodes, edges);
  const rootGroup = root
    ? groups.find((group) => group.some((node) => node.id === root.id))
    : undefined;
  const otherGroups = groups.filter((group) => group !== rootGroup);
  const lines: AsciiTreeLine[] = [];

  if (mode === "nextjs") {
    // Keep the App Root visible even if an old or damaged save omits its node.
    lines.push({
      text: root?.data.title || "Next.js Application",
      isFloating: false,
    });
    lines.push({ text: "|", isFloating: false });
  } else {
    // Freeform boards keep the same vertical tree spine, without an app label.
    lines.push({ text: "|", isFloating: false });
  }

  const addGroupLine = (group: WhiteboardFlowNode[]) => {
    const members = group
      .filter((node) => node.id !== root?.id)
      .sort(sortByCanvasPosition);

    if (members.length === 0) return;

    const labels = members.map((node) => "[" + getNodeTitle(node) + "]");
    const hasDirectWire = members.length === 2 && edges.some((edge) => {
      const edgeData = edge.data as
        | { starterAttachment?: boolean }
        | undefined;
      return !edgeData?.starterAttachment
        && (
          (edge.source === members[0].id && edge.target === members[1].id)
          || (edge.source === members[1].id && edge.target === members[0].id)
        );
    });
    const separator = hasDirectWire ? " ─── " : " · ";
    const isFloating = members.length === 1
      && (groups.find((item) => item === group)?.length ?? 0) === 1;

    lines.push({
      text: "|--- " + labels.join(separator),
      isFloating,
    });
    lines.push({ text: "|", isFloating: false });
  };

  if (rootGroup) addGroupLine(rootGroup);
  otherGroups.forEach(addGroupLine);

  if (visibleNodes.length === 0) {
    lines.push({ text: "|--- (empty)", isFloating: false });
    lines.push({ text: "|", isFloating: false });
  }

  const text = lines.map((line) => line.text).join("\n");
  return { text, lines };
}
