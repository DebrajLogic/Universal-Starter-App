let audioContext: AudioContext | null = null;

// SA-GS-ELECTRIC-AMP-ENGINE — Give every note a picked attack, amp bite, and controllable electric-guitar voice.
export type GuitarTone = "clean" | "crunch" | "lead";

function getAudioContext() {
  if (typeof window === "undefined") return null;
  const AudioContextConstructor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextConstructor) return null;
  audioContext ??= new AudioContextConstructor();
  return audioContext;
}

export async function resumeGuitarAudio() {
  const context = getAudioContext();
  if (context?.state === "suspended") await context.resume();
}

export function midiToFrequency(pitch: number) {
  return 440 * Math.pow(2, (pitch - 69) / 12);
}

function createAmpCurve(amount: number) {
  const samples = 2048;
  const curve = new Float32Array(samples);
  const drive = 1 + amount * 34;
  for (let index = 0; index < samples; index += 1) {
    const x = (index * 2) / (samples - 1) - 1;
    curve[index] = ((1 + drive) * x) / (1 + drive * Math.abs(x));
  }
  return curve;
}

export function triggerGuitarString(pitch: number, velocity = 0.8, duration = 1.15, tone: GuitarTone = "crunch") {
  const context = getAudioContext();
  if (!context) return;
  if (context.state === "suspended") void context.resume();

  const now = context.currentTime;
  const frequency = midiToFrequency(pitch);
  const settings = {
    clean: { drive: 0.015, cutoff: 9200, gain: 0.2, attack: 0.012, tail: 1.7 },
    crunch: { drive: 0.24, cutoff: 6100, gain: 0.25, attack: 0.006, tail: 1.35 },
    lead: { drive: 0.42, cutoff: 7600, gain: 0.23, attack: 0.004, tail: 1.9 },
  }[tone];

  const amp = context.createGain();
  const shaper = context.createWaveShaper();
  const cabinet = context.createBiquadFilter();
  const highPass = context.createBiquadFilter();
  const compressor = context.createDynamicsCompressor();
  shaper.curve = createAmpCurve(settings.drive);
  shaper.oversample = "4x";
  cabinet.type = "lowpass";
  cabinet.frequency.setValueAtTime(settings.cutoff, now);
  cabinet.Q.value = tone === "clean" ? 0.35 : 0.8;
  highPass.type = "highpass";
  highPass.frequency.value = 72;
  compressor.threshold.value = -20;
  compressor.knee.value = 18;
  compressor.ratio.value = tone === "clean" ? 2 : 4;
  compressor.attack.value = 0.004;
  compressor.release.value = 0.18;
  amp.gain.setValueAtTime(0.0001, now);
  amp.gain.exponentialRampToValueAtTime(Math.max(0.02, velocity * settings.gain), now + settings.attack);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + Math.max(0.18, duration * settings.tail));
  highPass.connect(shaper);
  shaper.connect(cabinet);
  cabinet.connect(amp);
  amp.connect(compressor);
  compressor.connect(context.destination);

  // A bright sawtooth string plus a quiet detuned body partial gives the pick more electric bite.
  const fundamental = context.createOscillator();
  const body = context.createOscillator();
  const fundamentalGain = context.createGain();
  const bodyGain = context.createGain();
  fundamental.type = "sawtooth";
  fundamental.frequency.setValueAtTime(frequency, now);
  body.type = "triangle";
  body.frequency.setValueAtTime(frequency * 2, now);
  body.detune.setValueAtTime(-3, now);
  fundamentalGain.gain.value = 0.72;
  bodyGain.gain.value = tone === "clean" ? 0.2 : 0.32;
  fundamental.connect(fundamentalGain);
  body.connect(bodyGain);
  fundamentalGain.connect(highPass);
  bodyGain.connect(highPass);
  fundamental.start(now);
  body.start(now);
  fundamental.stop(now + Math.max(0.22, duration * settings.tail) + 0.04);
  body.stop(now + Math.max(0.22, duration * settings.tail) + 0.04);

  // A short filtered pick transient makes the attack audible on small speakers.
  const noiseBuffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.045), context.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) noiseData[index] = (Math.random() * 2 - 1) * (1 - index / noiseData.length);
  const pick = context.createBufferSource();
  const pickFilter = context.createBiquadFilter();
  const pickGain = context.createGain();
  pick.buffer = noiseBuffer;
  pickFilter.type = "highpass";
  pickFilter.frequency.value = Math.max(850, frequency * 2.4);
  pickGain.gain.setValueAtTime(velocity * (tone === "clean" ? 0.055 : 0.09), now);
  pickGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
  pick.connect(pickFilter);
  pickFilter.connect(pickGain);
  pickGain.connect(highPass);
  pick.start(now);
  pick.stop(now + 0.05);
}
