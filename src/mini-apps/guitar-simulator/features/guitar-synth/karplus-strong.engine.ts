import type { PluckOptions } from "./guitar.types";

// SA-GS-KARPLUS-STRONG-ENGINE — Build each note from a vibrating string, not a canned audio clip.

export function getFretFrequency(openHz: number, fret: number): number {
  return openHz * Math.pow(2, fret / 12);
}

function synthesizeStringBuffer(
  ctx: AudioContext,
  freq: number,
  palmMute: boolean,
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const period = Math.max(2, Math.round(sampleRate / freq));
  const totalSamples = Math.floor(sampleRate * (palmMute ? 0.6 : 3.2));
  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const output = buffer.getChannelData(0);

  // Seed the string with a rough pick shape so the note starts with a clear attack.
  const ring = new Float32Array(period);

  for (let index = 0; index < period; index += 1) {
    const pluckShape = Math.sin((Math.PI * index) / period);
    ring[index] =
      (Math.random() * 2 - 1) * (0.65 + 0.35 * pluckShape);
  }

  // Pass the wave around the loop. Each pass loses a little energy like a real string.
  const decay = palmMute ? 0.968 : 0.9965;
  let pointer = 0;

  for (let index = 0; index < totalSamples; index += 1) {
    const nextPointer = (pointer + 1) % period;
    const average =
      0.5 * (ring[pointer] + ring[nextPointer]) * decay;

    ring[pointer] = average;
    output[index] = average;
    pointer = nextPointer;
  }

  return buffer;
}

export function playPluckedString(
  ctx: AudioContext,
  options: PluckOptions,
): void {
  const source = ctx.createBufferSource();
  source.buffer = synthesizeStringBuffer(
    ctx,
    options.freq,
    options.palmMute,
  );

  const pickupFilter = ctx.createBiquadFilter();
  pickupFilter.type = "peaking";
  pickupFilter.frequency.value =
    options.pickup === "neck" ? 1100 : 2800;
  pickupFilter.Q.value = options.pickup === "neck" ? 1.4 : 2.2;
  pickupFilter.gain.value = options.pickup === "neck" ? 4.5 : 7.0;

  const cabinetFilter = ctx.createBiquadFilter();
  cabinetFilter.type = "lowpass";
  cabinetFilter.frequency.value =
    options.pickup === "neck" ? 3600 : 5200;

  const ampGain = ctx.createGain();
  const now = ctx.currentTime;
  const volume = Math.max(0, Math.min(1, options.volume ?? 1));

  ampGain.gain.setValueAtTime(0.55 * volume, now);

  source.connect(pickupFilter);
  pickupFilter.connect(cabinetFilter);
  cabinetFilter.connect(ampGain);
  ampGain.connect(ctx.destination);

  source.start();

  // MIDI clips can stop at their own length while live fretboard notes ring naturally.
  if (options.durationSeconds && options.durationSeconds > 0.03) {
    const stopAt = now + options.durationSeconds;
    ampGain.gain.setValueAtTime(0.55 * volume, stopAt - 0.02);
    ampGain.gain.exponentialRampToValueAtTime(0.0001, stopAt);
    source.stop(stopAt + 0.025);
  }
}
