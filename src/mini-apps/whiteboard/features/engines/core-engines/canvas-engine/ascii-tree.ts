// WB-ASCII-TREE — lists only components that participate in a real wire connection.
import type { Edge } from "@xyflow/react";
import type { WhiteboardFlowNode, WhiteboardMode } from "../../../node-system/node.types";
export interface AsciiTreeLine { text: string; isFloating: boolean; }
export interface AsciiTreePreview { text: string; lines: AsciiTreeLine[]; }
function getNodeTitle(node: WhiteboardFlowNode): string { return node.type === "whiteboard" ? node.data.title : ""; }
function sortByCanvasPosition(a: WhiteboardFlowNode, b: WhiteboardFlowNode): number {
  return a.position.y - b.position.y || a.position.x - b.position.x || getNodeTitle(a).localeCompare(getNodeTitle(b));
}
/** SA-WB-REAL-WIRE-GROUPS — keeps isolated blocks out and follows ring/root links. */
function getConnectedGroups(nodes: WhiteboardFlowNode[], edges: Edge[], mode: WhiteboardMode): WhiteboardFlowNode[][] {
  const byId = new Map(nodes.map((node) => [node.id, node]));
  const neighbors = new Map<string, Set<string>>(nodes.map((node) => [node.id, new Set<string>()]));
  const degree = new Map(nodes.map((node) => [node.id, 0]));
  edges.forEach((edge) => {
    const data = edge.data as { starterAttachment?: boolean } | undefined;
    if (data?.starterAttachment) return;
    const source = byId.get(edge.source); const target = byId.get(edge.target);
    if (!source || !target) return;
    neighbors.get(source.id)?.add(target.id); neighbors.get(target.id)?.add(source.id);
    degree.set(source.id, (degree.get(source.id) ?? 0) + 1);
    degree.set(target.id, (degree.get(target.id) ?? 0) + 1);
  });
  if (mode === "nextjs") {
    const root = nodes.find((node) => node.type === "whiteboard" && node.data.kind === "root");
    const spine = nodes.find((node) => node.type === "spine");
    if (root && spine) { neighbors.get(root.id)?.add(spine.id); neighbors.get(spine.id)?.add(root.id); }
  }
  const visited = new Set<string>(); const groups: WhiteboardFlowNode[][] = [];
  nodes.forEach((start) => {
    if (visited.has(start.id)) return;
    const group: WhiteboardFlowNode[] = []; const pending = [start.id]; let hasRealWire = false;
    while (pending.length) {
      const id = pending.pop(); if (!id || visited.has(id)) continue;
      visited.add(id); const node = byId.get(id); if (!node) continue;
      group.push(node); if ((degree.get(id) ?? 0) > 0) hasRealWire = true;
      neighbors.get(id)?.forEach((neighbor) => { if (!visited.has(neighbor)) pending.push(neighbor); });
    }
    if (hasRealWire) groups.push(group.sort(sortByCanvasPosition));
  });
  return groups;
}
/** SA-WB-STRUCTURE-TREE — prints connected groups without inventing folder links. */
export function buildAsciiTree(nodes: WhiteboardFlowNode[], edges: Edge[], mode: WhiteboardMode): AsciiTreePreview {
  const root = mode === "nextjs" ? nodes.find((node): node is Extract<WhiteboardFlowNode, { type: "whiteboard" }> => node.type === "whiteboard" && node.data.kind === "root") : undefined;
  const lines: AsciiTreeLine[] = [];
  if (mode === "nextjs") lines.push({ text: root?.data.title || "Next.js Application", isFloating: false });
  lines.push({ text: "|", isFloating: false });
  getConnectedGroups(nodes, edges, mode).forEach((group) => {
    const members = group.filter((node) => node.type === "whiteboard" && node.data.kind !== "ring" && node.id !== root?.id).sort(sortByCanvasPosition);
    if (!members.length) return;
    const labels = members.map((node) => "[" + getNodeTitle(node) + "]");
    const direct = members.length === 2 && edges.some((edge) => {
      const data = edge.data as { starterAttachment?: boolean } | undefined;
      return !data?.starterAttachment && ((edge.source === members[0].id && edge.target === members[1].id) || (edge.source === members[1].id && edge.target === members[0].id));
    });
    lines.push({ text: "|--- " + labels.join(direct ? " ─── " : " · "), isFloating: true });
    lines.push({ text: "|", isFloating: false });
  });
  return { text: lines.map((line) => line.text).join("\n"), lines };
}
