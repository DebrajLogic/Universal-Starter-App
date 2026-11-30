'use client';

import { useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react';
import { LoaderCircle } from 'lucide-react';

export type ActionButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'> & {
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void | Promise<unknown>;
  isLoading?: boolean;
  loadingText?: string;
  icon?: ReactNode;
};

/**
 * Shared button for actions that may take time.
 * Async click handlers get an automatic spinner and disabled state.
 * Use isLoading for form submissions and useTransition-driven actions.
 */
/**
 * COMPONENT INSPECTOR: Keep data-inspector-name descriptive and specific.
 * Do not rename this React function to change the Inspector label.
 */
export function ActionButton({
  children,
  onClick,
  isLoading = false,
  loadingText,
  icon,
  disabled = false,
  className = '',
  ...buttonProps
}: ActionButtonProps) {
  const [internalLoading, setInternalLoading] = useState(false);
  const loading = isLoading || internalLoading;

  async function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (!onClick || disabled || loading) return;

    const result = onClick(event);
    if (!result || typeof (result as PromiseLike<unknown>).then !== 'function') return;

    setInternalLoading(true);
    try {
      await result;
    } finally {
      setInternalLoading(false);
    }
  }

  return (
    <button
      data-inspector-name="Action Button"
      data-component="ActionButton"
      data-source="src/MainApp/ui/ActionButton.tsx"
      {...buttonProps}
      onClick={onClick ? handleClick : undefined}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 ${className}`}
    >
      {loading ? (
        <LoaderCircle size={15} className="shrink-0 animate-spin" aria-hidden="true" />
      ) : icon ? (
        <span className="shrink-0" aria-hidden="true">{icon}</span>
      ) : null}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
