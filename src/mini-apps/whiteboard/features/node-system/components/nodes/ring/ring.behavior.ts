// ============================================================================
// SA-WB-RING-BEHAVIOR
// Keeps the spacer on its vertical rail and lets blocks connect into it only.
// ============================================================================
import type { WhiteboardNodeCapabilities } from "../../../node-behavior";

export const RING_NODE_CAPABILITIES: WhiteboardNodeCapabilities = {
  canStartWire: false,
  canReceiveWire: true,
  movement: "vertical",
};
