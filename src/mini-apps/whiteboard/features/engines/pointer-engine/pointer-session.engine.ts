// ============================================================================
// SA-WB-POINTER-SESSION-ENGINE
// Tracks one pointer from the first edge press to release or cancellation.
// Keeping this small state machine outside the canvas stops pointer identity
// and movement details from getting mixed into drawing and board rules.
// ============================================================================

import type { WhiteboardEdgeSide } from "../interaction-engine/hit-test/hit-test.engine";

export interface WhiteboardPointerSession {
  pointerId: number;
  sourceNodeId: string;
  sourceSide: WhiteboardEdgeSide;
  sourceOffset: number;
  sourceClientX: number;
  sourceClientY: number;
  currentClientX: number;
  currentClientY: number;
}

/** SA-WB-POINTER-BEGIN — starts only one wire gesture for the captured pointer. */
export function beginWhiteboardPointerSession(input: {
  pointerId: number;
  sourceNodeId: string;
  sourceSide: WhiteboardEdgeSide;
  sourceOffset: number;
  sourceClientX: number;
  sourceClientY: number;
}): WhiteboardPointerSession {
  return {
    ...input,
    currentClientX: input.sourceClientX,
    currentClientY: input.sourceClientY,
  };
}

/** SA-WB-POINTER-MOVE — updates the live pointer without touching saved board data. */
export function moveWhiteboardPointerSession(
  session: WhiteboardPointerSession,
  pointerId: number,
  clientX: number,
  clientY: number,
): WhiteboardPointerSession {
  if (session.pointerId !== pointerId) return session;

  return { ...session, currentClientX: clientX, currentClientY: clientY };
}

/** SA-WB-POINTER-END — accepts release only from the pointer that began the gesture. */
export function finishWhiteboardPointerSession(
  session: WhiteboardPointerSession | null,
  pointerId: number,
): WhiteboardPointerSession | null {
  return session?.pointerId === pointerId ? session : null;
}

/** SA-WB-POINTER-CANCEL — clears a gesture after pointer cancel or capture loss. */
export function cancelWhiteboardPointerSession(
  session: WhiteboardPointerSession | null,
  pointerId?: number,
): WhiteboardPointerSession | null {
  if (!session || (pointerId !== undefined && session.pointerId !== pointerId)) {
    return session;
  }

  return null;
}
