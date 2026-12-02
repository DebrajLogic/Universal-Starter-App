// =============================================================================
// TOOLBAR ENGINE (Keep floating tools inside the visible screen area)
// =============================================================================
import type {
  ToolbarPosition,
} from "../../resource-body-editor.types";

export const TOOLBAR_IDLE_HIDE_DELAY_MS = 1000;

export type ToolbarMenuPosition = {
  left: number;
  top: number;
};

// Place the main toolbar above the cursor, or below it when space is tight.
export function calculateToolbarPosition(
  anchor: DOMRect,
  width: number,
  height: number,
  viewportWidth: number,
  viewportHeight: number,
): ToolbarPosition {
  const left = Math.max(
    8,
    Math.min(viewportWidth - width - 8, anchor.left - width / 2),
  );
  const top = anchor.top - height - 10 >= 8
    ? anchor.top - height - 10
    : Math.min(viewportHeight - height - 8, anchor.bottom + 10);

  return { top, left };
}

// Place the open menu below its button, or above it when the screen is short.
export function calculateToolbarMenuPosition(
  anchor: DOMRect,
  menuWidth: number,
  menuHeight: number,
  viewportWidth: number,
  viewportHeight: number,
): ToolbarMenuPosition {
  const left = Math.max(
    8,
    Math.min(
      viewportWidth - menuWidth - 8,
      anchor.left + anchor.width / 2 - menuWidth / 2,
    ),
  );
  const belowTop = anchor.bottom + 6;
  const top = belowTop + menuHeight <= viewportHeight - 8
    ? belowTop
    : Math.max(8, anchor.top - menuHeight - 6);

  return { left, top };
}
