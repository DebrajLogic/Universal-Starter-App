// ============================================================================
// SA-WB-GESTURE-CONTROL-ENGINE
// Locks one pointer action at a time, so wire gestures cannot become block drags.
// ============================================================================
import type { WhiteboardGestureMode } from "./gesture.types";

export function tryLockWhiteboardGesture(
  current: WhiteboardGestureMode,
  requested: Exclude<WhiteboardGestureMode, "idle">,
): WhiteboardGestureMode | null {
  return current === "idle" ? requested : null;
}

export function releaseWhiteboardGesture(): WhiteboardGestureMode {
  return "idle";
}
