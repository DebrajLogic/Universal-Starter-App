"use client";

// SA-MAINAPP-ERROR-BOUNDARY
// Catch a widget crash locally so the rest of the mini-app keeps working.

import { Component, type ErrorInfo, type ReactNode } from "react";

type ErrorBoundaryProps = {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, info: ErrorInfo) => void;
  resetKey?: string | number;
};

type ErrorBoundaryState = {
  error: Error | null;
};

export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[MainApp] Isolated component failed:", error, info);
    this.props.onError?.(error, info);
  }

  override componentDidUpdate(previousProps: ErrorBoundaryProps) {
    if (
      previousProps.resetKey !== this.props.resetKey &&
      this.state.error
    ) {
      this.setState({ error: null });
    }
  }

  private reset = () => {
    this.setState({ error: null });
  };

  override render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <section
            data-component-id="SA-MAINAPP-ERROR-BOUNDARY-FALLBACK"
            role="alert"
            className="rounded-xl border border-color_3 bg-color_2 p-4 text-sm text-color_4"
          >
            <p className="font-semibold">This part needs a restart.</p>
            <p className="mt-1 text-color_5">
              The rest of the app is still running.
            </p>
            <button
              type="button"
              onClick={this.reset}
              className="mt-3 rounded-lg border border-color_3 px-3 py-2 font-medium"
            >
              Try again
            </button>
          </section>
        )
      );
    }

    return this.props.children;
  }
}
