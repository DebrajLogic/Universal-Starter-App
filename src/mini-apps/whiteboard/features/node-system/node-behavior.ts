// ============================================================================
// SA-WB-NODE-BEHAVIOR-CONTRACT
// Keeps connection permissions and movement rules beside the node system.
// Each node type declares what it can do; engines read the same rule.
// ============================================================================
import type { WhiteboardFlowNode, WhiteboardNodeKind } from "./node.types";
import { RING_NODE_CAPABILITIES } from "./components/nodes/ring/ring.behavior";
import { SPINE_NODE_CAPABILITIES } from "./components/nodes/spine/spine.behavior";

export type WhiteboardMovementRule = "free" | "vertical" | "fixed";

export interface WhiteboardNodeCapabilities {
  canStartWire: boolean;
  canReceiveWire: boolean;
  movement: WhiteboardMovementRule;
}

const DEFAULT_CAPABILITIES: WhiteboardNodeCapabilities = {
  canStartWire: true,
  canReceiveWire: true,
  movement: "free",
};

export const WHITEBOARD_NODE_CAPABILITIES: Record<WhiteboardNodeKind, WhiteboardNodeCapabilities> = {
  root: DEFAULT_CAPABILITIES,
  section: DEFAULT_CAPABILITIES,
  note: DEFAULT_CAPABILITIES,
  folder: DEFAULT_CAPABILITIES,
  page: DEFAULT_CAPABILITIES,
  component: DEFAULT_CAPABILITIES,
  api: DEFAULT_CAPABILITIES,
  database: DEFAULT_CAPABILITIES,
  route: DEFAULT_CAPABILITIES,
  view: DEFAULT_CAPABILITIES,
  feature: DEFAULT_CAPABILITIES,
  engine: DEFAULT_CAPABILITIES,
  shared: DEFAULT_CAPABILITIES,
  container: DEFAULT_CAPABILITIES,
  ring: RING_NODE_CAPABILITIES,
};

export function getWhiteboardNodeCapabilities(
  node: WhiteboardFlowNode | undefined,
): WhiteboardNodeCapabilities | null {
  if (!node) return null;
  if (node.type === "spine") {
    return SPINE_NODE_CAPABILITIES;
  }
  return WHITEBOARD_NODE_CAPABILITIES[node.data.kind];
}
