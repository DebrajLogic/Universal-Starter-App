"use client";

// =============================================================================
// RESOURCE BODY EDITOR (Help writers shape clear, readable content)
// =============================================================================
import { useRef, useState } from "react";
import {
  Bold,
  Italic,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Eye,
  PencilLine,
} from "lucide-react";
import { ResourceMarkdown } from "../../../../shared/components/ResourceMarkdown";

type ResourceBodyEditorProps = {
  value: string;
  onChange: (value: string) => void;
};

export function ResourceBodyEditor({
  value,
  onChange,
}: ResourceBodyEditorProps) {
  // Keep the writing area ready when a writer uses the formatting toolbar.
  const editorRef = useRef<HTMLTextAreaElement>(null);

  // Let writers switch between raw writing and a clean reading preview.
  const [preview, setPreview] = useState(false);

  // Wrap selected words with simple Markdown formatting.
  function insertFormatting(before: string, after = "") {
    const editor = editorRef.current;

    if (!editor) return;

    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const selected = value.slice(start, end);
    const replacement = before + (selected || "text") + after;

    onChange(value.slice(0, start) + replacement + value.slice(end));

    // Put the cursor after the inserted format so writing can continue.
    window.requestAnimationFrame(() => {
      editor.focus();
      const cursor = start + replacement.length;
      editor.setSelectionRange(cursor, cursor);
    });
  }

  // Add a list marker to the current line without changing other content.
  function insertLinePrefix(prefix: string) {
    const editor = editorRef.current;

    if (!editor) return;

    const start = editor.selectionStart;
    const lineStart = value.lastIndexOf("\n", start - 1) + 1;

    onChange(value.slice(0, lineStart) + prefix + value.slice(lineStart));

    // Keep the cursor on the line after its new marker.
    window.requestAnimationFrame(() => {
      editor.focus();
      const cursor = start + prefix.length;
      editor.setSelectionRange(cursor, cursor);
    });
  }

  return (
    <section
      data-inspector-name="INDEX-RESOURCE-BODY-EDITOR"
      data-component="ResourceBodyEditor"
      className="overflow-hidden rounded-2xl border border-color_3 bg-color_1"
    >
      {/* ========================================================================= */}
      {/* EDITOR HEADER (Give writers familiar tools without clutter)               */}
      {/* ========================================================================= */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-color_3 px-4 py-3">
        <div>
          <h3 className="text-sm font-semibold">Main content</h3>
          <p className="mt-1 text-xs text-color_5">
            Use the toolbar to format headings, lists, and key points.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setPreview((current) => !current)}
          className="inline-flex items-center gap-2 rounded-full border border-color_3 px-3 py-2 text-xs font-semibold hover:bg-color_3"
        >
          {preview ? <PencilLine size={14} /> : <Eye size={14} />}
          {preview ? "Write" : "Preview"}
        </button>
      </div>

      {/* ========================================================================= */}
      {/* FORMATTING TOOLBAR (Make common writing styles one click away)             */}
      {/* ========================================================================= */}
      {!preview && (
        <div className="flex flex-wrap gap-1 border-b border-color_3 p-2">
          {[
            { label: "Bold", icon: Bold, action: () => insertFormatting("**", "**") },
            { label: "Italic", icon: Italic, action: () => insertFormatting("*", "*") },
            { label: "Heading 2", icon: Heading2, action: () => insertLinePrefix("## ") },
            { label: "Heading 3", icon: Heading3, action: () => insertLinePrefix("### ") },
            { label: "Bullet list", icon: List, action: () => insertLinePrefix("- ") },
            { label: "Numbered list", icon: ListOrdered, action: () => insertLinePrefix("1. ") },
            { label: "Quote", icon: Quote, action: () => insertLinePrefix("> ") },
          ].map((tool) => (
            <button
              key={tool.label}
              type="button"
              title={tool.label}
              aria-label={tool.label}
              onClick={tool.action}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-color_5 hover:bg-color_3 hover:text-color_4"
            >
              <tool.icon size={16} />
            </button>
          ))}
        </div>
      )}

      {/* ========================================================================= */}
      {/* WRITING OR PREVIEW (Keep the writing space clear on every screen)          */}
      {/* ========================================================================= */}
      {preview ? (
        <div className="min-h-72 px-5 py-4">
          {value.trim() ? (
            <ResourceMarkdown body={value} />
          ) : (
            <p className="text-sm text-color_5">
              Your content preview appears here as you write.
            </p>
          )}
        </div>
      ) : (
        <textarea
          ref={editorRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          rows={18}
          maxLength={20000}
          placeholder={"Start with a clear opening...\n\nUse headings to break up long sections."}
          className="min-h-72 w-full resize-y bg-transparent px-5 py-4 text-sm leading-7 text-color_4 outline-none placeholder:text-color_5"
        />
      )}

      <div className="border-t border-color_3 px-4 py-2 text-right text-xs text-color_5">
        {value.length.toLocaleString()} / 20,000 characters
      </div>
    </section>
  );
}
