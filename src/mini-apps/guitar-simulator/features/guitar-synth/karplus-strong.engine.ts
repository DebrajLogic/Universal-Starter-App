import type { AudioSignalProcessor, PluckOptions } from "./guitar.types";

// SA-GS-KARPLUS-STRONG-ENGINE — Build each note from a vibrating string, then send it through the reusable amp rig.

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
  processSignal?: AudioSignalProcessor,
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

  const startTime = options.startTime ?? ctx.currentTime;
  const volume = Math.max(0, Math.min(1, options.volume ?? 1));

  source.connect(pickupFilter);

  const playback = {
    volume,
    durationSeconds: options.durationSeconds,
    startTime,
  };

  if (processSignal) {
    // Let the host instrument choose its amp, pedal chain, or other processor.
    processSignal(ctx, pickupFilter, playback);
  } else {
    // A guitar can still run on its own when no external amp is connected.
    const outputGain = ctx.createGain();
    outputGain.gain.setValueAtTime(volume, startTime);

    if (options.durationSeconds && options.durationSeconds > 0.03) {
      const stopAt = startTime + options.durationSeconds;
      outputGain.gain.setValueAtTime(volume, Math.max(startTime, stopAt - 0.02));
      outputGain.gain.exponentialRampToValueAtTime(0.0001, stopAt);
    }

    pickupFilter.connect(outputGain);
    outputGain.connect(ctx.destination);
  }

  source.start(startTime);

  // MIDI notes stop after their drawn length; live fretboard notes keep ringing.
  if (options.durationSeconds && options.durationSeconds > 0.03) {
    source.stop(startTime + options.durationSeconds + 0.025);
  }
}
