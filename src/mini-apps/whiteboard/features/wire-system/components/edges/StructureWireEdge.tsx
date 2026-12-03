"use client";

// ============================================================================
// SA-WB-STRUCTURE-WIRE
// Makes architecture links easy to follow with a thick yellow right-angle path.
// ============================================================================
import type { EdgeProps } from "@xyflow/react";
import { WireEdgeBase } from "./WireEdgeBase";

/** SA-WB-STRUCTURE-WIRE-VIEW — turns every structure connection into a clear path. */
export function StructureWireEdge(props: EdgeProps) {
  return (
    <WireEdgeBase
      {...props}
      wireType="structure"
      routing="orthogonal"
      componentId="SA-WB-STRUCTURE-WIRE"
    />
  );
}
