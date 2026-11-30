import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/helpers';

// =============================================================================
// CONFIGURABLE DEFAULT FOOTER (Uses color_1..8 tokens)
// =============================================================================
interface FooterProps {
  appName?: string;
  className?: string;
  children?: ReactNode;
  message?: ReactNode;
}

export function Footer({ appName = 'UniversalStarterApp', className, children, message }: FooterProps) {
  return (
    <footer
      data-mini-app-footer="true"
      className={cn(
        'w-full border-t border-color_3 bg-color_2 px-6 py-6 text-sm text-color_5',
        className
      )}
    >
      <div className={children
        ? "mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3"
        : "text-center"
      }>
        <p>
          {message ?? <>{appName} &copy; {new Date().getFullYear()} — Directed with ❤️, Built with AI on the Universal Modular Engine</>}
        </p>
        {children}
      </div>
    </footer>
  );
}
