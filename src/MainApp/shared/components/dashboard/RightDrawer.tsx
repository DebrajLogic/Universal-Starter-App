// ============================================================================
// RIGHT DRAWER
// Supporting content can sit beside the page or float over it when overlay mode
// is enabled. Overlay mode never takes width away from the main viewport.
// ============================================================================
import type { ReactNode } from "react";

export type RightDrawerProps = {
  children: ReactNode;
  overlay?: boolean;
  onClose?: () => void;
};

export function RightDrawer({ children, overlay = false, onClose }: RightDrawerProps) {
  if (overlay) {
    return (
      <>
        <button
          type="button"
          aria-label="Close mini-app command panel"
          tabIndex={-1}
          onClick={onClose}
          className="absolute inset-0 z-30 hidden bg-black/10 backdrop-blur-[1px] xl:block"
        />
        <aside
          data-component-id="SA-RIGHT-DRAWER"
          className="absolute inset-y-0 right-0 z-40 hidden w-[min(34vw,420px)] min-w-[340px] overflow-y-auto border-l border-color_3 bg-color_2/95 p-0 shadow-2xl backdrop-blur-xl xl:block"
        >
          {children}
        </aside>
      </>
    );
  }

  return (
    <aside
      data-component-id="SA-RIGHT-DRAWER"
      className="hidden w-[min(34vw,420px)] min-w-[360px] shrink-0 overflow-y-auto border-l border-color_3 bg-color_2/50 p-0 xl:block"
    >
      {children}
    </aside>
  );
}
