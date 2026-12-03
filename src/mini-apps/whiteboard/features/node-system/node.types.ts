// ============================================================================
// WB-NODE-CONTRACTS
// Gives both boards one clear language for blocks, containers, spines, and wires.
// The canvas reads these shapes; it does not own the project structure.
// ============================================================================
import type { Edge, Node } from "@xyflow/react";

export type WhiteboardMode = "universal" | "nextjs";
export type WhiteboardRole = "public" | "user" | "admin" | "server";
export type WhiteboardRoleFilter = "all" | WhiteboardRole;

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
  | "shared"
  | "container"
  | "ring";

export type SpineSide = "left" | "right";

export interface WhiteboardNodeData extends Record<string, unknown> {
  title: string;
  subtitle: string;
  description: string;
  kind: WhiteboardNodeKind;
  side?: SpineSide;
  /** Stores the node's current Next.js folder depth for lane alignment and tree output. */
  depth?: number;
  /** Lets a person keep a hand-picked folder tone when they choose one. */
  folderTone?: string;
  /** Keeps starter files listed under the application root in the tree preview. */
  treeParentId?: string;
  /** Identifies the spacer that parks this block with a connected group. */
  ringGroupId?: string;
  /** Marks a block as part of the editable Next.js starter template. */
  starter?: boolean;
}

export interface SpineHandle {
  id: string;
  side: SpineSide;
  top: number;
  type?: "source" | "target";
  /** Free handles let people start or finish a connection anywhere along the root line. */
  kind?: "attachment" | "free";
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

export interface WhiteboardEdgeAnchor {
  side: "left" | "right" | "top" | "bottom";
  /** Offset from the side midpoint, stored in canvas units so it follows node movement. */
  offset: number;
}

export interface WhiteboardEdgeAnchors {
  source: WhiteboardEdgeAnchor;
  target: WhiteboardEdgeAnchor;
}

export interface WhiteboardBoardSnapshot {
  nodes: WhiteboardFlowNode[];
  edges: Edge[];
  /** Lets old saved boards receive the new starter layout once, without wiping later edits. */
  templateVersion?: number;
}

export type WhiteboardBoardCollection = Record<
  WhiteboardMode,
  WhiteboardBoardSnapshot
>;

export const WHITEBOARD_NODE_LABELS: Record<WhiteboardNodeKind, string> = {
  root: "Application Root",
  section: "Architecture Section",
  note: "Note",
  folder: "Folder Group",
  page: "Page",
  component: "UI Component",
  api: "API Route",
  database: "Server / DB",
  route: "Route",
  view: "View",
  feature: "Feature",
  engine: "Engine",
  shared: "Shared Module",
  container: "Container",
  ring: "Group Spacer",
};
