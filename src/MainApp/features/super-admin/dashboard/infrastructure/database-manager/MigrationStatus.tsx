"use client";

// =============================================================================
// SECTION: IMPORTS (Load React tools and migration icons)
// =============================================================================

import {
  useEffect,
  useRef,
  useState,
} from "react";
import {
  Check,
  LoaderCircle,
} from "lucide-react";
import type {
  MigrationProgress,
} from "./database-migration.actions";

// =============================================================================
// SECTION: TYPES (Describe the progress shown by the migration)
// =============================================================================

type Props = {
  progress: MigrationProgress | null;
  steps: MigrationProgress[];
  running: boolean;
};

// =============================================================================
// SECTION: MAIN COMPONENT (Show one migration step at a time)
// =============================================================================

/**
 * COMPONENT: SA-SUPER-ADMIN-MIGRATION-STATUS
 * Keep this label in sync with the component's purpose.
 */
export default function MigrationStatus({
  progress,
  steps,
  running,
}: Props) {
  // Keep the step currently shown on screen.
  const [visibleProgress, setVisibleProgress] =
    useState(progress);

  // Track whether the current step is entering or leaving.
  const [phase, setPhase] =
    useState<"idle" | "exit" | "enter">("idle");

  // Remember which step is currently on screen.
  const currentStep = useRef(0);

  // Remember how many progress updates have already been read.
  const processedSteps = useRef(0);

  // Hold new steps until the current step has finished its animation.
  const stepQueue = useRef<MigrationProgress[]>([]);

  // Prevent two step changes from running at the same time.
  const transitioning = useRef(false);

  // Keep the timers so they can be cleared when the page closes.
  const transitionTimer =
    useRef<ReturnType<typeof setTimeout> | null>(null);
  const settleTimer =
    useRef<ReturnType<typeof setTimeout> | null>(null);

  // Read new progress updates and move through the step queue.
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
      // Show the first step without an exit animation.
      if (currentStep.current === 0) {
        currentStep.current = nextStep.step;
        setVisibleProgress(nextStep);
        return;
      }

      // Update the current step when more details arrive for it.
      if (nextStep.step === currentStep.current) {
        setVisibleProgress(nextStep);
        return;
      }

      const last =
        stepQueue.current[stepQueue.current.length - 1];

      // Replace the last queued update when it is for the same step.
      if (last?.step === nextStep.step) {
        stepQueue.current[stepQueue.current.length - 1] =
          nextStep;
      } else {
        stepQueue.current.push(nextStep);
      }
    });

    // Keep the visible or queued step in sync with the latest record count.
    if (progress) {
      // Update the step already shown on screen.
      if (progress.step === currentStep.current) {
        setVisibleProgress(progress);
      } else {
        const last =
          stepQueue.current[stepQueue.current.length - 1];

        // Replace the queued step when it matches this update.
        if (last?.step === progress.step) {
          stepQueue.current[stepQueue.current.length - 1] =
            progress;
        }
      }
    }

    // Animate each queued step in order.
    const advanceQueue = () => {
      // Wait until the current animation ends before starting another.
      if (
        transitioning.current ||
        stepQueue.current.length === 0
      ) {
        return;
      }

      transitioning.current = true;
      setPhase("exit");

      transitionTimer.current = setTimeout(() => {
        const nextStep = stepQueue.current.shift();

        // Show the next step after the current one leaves.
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

  // Clear both timers when this component is removed.
  useEffect(() => () => {
    if (transitionTimer.current) {
      clearTimeout(transitionTimer.current);
    }

    if (settleTimer.current) {
      clearTimeout(settleTimer.current);
    }
  }, []);

  // Hide the status panel when there is no progress to show.
  if (!visibleProgress && !running) return null;

  const step = visibleProgress;

  // Keep the spinner active while work or a step transition is in progress.
  const isActive =
    running ||
    transitioning.current ||
    stepQueue.current.length > 0;

  return (
    <section
      className="
        migration-status-shell mb-4 h-[112px]
        overflow-hidden rounded-xl border
        border-color_3 bg-color_2/60 px-3 py-3 sm:px-4
      "
      aria-live="polite"
      aria-atomic="true"
    >
      <div className="flex h-full min-h-0 items-center gap-3">
        <div
          className="
            flex h-9 w-9 shrink-0 items-center
            justify-center rounded-full bg-blue-500/10
            text-blue-600 dark:text-blue-400
          "
        >
          {isActive ? (
            <LoaderCircle
              size={18}
              className="
                animate-spin motion-reduce:animate-none
              "
            />
          ) : (
            <Check size={18} />
          )}
        </div>

        <div
          key={step?.step ?? "waiting"}
          className={
            "min-w-0 flex-1 migration-status-step " +
            "migration-status-step--" + phase
          }
        >
          <p
            className="
              text-[10px] font-semibold uppercase
              tracking-wide text-color_5
            "
          >
            {step ? "Step " + step.step + " of 5" : "Migration"}
          </p>

          <p className="mt-1 truncate text-sm font-semibold text-color_4">
            {step?.title ?? "Preparing migration…"}
          </p>

          {/* Show extra detail when this step has one. */}
          {(step?.detail ||
            (step?.collection &&
              typeof step.current !== "number")) && (
            <p className="mt-1 truncate text-[11px] text-color_5">
              {step.detail ?? step.collection}
            </p>
          )}

          {/* Show the record count when both values are available. */}
          {typeof step?.current === "number" &&
            typeof step.total === "number" && (
              <p
                className="
                  mt-1 text-[11px] font-medium
                  tabular-nums text-color_5
                "
              >
                {step.current.toLocaleString()} /{" "}
                {step.total.toLocaleString()}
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
