// SA-WB-CONNECTION-ENGINE — public entry for wire checks and route preparation.
export { canCreateWhiteboardWire } from "./wire-gatekeeper.engine";
export { prepareWhiteboardStructureConnection } from "./connection-planner.engine";
export {
  createWhiteboardWireEdge,
  prepareWhiteboardConnection,
  reconnectWhiteboardWire,
} from "./connection-operations.engine";
