"use client";

// SA-GATHER-EDITOR-RECOVERY-BOUNDARY
// Keep an editor crash inside its own writing area, not across the whole page.
import { Component, type ErrorInfo, type ReactNode } from "react";

type EditorErrorBoundaryProps = {
  children: ReactNode;
};

type EditorErrorBoundaryState = {
  hasError: boolean;
};

export class EditorErrorBoundary extends Component<
  EditorErrorBoundaryProps,
  EditorErrorBoundaryState
> {
  state: EditorErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): EditorErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // The fallback keeps the session visible while the editor recovers.
  }

  render() {
    if (this.state.hasError) {
      return (
        <section
          data-component-id="SA-GATHER-EDITOR-RECOVERY"
          className="rounded-xl border border-destructive/40 bg-card p-5"
          role="alert"
        >
          <h2 className="font-semibold">The editor needs a fresh start.</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Your saved session stays safe. Reload the writing area to continue.
          </p>
          <button
            type="button"
            className="mt-4 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
            onClick={() => this.setState({ hasError: false })}
          >
            Reload editor
          </button>
        </section>
      );
    }

    return this.props.children;
  }
}
