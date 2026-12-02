// ============================================================================
// SA-WHITEBOARD-NODE-CONTRACTS
// Gives both whiteboards one clear language for blocks, spines, and connections.
// The visual canvas reads these shapes; it does not own the project structure.
// ============================================================================
import type { Edge, Node } from "@xyflow/react";

export type WhiteboardMode = "universal" | "nextjs";

export type WhiteboardNodeKind =
  | "root"
  | "section"
  | "note"
  | "folder"
  | "page"
  | "component"
  | "api"
  | "database"
  | "route"
  | "view"
  | "feature"
  | "engine"
  | "shared";

export type SpineSide = "left" | "right";

export interface WhiteboardNodeData extends Record<string, unknown> {
  title: string;
  subtitle: string;
  description: string;
  kind: WhiteboardNodeKind;
  side?: SpineSide;
}

export interface SpineHandle {
  id: string;
  side: SpineSide;
  top: number;
}

export interface WhiteboardSpineData extends Record<string, unknown> {
  title: string;
  hasRootTarget: boolean;
  parentSide?: SpineSide;
  handles: SpineHandle[];
}

export type WhiteboardCardNode = Node<WhiteboardNodeData, "whiteboard">;
export type WhiteboardSpineNode = Node<WhiteboardSpineData, "spine">;
export type WhiteboardFlowNode = WhiteboardCardNode | WhiteboardSpineNode;

export interface WhiteboardBoardSnapshot {
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
}

export type WhiteboardBoardCollection = Record<
  WhiteboardMode,
  WhiteboardBoardSnapshot
>;

export const WHITEBOARD_NODE_LABELS: Record<WhiteboardNodeKind, string> = {
  root: "Application Root",
  section: "Architecture Section",
  note: "Note",
  folder: "Folder",
  page: "Page",
  component: "Component",
  api: "API Route",
  database: "Database",
  route: "Route",
  view: "View",
  feature: "Feature",
  engine: "Engine",
  shared: "Shared Module",
};
