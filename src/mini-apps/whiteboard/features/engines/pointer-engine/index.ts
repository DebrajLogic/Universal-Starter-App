// SA-WB-POINTER-ENGINE — public entry for pointer capture and gesture tracking.
export {
  beginWhiteboardPointerSession,
  cancelWhiteboardPointerSession,
  finishWhiteboardPointerSession,
  moveWhiteboardPointerSession,
} from "./pointer-session.engine";
export type { WhiteboardPointerSession } from "./pointer-session.engine";
export { useWhiteboardPointerWire } from "./use-whiteboard-pointer-wire";
