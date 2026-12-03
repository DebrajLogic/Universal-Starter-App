"use client";

// ============================================================================
// SA-WB-FOLDER-NODE
// Owns the folder look and type-specific additions; the base supplies shared behaviour.
// ============================================================================
import type { NodeProps } from "@xyflow/react";
import { Folder } from "lucide-react";
import type { WhiteboardNodeAppearance } from "../../base/node-appearance";
import { WhiteboardBaseNode } from "../../base/WhiteboardBaseNode";
import { useContext } from "react";
import type { WhiteboardNodeData } from "../../../node.types";
import { WhiteboardNodeActionsContext } from "../../node-context";

const FOLDER_APPEARANCE: WhiteboardNodeAppearance = {
  icon: Folder,
  tone: "border-sky-200 bg-sky-900/95",
  layout: "folder",
};

// SA-WB-NEXTJS-FOLDER-TONES — gives common project folders their own clear color.
const FOLDER_TONES: Record<string, string> = {
  app: "border-blue-200/90 bg-blue-500/30 text-blue-50",
  pages: "border-blue-200/90 bg-blue-500/30 text-blue-50",
  public: "border-cyan-200/90 bg-cyan-500/30 text-cyan-50",
  src: "border-indigo-200/90 bg-indigo-500/30 text-indigo-50",
  components: "border-violet-200/90 bg-violet-500/30 text-violet-50",
  views: "border-sky-200/90 bg-sky-500/30 text-sky-50",
  features: "border-purple-200/90 bg-purple-500/30 text-purple-50",
  shared: "border-emerald-200/90 bg-emerald-500/30 text-emerald-50",
  ui: "border-teal-200/90 bg-teal-500/30 text-teal-50",
  hooks: "border-orange-200/90 bg-orange-500/30 text-orange-50",
  services: "border-amber-200/90 bg-amber-500/30 text-amber-50",
  api: "border-rose-200/90 bg-rose-500/30 text-rose-50",
  lib: "border-slate-200/90 bg-slate-500/30 text-slate-50",
  utils: "border-slate-200/90 bg-slate-500/30 text-slate-50",
  types: "border-yellow-200/90 bg-yellow-500/30 text-yellow-50",
  styles: "border-pink-200/90 bg-pink-500/30 text-pink-50",
  assets: "border-cyan-200/90 bg-cyan-500/30 text-cyan-50",
  config: "border-stone-200/90 bg-stone-500/30 text-stone-50",
  engines: "border-indigo-200/90 bg-indigo-500/30 text-indigo-50",
  tests: "border-lime-200/90 bg-lime-500/30 text-lime-50",
  test: "border-lime-200/90 bg-lime-500/30 text-lime-50",
  node_modules: "border-stone-200/90 bg-stone-500/30 text-stone-50",
  ".next": "border-slate-200/90 bg-slate-500/30 text-slate-50",
  constants: "border-yellow-200/90 bg-yellow-500/30 text-yellow-50",
  context: "border-teal-200/90 bg-teal-500/30 text-teal-50",
  providers: "border-teal-200/90 bg-teal-500/30 text-teal-50",
  validators: "border-orange-200/90 bg-orange-500/30 text-orange-50",
  migrations: "border-amber-200/90 bg-amber-500/30 text-amber-50",
  __tests__: "border-lime-200/90 bg-lime-500/30 text-lime-50",
  data: "border-amber-200/90 bg-amber-500/30 text-amber-50",
  actions: "border-orange-200/90 bg-orange-500/30 text-orange-50",
  layouts: "border-violet-200/90 bg-violet-500/30 text-violet-50",
  schemas: "border-yellow-200/90 bg-yellow-500/30 text-yellow-50",
  middleware: "border-rose-200/90 bg-rose-500/30 text-rose-50",
};

function getFolderTone(data: WhiteboardNodeData): string {
  if (data.folderTone && FOLDER_TONES[data.folderTone]) return FOLDER_TONES[data.folderTone];
  const folderName = data.title.trim().replace(/\\/+$/, "").split("/").pop()?.toLowerCase() ?? "";
  return FOLDER_TONES[folderName] ?? "border-slate-300/80 bg-slate-700/90 text-slate-50";
}

export function FolderNode(props: NodeProps) {
  const actions = useContext(WhiteboardNodeActionsContext);
  const nodeData = props.data as WhiteboardNodeData;
  const appearance = actions?.mode === "nextjs"
    ? { ...FOLDER_APPEARANCE, tone: getFolderTone(nodeData) }
    : { ...FOLDER_APPEARANCE, layout: "card" as const };

  return <WhiteboardBaseNode {...props} componentKind="folder" appearance={appearance} />;
}
