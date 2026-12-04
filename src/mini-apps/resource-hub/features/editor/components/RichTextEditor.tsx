"use client";

// SA-GATHER-RICH-TEXT-EDITOR
// Let people write clean notes and keep code blocks readable in one editor.
import { useEffect, useMemo, useState } from "react";
import {
  Bold, Code2, Heading1, Heading2, ImagePlus, Italic, Link2, List,
  ListOrdered, Minus, Quote, Redo2, Strikethrough, Underline as UnderlineIcon,
  Undo2,
} from "lucide-react";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, useEditor, EditorContent } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import type { JSONContent } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import { common, createLowlight } from "lowlight";
import { Button } from "../../../components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../../components/ui/select";

const lowlight = createLowlight(common);
const LANGUAGES = [
  ["plaintext", "Plain text"], ["javascript", "JavaScript"],
  ["typescript", "TypeScript"], ["jsx", "JSX"], ["tsx", "TSX"],
  ["python", "Python"], ["html", "HTML"], ["css", "CSS"],
  ["json", "JSON"], ["sql", "SQL"], ["bash", "Bash"],
  ["markdown", "Markdown"], ["yaml", "YAML"], ["java", "Java"],
  ["c", "C"], ["cpp", "C++"], ["go", "Go"], ["rust", "Rust"],
  ["php", "PHP"], ["ruby", "Ruby"], ["xml", "XML"],
] as const;

function GatherCodeBlockNodeView({ node, updateAttributes }: NodeViewProps) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timeout = window.setTimeout(() => setIsCopied(false), 1400);
    return () => window.clearTimeout(timeout);
  }, [isCopied]);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setIsCopied(true);
    } catch {
      setIsCopied(false);
    }
  }

  const language = typeof node.attrs.language === "string"
    ? node.attrs.language
    : "plaintext";

  return (
    <NodeViewWrapper className="gather-code-block my-4">
      <div className="flex items-center justify-between gap-2 border-b border-white/10 px-3 py-2">
        <Select value={language} onValueChange={(value) => updateAttributes({ language: value })}>
          <SelectTrigger aria-label="Code language" className="h-8 w-36 border-white/15 bg-white/5 text-xs text-white">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LANGUAGES.map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" size="sm" variant="ghost" onClick={copyCode} className="h-8 text-xs text-white hover:bg-white/10 hover:text-white">
          {isCopied ? "Copied" : "Copy code"}
        </Button>
      </div>
      <pre className="!p-4"><NodeViewContent as="code" /></pre>
    </NodeViewWrapper>
  );
}

const HighlightedCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(GatherCodeBlockNodeView);
  },
});

export type GatherEditorChange = {
  document: JSONContent;
  text: string;
};

type RichTextEditorProps = {
  value?: JSONContent | null;
  placeholder?: string;
  onChange: (value: GatherEditorChange) => void;
};

