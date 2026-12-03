// ============================================================================
// SA-WB-TOOL-STATE
// Owns the active canvas tool so toolbar clicks and canvas gestures share one state.
// ============================================================================

"use client";

import { useState } from "react";
import type { WhiteboardActiveTool } from "./gesture-control/gesture.types";

export function useWhiteboardToolState() {
  const [activeTool, setActiveTool] = useState<WhiteboardActiveTool>("select");
  return { activeTool, setActiveTool };
}
