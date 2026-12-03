"use client";

// ============================================================================
// SA-WB-VERTICAL-SPINE-NODE
// Draws the fixed root shaft and exposes target-only ports along its height.
// Many blocks can connect here; the shaft never starts or moves a wire.
// ============================================================================
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import type { WhiteboardSpineData } from "../../../node.types";
import { SPINE_NODE_CAPABILITIES } from "./spine.behavior";

export function VerticalSpineNode({ data }: NodeProps) {
  const spineData = data as WhiteboardSpineData;

  return (
    <div
      data-component-id="SA-WB-NODE-VERTICAL-SPINE"
      data-inspector-name="Fixed vertical receiver for multiple incoming wires"
      className="relative h-full w-full whiteboard-spine-hit-area"
    >
      <div className="whiteboard-spine-visible-line absolute inset-y-0 left-1/2 w-[4px] -translate-x-1/2 rounded-full bg-cyan-400 shadow-[0_0_14px_rgba(56,189,248,.55)]" />
      {SPINE_NODE_CAPABILITIES.canReceiveWire && (
        <>
          {spineData.handles.map((handle) => (
            <Handle
              key={handle.id}
              type="target"
              position={handle.side === "left" ? Position.Left : Position.Right}
              id={handle.id}
              style={{
                top: handle.top + "%",
                left: handle.side === "left" ? 0 : undefined,
                right: handle.side === "right" ? 0 : undefined,
              }}
              className="whiteboard-spine-attachment-handle"
            />
          ))}
          <Handle id="spine-target-left" type="target" position={Position.Left} style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)" }} className="whiteboard-free-anchor-handle" />
          <Handle id="spine-target-right" type="target" position={Position.Right} style={{ left: "50%", top: "50%", transform: "translate(-50%, -50%)" }} className="whiteboard-free-anchor-handle" />
        </>
      )}
    </div>
  );
}
