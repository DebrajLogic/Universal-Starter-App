"use client";

// =============================================================================
// RESOURCE CONTENT SURFACE (Show one resource in reading or editing mode)
// =============================================================================
import { ResourceMarkdown } from "../../../shared/components/ResourceMarkdown";
import { ResourceBodyEditor } from "./ResourceBodyEditor";

type ReadOnlyContentProps = {
  body: string;
  editable?: false;
  onChange?: never;
};

type EditableContentProps = {
  body: string;
  editable: true;
  onChange: (body: string) => void;
};

export type ResourceContentSurfaceProps =
  | ReadOnlyContentProps
  | EditableContentProps;

// Keep one entry point so every screen displays the same resource content.
export function ResourceContentSurface(
  props: ResourceContentSurfaceProps,
) {
  return (
    <div
      data-inspector-name="INDEX-FEATURE-RESOURCE-CONTENT-SURFACE"
      data-component="ResourceContentSurface"
      className="min-w-0"
    >
      {props.editable ? (
        <ResourceBodyEditor
          value={props.body}
          onChange={props.onChange}
        />
      ) : (
        <ResourceMarkdown body={props.body} />
      )}
    </div>
  );
}
