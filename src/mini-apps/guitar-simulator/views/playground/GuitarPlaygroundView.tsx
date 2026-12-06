"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ErrorBoundary } from "@/MainApp";
import { motion } from "motion/react";
import {
  CircleStop,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from "lucide-react";
import { AmpControlsBar } from "../../features/guitar-synth/components/AmpControlsBar";
import { GuitarFretboard } from "../../features/guitar-synth/components/GuitarFretboard";
import { TuningHeadstockControl } from "../../features/guitar-synth/components/TuningHeadstockControl";
import { PowerChordSelector } from "../../features/guitar-synth/components/PowerChordSelector";
import { createSoldanoAmpBus, DEFAULT_SOLDANO_SETTINGS, SoldanoAmpHead } from "../../features/amp-rig";
import type { AmpSettings, SoldanoAmpBus } from "../../features/amp-rig";
import {
  getFretFrequency,
  playPluckedString,
} from "../../features/guitar-synth/karplus-strong.engine";
import {
  STRING_LABELS,
  TUNINGS,
  type PickupPosition,
  type TuningName,
} from "../../features/guitar-synth/guitar.types";
import { MidiPianoRoll } from "../../features/sequencer/components/MidiPianoRoll";
import type {
  MidiNote,
} from "../../features/sequencer/sequencer.types";
import {
  createStarterPattern,
  getNoteName,
} from "../../features/sequencer/sequencer.utils";

const DEFAULT_VIBRATION = [0, 0, 0, 0, 0, 0];
const MIDI_REFERENCE_FREQUENCY = 440;
const MIDI_REFERENCE_PITCH = 69;

// SA-GS-GUITAR-PLAYGROUND-VIEW — Bring the real-time fretboard and MIDI editor together without hiding either one.
export function GuitarPlaygroundView() {
  const audioContextRef = useRef<AudioContext | null>(null);
  const ampBusRef = useRef<SoldanoAmpBus | null>(null);
  const [tuning, setTuning] = useState<TuningName>("Drop C");
  const [pickup, setPickup] = useState<PickupPosition>("neck");
  const [palmMute, setPalmMute] = useState(false);
  const [amp, setAmp] = useState<AmpSettings>(DEFAULT_SOLDANO_SETTINGS);
  const [ampEnabled, setAmpEnabled] = useState(true);
  const [activeNote, setActiveNote] = useState(
    "Click or drag across strings",
  );
  const [vibrating, setVibrating] = useState<number[]>(DEFAULT_VIBRATION);
  const [notes, setNotes] = useState<MidiNote[]>(createStarterPattern);
  const [tempo, setTempo] = useState(96);
  const [volume, setVolume] = useState(78);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const playbackStepRef = useRef(0);
  const pendingTimersRef = useRef<Set<number>>(new Set());

  const notesRef = useRef(notes);
  const playbackSettingsRef = useRef({ pickup, palmMute, volume, amp, ampEnabled });

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  useEffect(() => {
    playbackSettingsRef.current = { pickup, palmMute, volume, amp, ampEnabled };
  }, [pickup, palmMute, volume, amp, ampEnabled]);

  useEffect(() => {
    ampBusRef.current?.updateSettings(amp);
  }, [amp]);

  useEffect(() => {
    ampBusRef.current?.setBypassed(!ampEnabled);
  }, [ampEnabled]);

  // Disconnect the shared graph when this workspace leaves the screen.
  useEffect(() => () => {
    ampBusRef.current?.dispose();
    ampBusRef.current = null;
    const context = audioContextRef.current;
    audioContextRef.current = null;
    if (context && context.state !== "closed") void context.close();
  }, []);

  function getAudioContext() {
    if (typeof window === "undefined") return null;

    if (!audioContextRef.current) {
      const AudioContextConstructor =
        window.AudioContext ??
        (window as typeof window & {
          webkitAudioContext?: typeof AudioContext;
        }).webkitAudioContext;

      if (!AudioContextConstructor) return null;
      audioContextRef.current = new AudioContextConstructor();
    }

    return audioContextRef.current;
  }

  function getAmpBus(context: AudioContext) {
    if (!ampBusRef.current) {
      const settings = playbackSettingsRef.current;
      ampBusRef.current = createSoldanoAmpBus(
        context,
        settings.amp,
        !settings.ampEnabled,
      );
    }
    return ampBusRef.current;
  }

  // Resume audio before starting a string so browsers never queue a silent pluck.
  const playFrequency = useCallback(
    async (freq: number, velocity = 1, durationSeconds?: number) => {
      const context = getAudioContext();
      if (!context) return;

      if (context.state !== "running") {
        await context.resume();
      }

      const settings = playbackSettingsRef.current;
      playPluckedString(context, {
        freq,
        pickup: settings.pickup,
        palmMute: settings.palmMute,
        volume: (settings.volume / 100) * velocity,
        pickStrength: velocity,
        durationSeconds,
      }, (ctx, inputNode) => {
        // Every note keeps its own envelope, then joins the same guitar/amp signal.
        inputNode.connect(getAmpBus(ctx).input);
      });
    },
    [],
  );

  function handlePluck(stringIndex: number, fret: number) {
    const openFrequency = TUNINGS[tuning][stringIndex];
    const frequency = getFretFrequency(openFrequency, fret);
    const stringLabel = STRING_LABELS[tuning][stringIndex];

    void playFrequency(frequency);
    setActiveNote(
      `${stringLabel} — Fret ${fret} (${frequency.toFixed(1)} Hz)`,
    );
    setVibrating((previous) =>
      previous.map((value, index) =>
        index === stringIndex ? Date.now() : value,
      ),
    );
  }

  function scheduleAudioTimeout(callback: () => void, delayMs: number) {
    const timer = window.setTimeout(() => {
      pendingTimersRef.current.delete(timer);
      callback();
    }, delayMs);
    pendingTimersRef.current.add(timer);
  }

  useEffect(() => () => {
    pendingTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    pendingTimersRef.current.clear();
  }, []);

  function strumChord(frets: number[]) {
    frets.forEach((fret, stringIndex) => {
      if (fret >= 0) {
        scheduleAudioTimeout(
          () => handlePluck(stringIndex, fret),
          stringIndex * 24,
        );
      }
    });
  }

  // Let each chord ring as two real string notes, with a short strum between them.
  function playPowerChord(
    rootName: string,
    rootFrequency: number,
    fifthFrequency: number,
  ) {
    void playFrequency(rootFrequency, 0.92);

    scheduleAudioTimeout(() => {
      void playFrequency(fifthFrequency, 0.82);
    }, 24);

    setActiveNote(`${rootName}5 Power Chord`);
    setVibrating((previous) =>
      previous.map((value, index) =>
        index < 2 ? Date.now() : value,
      ),
    );
  }

  function playMidiNote(
    pitch: number,
    velocity = 0.8,
    durationSeconds?: number,
  ) {
    const frequency =
      MIDI_REFERENCE_FREQUENCY *
      Math.pow(2, (pitch - MIDI_REFERENCE_PITCH) / 12);

    void playFrequency(frequency, velocity, durationSeconds);
    setActiveNote(`MIDI · ${getNoteName(pitch)} (${frequency.toFixed(1)} Hz)`);
  }

  function addMidiNote(pitch: number, step: number, duration: number) {
    const note: MidiNote = {
      id: `midi-${pitch}-${step}-${Date.now()}`,
      pitch,
      start: step,
      duration,
      velocity: 0.8,
    };

    setNotes((previous) => [...previous, note]);
    playMidiNote(pitch, 0.72);
  }

  function updateMidiNote(
    noteId: string,
    changes: Partial<Pick<MidiNote, "pitch" | "start" | "duration">>,
  ) {
    setNotes((previous) =>
      previous.map((note) =>
        note.id === noteId ? { ...note, ...changes } : note,
      ),
    );
  }

  const togglePlayback = useCallback(() => {
    const context = getAudioContext();
    if (context && context.state !== "running") {
      void context.resume();
    }
    setIsPlaying((previous) => !previous);
  }, []);

  function stopPlayback() {
    setIsPlaying(false);
    playbackStepRef.current = 0;
    setPlayhead(0);
  }

  // Space toggles playback, but typing fields and native controls keep their keys.
  useEffect(() => {
    function handlePlaybackShortcut(event: KeyboardEvent) {
      if (event.code !== "Space" || event.repeat) return;

      const target = event.target;
      if (target instanceof HTMLElement) {
        const isTyping = target.isContentEditable ||
          target.closest("input, textarea, select, button:not([data-midi-grid-cell]), a, [role=button]");
        if (isTyping) return;
      }

      event.preventDefault();
      togglePlayback();
    }

    window.addEventListener("keydown", handlePlaybackShortcut);
    return () => window.removeEventListener("keydown", handlePlaybackShortcut);
  }, [togglePlayback]);

  useEffect(() => {
    if (!isPlaying) {
      return;
    }

    const stepDurationMs = 60000 / tempo / 4;
    function playCurrentStep() {
      const currentStep = playbackStepRef.current;
      setPlayhead(currentStep);

      notesRef.current
        .filter((note) => note.start === currentStep)
        .forEach((note) => {
          const frequency =
            MIDI_REFERENCE_FREQUENCY *
            Math.pow(2, (note.pitch - MIDI_REFERENCE_PITCH) / 12);

          void playFrequency(
            frequency,
            note.velocity,
            Math.max(0.06, (stepDurationMs * note.duration) / 1000),
          );

          setActiveNote(
            `MIDI · ${getNoteName(note.pitch)}`,
          );
        });

      playbackStepRef.current = (currentStep + 1) % 32;
    }

    playCurrentStep();
    const timer = window.setInterval(
      playCurrentStep,
      stepDurationMs,
    );

    return () => window.clearInterval(timer);
  }, [isPlaying, tempo, playFrequency]);

  const noteCount = notes.length;
  const barCount = useMemo(
    () =>
      Math.max(
        1,
        Math.ceil(
          notes.reduce(
            (max, note) =>
              Math.max(max, note.start + note.duration),
            0,
          ) / 16,
        ),
      ),
    [notes],
  );

  return (
    <main
      data-component-id="SA-GS-GUITAR-PLAYGROUND"
      data-inspector-name="Karplus-Strong electric guitar and MIDI playground"
      className="min-h-screen select-none bg-zinc-950 p-4 text-zinc-100 sm:p-6"
    >
      <div className="mx-auto max-w-6xl space-y-6">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <AmpControlsBar
            pickup={pickup}
            palmMute={palmMute}
            onPickupToggle={() =>
              setPickup((previous) =>
                previous === "neck" ? "bridge" : "neck",
              )
            }
            onPalmMuteToggle={() =>
              setPalmMute((previous) => !previous)
            }
          />
        </motion.div>

        <section
          data-component-id="SA-GS-CHORD-STRUM-BAR"
          data-inspector-name="One-tap chord strum presets"
          className="flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => strumChord([0, 0, 0, -1, -1, -1])}
              className="rounded-lg bg-zinc-800 px-3 py-2 text-xs font-medium transition hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              Strum Open Power Chord
            </button>
            <button
              type="button"
              onClick={() => strumChord([0, 0, 2, 4, 3, 0])}
              className="rounded-lg bg-zinc-800 px-3 py-2 text-xs font-medium transition hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              Strum Lush Clean Add9
            </button>
            <button
              type="button"
              onClick={() => strumChord([3, 3, 5, 5, -1, -1])}
              className="rounded-lg bg-zinc-800 px-3 py-2 text-xs font-medium transition hover:bg-zinc-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-amber-300"
            >
              Strum 3rd Fret Power
            </button>
          </div>

          <motion.span
            key={activeNote}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            className="font-mono text-xs text-emerald-400"
            aria-live="polite"
          >
            {activeNote}
          </motion.span>
        </section>

        <section
          data-component-id="SA-GS-GUITAR-PLAYING-AREA"
          data-inspector-name="Headstock tuning beside the playable fretboard"
          className="flex items-stretch gap-3"
        >
          <TuningHeadstockControl tuning={tuning} onTuningChange={setTuning} />
          <div className="min-w-0 flex-1">
            <GuitarFretboard
              tuning={tuning}
              vibrating={vibrating}
              onPluck={handlePluck}
            />
          </div>
        </section>

        <SoldanoAmpHead
          amp={amp}
          isEnabled={ampEnabled}
          onChange={setAmp}
          onToggleEnabled={() => setAmpEnabled((previous) => !previous)}
        />

        <PowerChordSelector
          tuning={tuning}
          onPlayChord={playPowerChord}
        />

        <section
          data-component-id="SA-GS-MIDI-TRANSPORT"
          data-inspector-name="MIDI playback, tempo, and volume controls"
          className="flex flex-wrap items-center gap-4 rounded-xl border border-zinc-800 bg-zinc-900/80 p-4"
        >
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlayback}
              className="flex h-10 items-center gap-2 rounded-lg bg-emerald-400 px-4 text-sm font-bold text-zinc-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
              {isPlaying ? "Pause" : "Play"}
            </button>
            <button
              type="button"
              onClick={stopPlayback}
              className="flex h-10 items-center gap-2 rounded-lg border border-zinc-700 px-3 text-sm text-zinc-200 transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <CircleStop size={15} />
              Stop
            </button>
            <button
              type="button"
              onClick={() => {
                stopPlayback();
                setNotes([]);
              }}
              className="flex h-10 items-center gap-2 rounded-lg border border-zinc-700 px-3 text-sm text-zinc-300 transition hover:bg-zinc-800"
            >
              <RotateCcw size={14} />
              Clear
            </button>
          </div>

          <div className="hidden h-8 w-px bg-zinc-700 sm:block" />

          <label className="flex min-w-[180px] flex-1 flex-col gap-1.5 text-xs text-zinc-400">
            <span className="flex justify-between">
              <span>Tempo</span>
              <strong className="text-zinc-100">{tempo} BPM</strong>
            </span>
            <input
              aria-label="Tempo in beats per minute"
              type="range"
              min="50"
              max="180"
              value={tempo}
              onChange={(event) => setTempo(Number(event.target.value))}
              className="w-full accent-emerald-400"
            />
          </label>

          <label className="flex min-w-[150px] flex-1 flex-col gap-1.5 text-xs text-zinc-400">
            <span className="flex justify-between">
              <span>Master volume</span>
              <strong className="text-zinc-100">{volume}%</strong>
            </span>
            <input
              aria-label="Master volume"
              type="range"
              min="10"
              max="100"
              value={volume}
              onChange={(event) => setVolume(Number(event.target.value))}
              className="w-full accent-emerald-400"
            />
          </label>

          <div className="ml-auto flex items-center gap-3 text-xs text-zinc-400">
            <span>{noteCount} notes</span>
            <span>{barCount} bars</span>
            <span className={isPlaying ? "text-emerald-300" : "text-zinc-500"}>
              {isPlaying ? "Playing" : playbackStepRef.current > 0 ? "Paused" : "Stopped"}
            </span>
          </div>
          <span className="text-[10px] text-zinc-600">Space · Play / Pause</span>
          <Volume2 size={15} className="text-zinc-500" aria-hidden="true" />
        </section>

        <ErrorBoundary
          fallback={
            <section
              data-component-id="SA-GS-MIDI-EDITOR-ERROR"
              role="alert"
              className="rounded-xl border border-zinc-800 bg-zinc-950 p-5 text-sm text-zinc-300"
            >
              The MIDI editor stopped. Your fretboard and amp controls still work.
            </section>
          }
        >
          <MidiPianoRoll
            notes={notes}
            playhead={playhead}
            tuning={tuning}
            onCreateNote={addMidiNote}
            onUpdateNote={updateMidiNote}
            onPreviewNote={(pitch) => playMidiNote(pitch, 0.72)}
          />
        </ErrorBoundary>

        <p className="text-center text-[11px] text-zinc-600">
          MIDI notes use the same tuned string physics, pickup position, and palm-mute setting as the fretboard.
        </p>
      </div>
    </main>
  );
}
