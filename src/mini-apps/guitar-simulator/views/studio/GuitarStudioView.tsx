"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AudioLines, CircleStop, Guitar, Play, RotateCcw, Volume2 } from "lucide-react";
import { MidiPianoRoll } from "../../features/sequencer/components/MidiPianoRoll";
import type { MidiNote, NoteLength } from "../../features/sequencer/sequencer.types";
import { createStarterPattern, getNoteName } from "../../features/sequencer/sequencer.utils";
import { resumeGuitarAudio, triggerGuitarString, type GuitarTone } from "../../features/audio/guitar-audio.engine";
import { GUITAR_TUNINGS } from "../../features/tuning/tuning.presets";

// SA-GS-STUDIO-VIEW — Join the playable electric guitar, custom tuning, and live MIDI sequencer in one responsive studio.
export function GuitarStudioView() {
  const [notes, setNotes] = useState<MidiNote[]>(createStarterPattern);
  const [tempo, setTempo] = useState(96);
  const [volume, setVolume] = useState(78);
  const [noteLength, setNoteLength] = useState<NoteLength>(2);
  const [playhead, setPlayhead] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [lastPlayed, setLastPlayed] = useState("E 4");
  const [tone, setTone] = useState<GuitarTone>("crunch");
  const [tuningId, setTuningId] = useState("standard");
  const [stringPitches, setStringPitches] = useState<number[]>(GUITAR_TUNINGS[0].pitches);
  const notesRef = useRef(notes);
  const volumeRef = useRef(volume);
  const toneRef = useRef(tone);
  useEffect(() => { notesRef.current = notes; }, [notes]);
  useEffect(() => { volumeRef.current = volume; }, [volume]);
  useEffect(() => { toneRef.current = tone; }, [tone]);

  useEffect(() => {
    if (!isPlaying) return;
    const stepMs = 60000 / tempo / 4;
    let step = 0;
    const playStep = () => {
      setPlayhead(step);
      notesRef.current.filter((note) => note.start === step).forEach((note) => {
        triggerGuitarString(note.pitch, note.velocity * (volumeRef.current / 100), Math.max(0.22, stepMs * note.duration / 1000 * 1.8), toneRef.current);
        setLastPlayed(getNoteName(note.pitch));
      });
      step = (step + 1) % 32;
    };
    playStep();
    const timer = window.setInterval(playStep, stepMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, tempo]);

  const noteCount = notes.length;
  const barCount = useMemo(() => Math.max(1, Math.ceil(notes.reduce((max, note) => Math.max(max, note.start + note.duration), 0) / 16)), [notes]);
  const playNote = async (pitch: number, velocity = 0.82) => {
    await resumeGuitarAudio();
    triggerGuitarString(pitch, velocity * (volume / 100), 1.15, tone);
    setLastPlayed(getNoteName(pitch));
  };
  const addNote = (pitch: number, step: number) => {
    const note: MidiNote = { id: `note-${pitch}-${step}-${Date.now()}`, pitch, start: step, duration: noteLength, velocity: 0.8 };
    setNotes((current) => [...current, note]);
    void playNote(pitch, 0.72);
  };
  const updateNote = (noteId: string, changes: Partial<Pick<MidiNote, "pitch" | "start" | "duration">>) => {
    setNotes((current) => current.map((note) => note.id === noteId ? { ...note, ...changes } : note));
  };
  const selectTuning = (nextId: string) => {
    const preset = GUITAR_TUNINGS.find((item) => item.id === nextId);
    if (!preset) return;
    setTuningId(nextId);
    setStringPitches(preset.pitches);
  };
  const changeStringPitch = (stringIndex: number, pitch: number) => {
    setTuningId("custom");
    setStringPitches((current) => current.map((value, index) => index === stringIndex ? pitch : value));
  };
  const playAllOpenStrings = async () => {
    await resumeGuitarAudio();
    stringPitches.forEach((pitch, index) => {
      window.setTimeout(() => {
        triggerGuitarString(pitch, 0.72 * (volume / 100), 1.1, tone);
        setLastPlayed(getNoteName(pitch));
      }, index * 150);
    });
  };
  const startPlayback = async () => {
    await resumeGuitarAudio();
    setPlayhead(0);
    setIsPlaying(true);
  };

  return (
    <main data-component-id="SA-GS-MAIN-STUDIO" data-inspector-name="Real-time electric guitar and MIDI studio" className="min-h-screen bg-[#0b0f14] text-white">
      <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-9">
        <motion.header initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }} className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-300"><span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.9)]" /> Live instrument workspace</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Guitar <span className="text-emerald-300">Studio</span></h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Play the strings above. Build a riff below. Then hit play and hear the whole thing come together.</p></div>
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-slate-400"><AudioLines size={15} className="text-emerald-300" /> Electric amp · Browser audio</div>
        </motion.header>

        <section data-component-id="SA-GS-FRETBOARD" data-inspector-name="Playable electric guitar fretboard with tuning controls" className="overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br from-[#202a34] to-[#11171e] shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
            <div className="flex items-center gap-3"><div className="rounded-xl bg-emerald-400/10 p-2.5 text-emerald-300"><Guitar size={20} /></div><div><h2 className="font-semibold">Electric fretboard</h2><p className="text-xs text-slate-400">Pick a tuning or set each string yourself</p></div></div>
            <AnimatePresence mode="wait"><motion.div key={lastPlayed} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -5 }} className="rounded-lg border border-emerald-300/20 bg-emerald-300/10 px-3 py-2 text-xs text-emerald-200">Last note <strong className="ml-1 text-white">{lastPlayed}</strong></motion.div></AnimatePresence>
          </div>
          <div className="flex flex-wrap items-end gap-3 border-b border-white/10 px-4 py-4 sm:px-6">
            <label className="flex min-w-[230px] flex-1 flex-col gap-1.5 text-xs text-slate-400">Guitar tuning
              <select value={tuningId} onChange={(event) => selectTuning(event.target.value)} className="rounded-lg border border-white/10 bg-[#202832] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400">
                {GUITAR_TUNINGS.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}<option value="custom">Custom tuning</option>
              </select>
            </label>
            <label className="flex min-w-[150px] flex-col gap-1.5 text-xs text-slate-400">Amp voice
              <select value={tone} onChange={(event) => setTone(event.target.value as GuitarTone)} className="rounded-lg border border-white/10 bg-[#202832] px-3 py-2.5 text-sm text-white outline-none focus:border-emerald-400">
                <option value="clean">Clean electric</option><option value="crunch">Crunch</option><option value="lead">Lead / driven</option>
              </select>
            </label>
            <button type="button" onClick={() => void playAllOpenStrings()} className="h-10 rounded-lg border border-emerald-300/30 px-3 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-300/10">Play open strings</button>
          </div>
          <div className="grid grid-cols-2 gap-2 border-b border-white/10 px-4 py-3 sm:grid-cols-3 lg:grid-cols-6 sm:px-6">
            {stringPitches.map((pitch, stringIndex) => <label key={stringIndex} className="flex min-w-0 flex-col gap-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500">String {6 - stringIndex} · {["Low E", "A", "D", "G", "B", "High E"][stringIndex]}
              <select value={pitch} onChange={(event) => changeStringPitch(stringIndex, Number(event.target.value))} className="w-full rounded-md border border-white/10 bg-[#202832] px-2 py-2 text-xs normal-case tracking-normal text-white">
                {Array.from({ length: 49 }, (_, index) => index + 28).map((value) => <option key={value} value={value}>{getNoteName(value)}</option>)}
              </select>
            </label>)}
          </div>
          <div className="overflow-x-auto p-3 sm:p-5"><div className="min-w-[760px] overflow-hidden rounded-xl border border-[#59616b] bg-[#6b4932] p-2 shadow-inner">
            {stringPitches.map((openPitch, stringIndex) => <div key={stringIndex} className="grid h-12 grid-cols-[48px_repeat(13,minmax(0,1fr))] items-center">
              <span className="text-center text-[10px] font-bold text-[#f1d7ad]">{getNoteName(openPitch)}</span>
              {Array.from({ length: 13 }, (_, fret) => <button key={fret} type="button" onClick={() => void playNote(openPitch + fret)} aria-label={`Play ${getNoteName(openPitch + fret)} at fret ${fret}`} className={`relative flex h-full items-center justify-center border-l border-[#d4b18b]/50 text-[10px] text-[#f7e6cd] transition hover:bg-white/15 focus-visible:z-10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300 ${fret === 0 ? "bg-black/10" : ""}`}>
                {fret > 0 && [3, 5, 7, 9, 12].includes(fret) && <span className="absolute h-2 w-2 rounded-full bg-[#e9d4b5]/60" />}<span className="relative z-10">{fret === 0 ? "0" : fret}</span>
              </button>)}
            </div>)}
          </div></div>
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 pb-4 text-xs text-slate-400 sm:px-6"><span>Tap any fret to hear its electric note.</span><span className="flex items-center gap-2"><Volume2 size={14} /> Amp tone is generated in real time</span></div>
        </section>

        <section data-component-id="SA-GS-TRANSPORT" data-inspector-name="Sequencer playback and tone controls" className="my-5 flex flex-wrap items-center gap-4 rounded-2xl border border-white/10 bg-[#151c24] p-4 sm:p-5">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => void startPlayback()} disabled={isPlaying} className="flex h-11 items-center gap-2 rounded-xl bg-emerald-400 px-4 text-sm font-bold text-[#082016] transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"><Play size={16} fill="currentColor" /> Play</button>
            <button type="button" onClick={() => { setIsPlaying(false); setPlayhead(0); }} disabled={!isPlaying} className="flex h-11 items-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-semibold text-slate-200 transition hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-40"><CircleStop size={16} /> Stop</button>
            <button type="button" onClick={() => { setIsPlaying(false); setNotes([]); setPlayhead(0); }} className="flex h-11 items-center gap-2 rounded-xl border border-white/10 px-3 text-sm text-slate-300 transition hover:bg-white/5" title="Clear all notes"><RotateCcw size={15} /> Clear</button>
          </div>
          <div className="h-8 w-px bg-white/10 max-sm:hidden" />
          <label className="flex min-w-[180px] flex-1 flex-col gap-1.5 text-xs text-slate-400"><span className="flex justify-between"><span>Tempo</span><strong className="text-white">{tempo} BPM</strong></span><input aria-label="Tempo in beats per minute" type="range" min="50" max="180" value={tempo} onChange={(event) => setTempo(Number(event.target.value))} className="w-full accent-emerald-400" /></label>
          <label className="flex min-w-[150px] flex-1 flex-col gap-1.5 text-xs text-slate-400"><span className="flex justify-between"><span>Master volume</span><strong className="text-white">{volume}%</strong></span><input aria-label="Master volume" type="range" min="10" max="100" value={volume} onChange={(event) => setVolume(Number(event.target.value))} className="w-full accent-emerald-400" /></label>
          <div className="ml-auto flex items-center gap-3 text-xs text-slate-400"><span>{noteCount} notes</span><span>{barCount} bars</span><span className={isPlaying ? "text-emerald-300" : "text-slate-500"}>{isPlaying ? "Playing" : "Stopped"}</span></div>
        </section>
        <MidiPianoRoll notes={notes} playhead={playhead} noteLength={noteLength} onNoteLengthChange={setNoteLength} onCreateNote={addNote} onUpdateNote={updateNote} onPreviewNote={(pitch) => void playNote(pitch, 0.72)} />
        <p className="mt-4 text-center text-[11px] text-slate-600">MIDI notes play through the selected electric amp voice. Saving patterns and MIDI export can come next.</p>
      </div>
    </main>
  );
}
