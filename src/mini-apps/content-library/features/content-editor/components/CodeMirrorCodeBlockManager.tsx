"use client";

// =============================================================================
// CODEMIRROR BLOCK MANAGER (Give every code block its own reliable editor)
// =============================================================================
import { useEffect, useState } from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import CodeMirror from "@uiw/react-codemirror";
import { indentWithTab } from "@codemirror/commands";
import { keymap } from "@codemirror/view";
import { useCodeLanguageSupport } from "../../../shared/hooks/useCodeLanguageSupport";

type MountedCodeBlock = {
  id: string;
  mount: HTMLDivElement;
  source: HTMLElement;
  language: string;
  value: string;
};

type CodeMirrorCodeBlockManagerProps = {
  editorRef: RefObject<HTMLDivElement | null>;
  onCodeChange: () => void;
};

type MountedCodeMirrorProps = {
  block: MountedCodeBlock;
  onCodeChange: () => void;
};

// Edit the hidden source node so Markdown saving never reads CodeMirror's UI.
function MountedCodeMirror({
  block,
  onCodeChange,
}: MountedCodeMirrorProps) {
  const languageExtensions = useCodeLanguageSupport(block.language);

  function handleChange(nextValue: string) {
    if (block.source.textContent === nextValue) return;

    block.source.textContent = nextValue;
    onCodeChange();
  }

  return (
    <CodeMirror
      value={block.value}
      onChange={handleChange}
      extensions={[
        ...languageExtensions,
        keymap.of([indentWithTab]),
      ]}
      theme="dark"
      height="auto"
      minHeight="96px"
      maxHeight="480px"
      width="100%"
      className="index-code-mirror"
      basicSetup={{
        lineNumbers: false,
        foldGutter: false,
        dropCursor: true,
        allowMultipleSelections: true,
        indentOnInput: true,
        bracketMatching: true,
        closeBrackets: true,
        autocompletion: true,
        highlightActiveLine: true,
        highlightActiveLineGutter: false,
        highlightSelectionMatches: true,
        tabSize: 2,
      }}
      onCreateEditor={(view) => {
        const pre = block.mount.closest("pre");

        if (pre?.dataset.codeAutofocus === "true") {
          delete pre.dataset.codeAutofocus;
          view.focus();
        }
      }}
    />
  );
}

// Watch inserted, removed, edited, and relabeled code blocks without
// rebuilding the surrounding rich-text page.
export function CodeMirrorCodeBlockManager({
  editorRef,
  onCodeChange,
}: CodeMirrorCodeBlockManagerProps) {
  const [blocks, setBlocks] = useState<MountedCodeBlock[]>([]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    function refreshMountedBlocks() {
      const nextBlocks = Array.from(
        editor.querySelectorAll<HTMLDivElement>(
          "[data-code-editor-mount]",
        ),
      ).flatMap((mount, index) => {
        const pre = mount.closest<HTMLPreElement>("pre");
        const source = pre?.querySelector<HTMLElement>(
          "code[data-code-source]",
        );

        if (!pre || !source) return [];

        return [{
          id: pre.dataset.codeBlockId || "code-block-" + index,
          mount,
          source,
          language: pre.dataset.language || "text",
          value: source.textContent || "",
        }];
      });

      setBlocks((current) => {
        const isUnchanged =
          current.length === nextBlocks.length &&
          current.every((block, index) => {
            const next = nextBlocks[index];

            return (
              block.id === next.id &&
              block.mount === next.mount &&
              block.source === next.source &&
              block.language === next.language &&
              block.value === next.value
            );
          });

        return isUnchanged ? current : nextBlocks;
      });
    }

    const observer = new MutationObserver(refreshMountedBlocks);

    observer.observe(editor, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-language"],
    });

    refreshMountedBlocks();

    return () => observer.disconnect();
  }, [editorRef]);

  return (
    <>
      {blocks.map((block) =>
        createPortal(
          <MountedCodeMirror
            block={block}
            onCodeChange={onCodeChange}
          />,
          block.mount,
          block.id,
        ),
      )}
    </>
  );
}
