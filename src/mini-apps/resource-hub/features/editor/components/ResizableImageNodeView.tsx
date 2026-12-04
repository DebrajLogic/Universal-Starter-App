// SA-GATHER-RESIZABLE-IMAGE-NODE-VIEW
// Keep image resizing isolated so its controls can be changed without touching the editor.
import { useRef, type PointerEvent as ReactPointerEvent } from "react";
import { NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import Image from "@tiptap/extension-image";
function GatherResizableImageNodeView({ node, updateAttributes }: NodeViewProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const width = typeof node.attrs.width === "number" ? node.attrs.width : null;

  function startResize(event: ReactPointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = width ?? imageRef.current?.getBoundingClientRect().width ?? 320;

    function handleMove(moveEvent: PointerEvent) {
      const nextWidth = Math.max(120, Math.min(1200, startWidth + moveEvent.clientX - startX));
      updateAttributes({ width: Math.round(nextWidth) });
    }
    function handleUp() {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    }
    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp, { once: true });
  }

  return (
    <NodeViewWrapper
      className="gather-image-node-view"
      data-gather-block-id={String(node.attrs.gatherBlockId ?? "")}
      data-resource-id={String(node.attrs.resourceId ?? "")}
      draggable={true}
    >
      <img
        ref={imageRef}
        src={String(node.attrs.src ?? "")}
        alt={String(node.attrs.alt ?? "")}
        title={String(node.attrs.title ?? "")}
        style={{ width: width ? `${width}px` : "auto" }}
        draggable={false}
      />
      <button
        type="button"
        className="gather-image-resize-handle"
        aria-label="Resize image"
        title="Drag to resize"
        onPointerDown={startResize}
      />
    </NodeViewWrapper>
  );
}

const ResizableImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) => {
          const value = element.getAttribute("width");
          return value ? Number(value) : null;
        },
        renderHTML: (attributes) => attributes.width
          ? { width: attributes.width }
          : {},
      },
      resourceId: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-resource-id"),
        renderHTML: (attributes) => attributes.resourceId
          ? { "data-resource-id": attributes.resourceId }
          : {},
      },
    };
  },
  addNodeView() {
    return ReactNodeViewRenderer(GatherResizableImageNodeView);
  },
});
export { ResizableImage };
