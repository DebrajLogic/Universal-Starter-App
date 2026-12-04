// SA-GATHER-INTAKE-BLOCK-DRAG-ENGINE
// Turn editor blocks into safe, reusable drag payloads without crowding the writing screen.
import { useEffect, type RefObject } from "react";
import type { JSONContent } from "@tiptap/core";
import { createIntakeSelectionBlock, makeDraggedIntakeBlock } from "../intake-document.engine";

export function useIntakeBlockDrag(
  editorShellRef: RefObject<HTMLDivElement | null>,
  documentRef: RefObject<JSONContent>,
  sessionId?: string,
) {
  useEffect(() => {
    const shell = editorShellRef.current;
    if (!shell) return;

    let root: HTMLElement | null = null;
    let blockObserver: MutationObserver | null = null;
    const blockSelector = [
      ":scope > p", ":scope > h1", ":scope > h2", ":scope > h3",
      ":scope > blockquote", ":scope > .gather-code-block",
      ":scope > ul > li", ":scope > ol > li", ":scope > table",
      ":scope > .gather-image-node-view",
    ].join(", ");

    function markBlocks() {
      if (!root) return;
      root.querySelectorAll<HTMLElement>(blockSelector).forEach((element) => {
        if (!element.dataset.gatherBlockId) element.dataset.gatherBlockId = crypto.randomUUID();
        element.draggable = true;
        element.classList.add("gather-draggable-block");
      });
    }

    function handleDragStart(event: Event) {
      const dragEvent = event as DragEvent;
      const target = dragEvent.target instanceof HTMLElement
        ? dragEvent.target.closest<HTMLElement>("[data-gather-block-id]")
        : null;
      const id = target?.dataset.gatherBlockId;
      if (!id || !dragEvent.dataTransfer) return;

      const selected = window.getSelection()?.toString().trim() ?? "";
      const blockText = target.innerText.trim();
      const block = selected && selected !== blockText
        ? createIntakeSelectionBlock(selected)
        : makeDraggedIntakeBlock(documentRef.current, id);
      if (!block) return;
      dragEvent.dataTransfer.effectAllowed = "copy";
      dragEvent.dataTransfer.setData("application/x-gather-block", JSON.stringify(block));
      dragEvent.dataTransfer.setData("text/plain", block.content);
    }

    function attachEditor() {
      const nextRoot = shell.querySelector<HTMLElement>(".gather-editor-content");
      if (!nextRoot || nextRoot === root) return;
      root?.removeEventListener("dragstart", handleDragStart);
      blockObserver?.disconnect();
      root = nextRoot;
      markBlocks();
      blockObserver = new MutationObserver(markBlocks);
      blockObserver.observe(root, { childList: true, subtree: true });
      root.addEventListener("dragstart", handleDragStart);
    }

    const shellObserver = new MutationObserver(attachEditor);
    shellObserver.observe(shell, { childList: true, subtree: true });
    attachEditor();

    return () => {
      shellObserver.disconnect();
      blockObserver?.disconnect();
      root?.removeEventListener("dragstart", handleDragStart);
    };
  }, [editorShellRef, documentRef, sessionId]);
}
