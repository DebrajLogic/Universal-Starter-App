"use client";

// ============================================================================
// MIGRATION STATUS
// Purpose: Shows one live migration step in a fixed-height space.
// ============================================================================

import { useEffect, useRef, useState } from "react";
import { Check, LoaderCircle } from "lucide-react";
import type { MigrationProgress } from "../actions/database-migration.actions";

type Props = {
  progress: MigrationProgress | null;
  steps: MigrationProgress[];
  running: boolean;
};

// ============================================================================
// 1. CURRENT STEP DISPLAY
// ============================================================================

export default function MigrationStatus({
  progress,
  steps,
  running,
}: Props) {
  const [visibleProgress, setVisibleProgress] = useState(progress);
  const [phase, setPhase] = useState<"idle" | "exit" | "enter">("idle");
  const currentStep = useRef(0);
  const processedSteps = useRef(0);
  const stepQueue = useRef<MigrationProgress[]>([]);
  const transitioning = useRef(false);
  const transitionTimer = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Reset the queue when a new migration starts.
    if (!progress && steps.length === 0) {
      processedSteps.current = 0;
      currentStep.current = 0;
      stepQueue.current = [];
      transitioning.current = false;
      setVisibleProgress(null);
      setPhase("idle");
      return;
    }

    // Queue each new step, even when the server sends them together.
    const newSteps = steps.slice(processedSteps.current);
    processedSteps.current = steps.length;

    newSteps.forEach((nextStep) => {
      if (currentStep.current === 0) {
        currentStep.current = nextStep.step;
        setVisibleProgress(nextStep);
        return;
      }

      if (nextStep.step === currentStep.current) {
        setVisibleProgress(nextStep);
        return;
      }

      const last = stepQueue.current[stepQueue.current.length - 1];

      if (last?.step === nextStep.step) {
        stepQueue.current[stepQueue.current.length - 1] = nextStep;
      } else {
        stepQueue.current.push(nextStep);
      }
    });

    // Keep the visible or queued step in sync with the latest record count.
    if (progress) {
      if (progress.step === currentStep.current) {
        setVisibleProgress(progress);
      } else {
        const last = stepQueue.current[stepQueue.current.length - 1];

        if (last?.step === progress.step) {
          stepQueue.current[stepQueue.current.length - 1] = progress;
        }
      }
    }

    // Animate each queued step in order.
    const advanceQueue = () => {
      if (transitioning.current || stepQueue.current.length === 0) {
        return;
      }

      transitioning.current = true;
      setPhase("exit");

      transitionTimer.current = setTimeout(() => {
        const nextStep = stepQueue.current.shift();

        if (nextStep) {
          currentStep.current = nextStep.step;
          setVisibleProgress(nextStep);
          setPhase("enter");
        }

        settleTimer.current = setTimeout(() => {
          setPhase("idle");
          transitioning.current = false;
          advanceQueue();
        }, 380);
      }, 190);
    };

    advanceQueue();
  }, [progress, steps]);

  useEffect(() => () => {
    if (transitionTimer.current) clearTimeout(transitionTimer.current);
    if (settleTimer.current) clearTimeout(settleTimer.current);
  }, []);

  if (!visibleProgress && !running) return null;

  const step = visibleProgress;
  const isActive = running ||
    transitioning.current ||
    stepQueue.current.length > 0;

  return (
    <section
      className={
        "migration-status-shell mb-4 h-[112px] overflow-hidden " +
        "rounded-xl border border-color_3 bg-color_2/60 px-3 py-3 sm:px-4"
      }
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flex h-full min-h-0 items-center gap-3">
        <div
          className={
            "flex h-9 w-9 shrink-0 items-center justify-center " +
            "rounded-full bg-blue-500/10 text-blue-600 dark:text-blue-400"
          }
        >
          {isActive
            ? <LoaderCircle
                size={18}
                className="animate-spin motion-reduce:animate-none"
              />
            : <Check size={18}/>} 
        </div>

        <div
          key={step?.step ?? "waiting"}
          className={
            "min-w-0 flex-1 migration-status-step " +
            "migration-status-step--" + phase
          }
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-color_5">
            {step ? "Step " + step.step + " of 5" : "Migration"}
          </p>
          <p className="mt-1 truncate text-sm font-semibold text-color_4">
            {step?.title ?? "Preparing migration…"}
          </p>
          {(step?.detail ||
            (step?.collection && typeof step.current !== "number")) && (
            <p className="mt-1 truncate text-[11px] text-color_5">
              {step.detail ?? step.collection}
            </p>
          )}
          {typeof step?.current === "number" &&
            typeof step.total === "number" && (
              <p
                className={
                  "mt-1 text-[11px] font-medium tabular-nums text-color_5"
                }
              >
                {step.current.toLocaleString()} / {step.total.toLocaleString()}
                {step.collection ? " · " + step.collection : ""}
              </p>
            )}
        </div>
      </div>

      <style jsx>{`
        .migration-status-step {
          transform-origin: center bottom;
          backface-visibility: hidden;
        }
        .migration-status-step--exit {
          animation: migration-step-exit 190ms ease-in both;
        }
        .migration-status-step--enter {
          animation: migration-step-enter 380ms
            cubic-bezier(.2,.8,.2,1) both;
        }
        @keyframes migration-step-exit {
          to {
            opacity: 0;
            transform: translateY(-18px)
              rotateX(-24deg) scale(.88);
          }
        }
        @keyframes migration-step-enter {
          from {
            opacity: 0;
            transform: translateY(18px)
              rotateX(20deg) scale(.9);
          }
          to {
            opacity: 1;
            transform: translateY(0) rotateX(0) scale(1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .migration-status-step--exit,
          .migration-status-step--enter {
            animation: none;
          }
        }
      `}</style>
    </section>
  );
}
