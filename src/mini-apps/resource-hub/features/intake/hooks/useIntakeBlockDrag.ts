// SA-GATHER-INTAKE-BLOCK-DRAG-ENGINE
// Read Tiptap's own block IDs and handle dragging without watching or rewriting editor DOM.
import { useCallback, type RefObject } from "react";
import type { JSONContent } from "@tiptap/core";
import { createIntakeSelectionBlock, makeDraggedIntakeBlock } from "../intake-document.engine";

export function useIntakeBlockDrag(documentRef: RefObject<JSONContent>) {
  return useCallback((event: DragEvent) => {
    const target = event.target instanceof HTMLElement
      ? event.target.closest<HTMLElement>("[data-gather-block-id]")
      : null;
    const id = target?.dataset.gatherBlockId;
    if (!id || !event.dataTransfer) return;

    const selected = window.getSelection()?.toString().trim() ?? "";
    const blockText = target.innerText.trim();
    const block = selected && selected !== blockText
      ? createIntakeSelectionBlock(selected)
      : makeDraggedIntakeBlock(documentRef.current, id);
    if (!block) return;

    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData("application/x-gather-block", JSON.stringify(block));
    event.dataTransfer.setData("text/plain", block.content);
  }, [documentRef]);
}
