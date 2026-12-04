"use client";

import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { STRING_LABELS, type TuningName } from "../guitar.types";

type GuitarFretboardProps = {
  tuning: TuningName;
  vibrating: number[];
  onPluck: (stringIndex: number, fret: number) => void;
};

// SA-GS-GUITAR-FRETBOARD — Let players pick one fret or sweep across strings to strum.
export function GuitarFretboard({
  tuning,
  vibrating,
  onPluck,
}: GuitarFretboardProps) {
  const isStrummingRef = useRef(false);

  useEffect(() => {
    const stopStrum = () => {
      isStrummingRef.current = false;
    };

    window.addEventListener("pointerup", stopStrum);
    window.addEventListener("pointercancel", stopStrum);

    return () => {
      window.removeEventListener("pointerup", stopStrum);
      window.removeEventListener("pointercancel", stopStrum);
    };
  }, []);

  return (
    <div
      data-component-id="SA-GS-GUITAR-FRETBOARD"
      data-inspector-name="Six-string fretboard with pointer strumming"
      onPointerDown={() => {
        isStrummingRef.current = true;
      }}
      onPointerCancel={() => {
        isStrummingRef.current = false;
      }}
      className="overflow-x-auto rounded-2xl border border-zinc-800 bg-gradient-to-b from-amber-950/40 via-zinc-900 to-zinc-950 p-4 shadow-2xl"
    >
      <div className="min-w-[780px] space-y-3">
        {[5, 4, 3, 2, 1, 0].map((stringIndex) => {
          const thickness = 1 + (5 - stringIndex) * 0.55;
          const vibrationKey = vibrating[stringIndex];

          return (
            <div key={stringIndex} className="relative flex items-center">
              <span className="w-10 font-mono text-xs font-bold text-zinc-400">
                {STRING_LABELS[tuning][stringIndex]}
              </span>

              <div className="relative grid flex-1 grid-cols-[repeat(13,minmax(0,1fr))] border-l-4 border-zinc-300">
                <svg
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
                >
                  <motion.line
                    key={vibrationKey}
                    x1="0"
                    y1="50%"
                    x2="100%"
                    y2="50%"
                    stroke={stringIndex < 3 ? "#d4a373" : "#e4e4e7"}
                    strokeWidth={thickness}
                    initial={false}
                    animate={{
                      x:
                        vibrationKey > 0
                          ? [0, -2.5, 2.5, -1.5, 1.5, 0]
                          : 0,
                    }}
                    transition={{
                      duration: 0.24,
                      ease: "easeOut",
                    }}
                  />
                </svg>

                {Array.from({ length: 13 }, (_, fret) => (
                  <button
                    key={fret}
                    type="button"
                    aria-label={\`Play \${STRING_LABELS[tuning][stringIndex]} at fret \${fret}\`}
                    onPointerDown={() => onPluck(stringIndex, fret)}
                    onPointerEnter={() => {
                      if (isStrummingRef.current) {
                        onPluck(stringIndex, fret);
                      }
                    }}
                    onClick={(event) => {
                      if (event.detail === 0) {
                        onPluck(stringIndex, fret);
                      }
                    }}
                    className="group relative flex h-9 items-center justify-center border-r border-zinc-700/80 transition hover:bg-white/5 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
                  >
                    {stringIndex === 2 && [3, 5, 7, 9].includes(fret) && (
                      <span className="h-2 w-2 rounded-full bg-zinc-600/50" />
                    )}
                    {fret === 12 &&
                      (stringIndex === 1 || stringIndex === 3) && (
                        <span className="h-2 w-2 rounded-full bg-zinc-600/50" />
                      )}
                    <span className="z-10 rounded bg-zinc-900/90 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100">
                      {fret}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
