'use client';

import { useEffect, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info } from 'lucide-react';

export type FeedbackMessageType = 'success' | 'error' | 'warning' | 'info';

type FeedbackMessageProps = {
  type: FeedbackMessageType;
  message: string;
  prefix?: string;
  className?: string;
  onDismiss?: () => void;
};

const feedbackStyles = {
  success: {
    icon: CheckCircle2,
    label: 'Success',
    classes: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    role: 'status' as const,
  },
  error: {
    icon: AlertCircle,
    label: 'Error',
    classes: 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300',
    role: 'alert' as const,
  },
  warning: {
    icon: AlertTriangle,
    label: 'Warning',
    classes: 'border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300',
    role: 'alert' as const,
  },
  info: {
    icon: Info,
    label: 'Info',
    classes: 'border-color_3 bg-color_2 text-color_4',
    role: 'status' as const,
  },
};

function getVisibleDuration(message: string): number {
  const words = message.trim().split(/\s+/).filter(Boolean).length;
  const readingTime = words * 300 + message.length * 14;
  return Math.min(7000, Math.max(1800, 1400 + readingTime - 2000));
}

export function FeedbackMessage({
  type,
  message,
  prefix,
  className = '',
  onDismiss,
}: FeedbackMessageProps) {
  const [visible, setVisible] = useState(true);
  const onDismissRef = useRef(onDismiss);
  const style = feedbackStyles[type];
  const Icon = style.icon;

  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    if (!message) {
      setVisible(false);
      return;
    }

    setVisible(true);
    const timeout = window.setTimeout(() => {
      setVisible(false);
      onDismissRef.current?.();
    }, getVisibleDuration(message));

    return () => window.clearTimeout(timeout);
  }, [message, type]);

  if (!message || !visible) return null;

  return (
    <div
      role={style.role}
      className={`flex items-start gap-2 rounded-lg border px-3 py-2 leading-5 ${style.classes} ${className}`}
    >
      <Icon size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        <strong className="mr-1">{prefix || style.label}:</strong>
        {message}
      </p>
    </div>
  );
}
