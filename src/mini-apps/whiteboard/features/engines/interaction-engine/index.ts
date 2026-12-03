// SA-WB-INTERACTION-ENGINE — public entry for tool state, hit tests, and feedback.
export {
  beginWhiteboardConnection,
  cancelWhiteboardConnection,
  createWhiteboardInteractionState,
} from "./interaction-controller.engine";
export {
  findNearestNodeRim,
  getFacingNodeAnchor,
  getNearestEdgeAnchor,
  getNearestSpineAnchor,
} from "./hit-test/hit-test.engine";
export type { WhiteboardEdgeSide, WhiteboardRimHit } from "./hit-test/hit-test.engine";
export { paintConnectSource, paintConnectTarget, paintRimHover } from "./visual-feedback/interaction-feedback.engine";
export { releaseWhiteboardGesture, tryLockWhiteboardGesture } from "./gesture-control/gesture-control.engine";
export type {
  WhiteboardActiveTool,
  WhiteboardGestureMode,
  WhiteboardInteractionState,
  WhiteboardInteractionPhase,
} from "./gesture-control/gesture.types";
export { useWhiteboardConnectInteraction } from "./use-whiteboard-connect-interaction";
export { useWhiteboardToolState } from "./use-whiteboard-tool-state";
