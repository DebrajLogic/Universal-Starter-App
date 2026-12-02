"use client";

// =============================================================================
// RESOURCE EDITOR VIEW (Place the editor feature on the admin page)
// =============================================================================
import {
  ResourceEditor,
  type ResourceEditorProps,
} from "../../../../features/content-editor/components/ResourceEditor";

export function ResourceEditorView(props: ResourceEditorProps) {
  return (
    <div
      data-inspector-name="INDEX-ADMIN-RESOURCE-EDITOR-VIEW"
      data-component="ResourceEditorView"
    >
      <ResourceEditor {...props} />
    </div>
  );
}
