// =============================================================================
// RESOURCE BODY EDITOR TYPES (Name the writing tools and their small states)
// =============================================================================
export type ResourceBodyEditorProps = {
  value: string;
  onChange: (value: string) => void;
  editable?: boolean;
};

export type ToolbarMenu =
  | "heading"
  | "code"
  | "list"
  | "more"
  | "color"
  | "highlight"
  | null;

export type TextStyleProperty = "color" | "backgroundColor";

export type ToolbarPosition = {
  top: number;
  left: number;
};
