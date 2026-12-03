"use client";

// ============================================================================
// SA-WB-FUNCTION-WIRE
// Makes function links easy to spot with a medium purple curved path.
// ============================================================================
import type { EdgeProps } from "@xyflow/react";
import { WireEdgeBase } from "./WireEdgeBase";

/** SA-WB-FUNCTION-WIRE-VIEW — gives function connections their own visual voice. */
export function FunctionWireEdge(props: EdgeProps) {
  return (
    <WireEdgeBase
      {...props}
      wireType="function"
      routing="curved"
      componentId="SA-WB-FUNCTION-WIRE"
    />
  );
}
