// SA-GATHER-CODE-BLOCK-NODE-VIEW
// Keep code language selection, line numbers, and copy feedback in one focused component.
import { useEffect, useState } from "react";
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer } from "@tiptap/react";
import type { NodeViewProps } from "@tiptap/react";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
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
    <NodeViewWrapper
      className="gather-code-block my-4"
      data-gather-block-id={String(node.attrs.gatherBlockId ?? "")}
      draggable={true}
    >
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
      <div className="flex min-w-0 items-stretch">
        <div aria-hidden="true" className="select-none border-r border-white/10 px-3 py-4 text-right font-mono text-xs leading-[1.7] text-white/40">
          {node.textContent.split("\n").map((_, index) => <div key={index}>{index + 1}</div>)}
        </div>
        <pre className="!min-w-0 !flex-1 !p-4"><NodeViewContent as="code" /></pre>
      </div>
    </NodeViewWrapper>
  );
}

const HighlightedCodeBlock = CodeBlockLowlight.extend({
  addNodeView() {
    return ReactNodeViewRenderer(GatherCodeBlockNodeView);
  },
});
export { HighlightedCodeBlock };
