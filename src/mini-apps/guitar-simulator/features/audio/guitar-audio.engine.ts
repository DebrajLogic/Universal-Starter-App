let audioContext: AudioContext | null = null;

// SA-GS-GUITAR-AUDIO-ENGINE — Shape short harmonic bursts into a plucked-string sound without audio files.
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

export function triggerGuitarString(pitch: number, velocity = 0.8, duration = 1.15) {
  const context = getAudioContext();
  if (!context) return;
  if (context.state === "suspended") void context.resume();

  const now = context.currentTime;
  const frequency = midiToFrequency(pitch);
  const output = context.createGain();
  const body = context.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.setValueAtTime(Math.min(7200, frequency * 14), now);
  body.Q.value = 0.65;
  output.gain.setValueAtTime(0.0001, now);
  output.gain.exponentialRampToValueAtTime(Math.max(0.015, velocity * 0.22), now + 0.008);
  output.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  body.connect(output);
  output.connect(context.destination);

  // Three quiet harmonics give the pluck a bright attack and a warm wooden tail.
  [1, 2, 3, 4].forEach((partial, index) => {
    const oscillator = context.createOscillator();
    const partialGain = context.createGain();
    oscillator.type = index === 0 ? "triangle" : "sine";
    oscillator.frequency.setValueAtTime(frequency * partial, now);
    partialGain.gain.value = [1, 0.28, 0.12, 0.045][index];
    oscillator.connect(partialGain);
    partialGain.connect(body);
    oscillator.start(now);
    oscillator.stop(now + duration + 0.03);
  });

  // A tiny filtered noise burst makes each note feel picked instead of switched on.
  const noiseBuffer = context.createBuffer(1, Math.floor(context.sampleRate * 0.035), context.sampleRate);
  const noiseData = noiseBuffer.getChannelData(0);
  for (let index = 0; index < noiseData.length; index += 1) {
    noiseData[index] = (Math.random() * 2 - 1) * (1 - index / noiseData.length);
  }
  const noise = context.createBufferSource();
  const noiseGain = context.createGain();
  const noiseFilter = context.createBiquadFilter();
  noise.buffer = noiseBuffer;
  noiseFilter.type = "highpass";
  noiseFilter.frequency.value = Math.max(500, frequency * 2);
  noiseGain.gain.setValueAtTime(velocity * 0.035, now);
  noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
  noise.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(output);
  noise.start(now);
  noise.stop(now + 0.04);
}