export function RichTextEditor({
  value,
  placeholder = "Start writing...",
  onChange,
}: RichTextEditorProps) {
  const extensions = useMemo(() => [
    StarterKit.configure({ codeBlock: false }),
    Underline,
    Link.configure({ openOnClick: false, autolink: true, linkOnPaste: true }),
    Image.configure({ inline: false, allowBase64: false }),
    Placeholder.configure({ placeholder }),
    HighlightedCodeBlock.configure({
      lowlight,
      defaultLanguage: "plaintext",
      enableTabIndentation: true,
      tabSize: 2,
    }),
  ], [placeholder]);

  const editor = useEditor({
    extensions,
    content: value ?? { type: "doc", content: [{ type: "paragraph" }] },
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "gather-editor-content min-h-[220px] px-4 py-4 focus:outline-none",
        "aria-label": "Document editor",
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      onChange({
        document: activeEditor.getJSON(),
        text: activeEditor.getText(),
      });
    },
  });

  useEffect(() => {
    if (!editor || !value) return;
    if (JSON.stringify(editor.getJSON()) !== JSON.stringify(value)) {
      editor.commands.setContent(value, { emitUpdate: false });
    }
  }, [editor, value]);

  if (!editor) {
    return <div className="min-h-[220px] animate-pulse rounded-xl bg-muted" />;
  }

  function addLink() {
    const href = window.prompt("Paste a web address");
    if (!href) return;
    try {
      const parsed = new URL(href);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
      editor.chain().focus().extendMarkRange("link").setLink({ href }).run();
    } catch {
      return;
    }
  }

  function addImage() {
    const src = window.prompt("Paste an image web address");
    if (!src) return;
    try {
      const parsed = new URL(src);
      if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return;
      editor.chain().focus().setImage({ src, alt: "Saved image" }).run();
    } catch {
      return;
    }
  }

  const tools = [
    { label: "Bold", icon: Bold, active: editor.isActive("bold"), run: () => editor.chain().focus().toggleBold().run() },
    { label: "Italic", icon: Italic, active: editor.isActive("italic"), run: () => editor.chain().focus().toggleItalic().run() },
    { label: "Underline", icon: UnderlineIcon, active: editor.isActive("underline"), run: () => editor.chain().focus().toggleUnderline().run() },
    { label: "Strike-through", icon: Strikethrough, active: editor.isActive("strike"), run: () => editor.chain().focus().toggleStrike().run() },
    { label: "Heading 1", icon: Heading1, active: editor.isActive("heading", { level: 1 }), run: () => editor.chain().focus().toggleHeading({ level: 1 }).run() },
    { label: "Heading 2", icon: Heading2, active: editor.isActive("heading", { level: 2 }), run: () => editor.chain().focus().toggleHeading({ level: 2 }).run() },
    { label: "Bulleted list", icon: List, active: editor.isActive("bulletList"), run: () => editor.chain().focus().toggleBulletList().run() },
    { label: "Numbered list", icon: ListOrdered, active: editor.isActive("orderedList"), run: () => editor.chain().focus().toggleOrderedList().run() },
    { label: "Quote", icon: Quote, active: editor.isActive("blockquote"), run: () => editor.chain().focus().toggleBlockquote().run() },
    { label: "Code block", icon: Code2, active: editor.isActive("codeBlock"), run: () => editor.chain().focus().toggleCodeBlock().run() },
    { label: "Divider", icon: Minus, active: false, run: () => editor.chain().focus().setHorizontalRule().run() },
  ];

  return (
    <div data-component-id="SA-GATHER-RICH-TEXT-EDITOR" className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-wrap items-center gap-1 border-b bg-muted/60 p-2">
        {tools.map(({ label, icon: Icon, active, run }) => (
          <Button
            key={label}
            type="button"
            size="icon"
            variant={active ? "secondary" : "ghost"}
            aria-label={label}
            aria-pressed={active}
            title={label}
            onMouseDown={(event) => event.preventDefault()}
            onClick={run}
            className="size-8"
          >
            <Icon className="size-4" />
          </Button>
        ))}
        <span className="mx-1 h-6 w-px bg-border" />
        <Button type="button" size="icon" variant="ghost" aria-label="Insert link" title="Insert link" onMouseDown={(event) => event.preventDefault()} onClick={addLink} className="size-8">
          <Link2 className="size-4" />
        </Button>
        <Button type="button" size="icon" variant="ghost" aria-label="Insert image" title="Insert image" onMouseDown={(event) => event.preventDefault()} onClick={addImage} className="size-8">
          <ImagePlus className="size-4" />
        </Button>
        <span className="ml-auto flex items-center gap-1">
          <Button type="button" size="icon" variant="ghost" aria-label="Undo" title="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()} className="size-8">
            <Undo2 className="size-4" />
          </Button>
          <Button type="button" size="icon" variant="ghost" aria-label="Redo" title="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()} className="size-8">
            <Redo2 className="size-4" />
          </Button>
        </span>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
