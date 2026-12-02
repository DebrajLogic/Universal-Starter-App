"use client";

// =============================================================================
// CODEMIRROR BLOCK MANAGER (Give every code block its own reliable editor)
// =============================================================================
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { RefObject } from "react";
import { createPortal } from "react-dom";
import CodeMirror from "@uiw/react-codemirror";
import { indentUnit } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import { useCodeLanguageSupport } from "../../../shared/hooks/useCodeLanguageSupport";

const CODE_EDITOR_EXTENSIONS = [
  EditorState.tabSize.of(2),
  indentUnit.of("  "),
];

const CODE_EDITOR_BASIC_SETUP = {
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
};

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
  readOnly?: boolean;
};

type MountedCodeMirrorProps = {
  block: MountedCodeBlock;
  onCodeChange: () => void;
  readOnly: boolean;
};

// Edit the hidden source node so Markdown saving never reads CodeMirror's UI.
const MountedCodeMirror = memo(function MountedCodeMirror({
  block,
  onCodeChange,
  readOnly,
}: MountedCodeMirrorProps) {
  const languageExtensions = useCodeLanguageSupport(block.language);
  const extensions = useMemo(
    () => [...languageExtensions, ...CODE_EDITOR_EXTENSIONS],
    [languageExtensions],
  );

  const handleChange = useCallback(
    (nextValue: string) => {
      if (block.source.textContent === nextValue) return;

      block.source.textContent = nextValue;
      onCodeChange();
    },
    [block.source, onCodeChange],
  );

  return (
    <CodeMirror
      value={block.value}
      onChange={readOnly ? undefined : handleChange}
      extensions={extensions}
      readOnly={readOnly}
      editable={!readOnly}
      indentWithTab
      theme="dark"
      height="auto"
      minHeight="96px"
      maxHeight="480px"
      width="100%"
      className="index-code-mirror"
      basicSetup={CODE_EDITOR_BASIC_SETUP}
      onCreateEditor={(view) => {
        const pre = block.mount.closest("pre");

        if (pre?.dataset.codeAutofocus === "true") {
          delete pre.dataset.codeAutofocus;
          view.focus();
        }
      }}
    />
  );
});

// Watch inserted, removed, edited, and relabeled code blocks without
// rebuilding the surrounding rich-text page.
export function CodeMirrorCodeBlockManager({
  editorRef,
  onCodeChange,
  readOnly = false,
}: CodeMirrorCodeBlockManagerProps) {
  const [blocks, setBlocks] = useState<MountedCodeBlock[]>([]);
  const onCodeChangeRef = useRef(onCodeChange);

  useEffect(() => {
    onCodeChangeRef.current = onCodeChange;
  }, [onCodeChange]);

  const notifyCodeChange = useCallback(() => {
    onCodeChangeRef.current();
  }, []);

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
        const previousByMount = new Map<HTMLDivElement, MountedCodeBlock>();
        current.forEach((block) => {
          previousByMount.set(block.mount, block);
        });

        const stableBlocks = nextBlocks.map((next) => {
          const previous = previousByMount.get(next.mount);
          if (
            previous &&
            previous.id === next.id &&
            previous.source === next.source &&
            previous.language === next.language &&
            previous.value === next.value
          ) return previous;

          return next;
        });

        const isUnchanged =
          current.length === stableBlocks.length &&
          current.every((block, index) => block === stableBlocks[index]);

        return isUnchanged ? current : stableBlocks;
      });
    }

    // Ignore CodeMirror's own DOM repaint; only source, language, and block
    // changes need to refresh the mounted editor list.
    const observer = new MutationObserver((records) => {
      const hasRelevantChange = records.some((record) => {
        if (record.type === "attributes") return true;

        const target = record.target;
        const element = target instanceof Element
          ? target
          : target.parentElement;

        return !element?.closest(".cm-editor");
      });

      if (hasRelevantChange) refreshMountedBlocks();
    });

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
            onCodeChange={notifyCodeChange}
            readOnly={readOnly}
          />,
          block.mount,
          block.id,
        ),
      )}
    </>
  );
}
