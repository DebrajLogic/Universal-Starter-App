"use client";

// ============================================================================
// SA-WB-OTHER-WIRE
// Keeps the undecided third wire thin and neutral until its job is defined.
// ============================================================================
import type { EdgeProps } from "@xyflow/react";
import { WireEdgeBase } from "./WireEdgeBase";

/** SA-WB-OTHER-WIRE-VIEW — reserves a thin style for the third wire type. */
export function OtherWireEdge(props: EdgeProps) {
  return (
    <WireEdgeBase
      {...props}
      wireType="other"
      routing="curved"
      componentId="SA-WB-OTHER-WIRE"
    />
  );
}
