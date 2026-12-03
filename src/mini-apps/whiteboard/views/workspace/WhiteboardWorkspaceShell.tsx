"use client";

// ============================================================================
// SA-WB-WORKSPACE-SHELL
// Gives the canvas the full screen while keeping the app header one click away.
// The liquid fold is limited to Whiteboard workspace routes only.
// ============================================================================
import { useState } from "react";
import { motion } from "motion/react";
import { Maximize2, Minimize2 } from "lucide-react";
import { Header } from "@/MainApp";

import { WhiteboardView } from "./WhiteboardView";
import type { WhiteboardMode } from "../../features/node-system/node.types";

interface WhiteboardWorkspaceShellProps {
  mode: WhiteboardMode;
}

export function WhiteboardWorkspaceShell({
  mode,
}: WhiteboardWorkspaceShellProps) {
  // Open every workspace with the header tucked away so the board gets the full screen.
  const [isHeaderCollapsed, setIsHeaderCollapsed] = useState(true);

  return (
    <div
      data-component-id="SA-WB-LIQUID-HEADER-SHELL"
      data-inspector-name="Whiteboard-only collapsible app header"
      className="relative flex h-dvh min-h-0 flex-col overflow-hidden bg-color_1 text-color_4"
    >
      <motion.div
        initial={false}
        animate={{
          height: isHeaderCollapsed ? 0 : "auto",
          opacity: isHeaderCollapsed ? 0 : 1,
          scaleY: isHeaderCollapsed ? 0.12 : 1,
          filter: isHeaderCollapsed ? "blur(10px)" : "blur(0px)",
          clipPath: isHeaderCollapsed
            ? "inset(0 calc(100% - 44px) 0 0 round 22px)"
            : "inset(0 0 0 0 round 0px)",
          filter: isHeaderCollapsed ? "blur(2px)" : "blur(0px)",
        }}
        transition={{
          height: { type: "spring", stiffness: 260, damping: 30 },
          clipPath: { type: "spring", stiffness: 220, damping: 27 },
          opacity: { duration: isHeaderCollapsed ? 0.12 : 0.2 },
          filter: { duration: 0.2 },
        }}
        style={{
          transformOrigin: "top left",
          overflow: "hidden",
          pointerEvents: isHeaderCollapsed ? "none" : "auto",
        }}
        aria-hidden={isHeaderCollapsed}
        className="relative z-50 shrink-0"
      >
        <Header
          brandName="Whiteboards"
          brandHref="/whiteboard"
          navItems={[
            { label: "All Apps", href: "/" },
            { label: "Whiteboard Home", href: "/whiteboard" },
          ]}
          rightSlot={
            <button
              type="button"
              onClick={() => setIsHeaderCollapsed(true)}
              aria-label="Collapse Whiteboard header"
              title="Make more room for the board"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-color_3 text-color_4 transition hover:bg-color_3 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
            >
              <Minimize2 size={15} />
            </button>
          }
        />
      </motion.div>

      {isHeaderCollapsed && (
        <motion.button
          type="button"
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.94 }}
          transition={{ type: "spring", stiffness: 360, damping: 24 }}
          onClick={() => setIsHeaderCollapsed(false)}
          aria-label="Expand Whiteboard header"
          title="Show app header"
          className="absolute left-3 top-3 z-[80] flex h-11 w-11 items-center justify-center rounded-full border border-cyan-300/35 bg-slate-900/95 text-slate-100 shadow-[0_0_24px_rgba(34,211,238,.22)] backdrop-blur-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400"
        >
          <Maximize2 size={17} />
        </motion.button>
      )}

      <main className="relative flex min-h-0 flex-1 flex-col">
        <WhiteboardView mode={mode} />
      </main>
    </div>
  );
}
