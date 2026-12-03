// ============================================================================
// SA-WB-SPINE-BEHAVIOR
// Keeps the root shaft fixed while allowing any number of incoming wires.
// ============================================================================
import type { WhiteboardNodeCapabilities } from "../../../node-behavior";

export const SPINE_NODE_CAPABILITIES: WhiteboardNodeCapabilities = {
  canStartWire: false,
  canReceiveWire: true,
  movement: "fixed",
};
