import type { AudioSignalProcessor, PluckOptions } from "./guitar.types";

// SA-GS-KARPLUS-STRONG-ENGINE — Give every pluck a sharp pick attack and a tuned, pickup-shaped string signal.

export function getFretFrequency(openHz: number, fret: number): number {
  return openHz * Math.pow(2, fret / 12);
}

function synthesizeStringBuffer(
  ctx: AudioContext,
  freq: number,
  palmMute: boolean,
  pickup: PluckOptions["pickup"],
): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const targetPeriodSamples = Math.max(2, sampleRate / Math.max(1, freq));
  const stiffnessAmount = 0.12;
  const fundamentalRadians = (2 * Math.PI * freq) / sampleRate;
  const allPassPhase =
    -2 * Math.atan(
      ((1 - stiffnessAmount) / (1 + stiffnessAmount)) *
        Math.tan(fundamentalRadians / 2),
    );
  // Compensate both loop-filter phase shifts at the fundamental so the note stays in tune.
  const smoothingPhase = -fundamentalRadians / 2;
  const delaySamples = Math.max(
    2,
    targetPeriodSamples +
      (allPassPhase + smoothingPhase) / fundamentalRadians,
  );
  const ringLength = Math.ceil(delaySamples) + 2;
  const totalSamples = Math.floor(sampleRate * (palmMute ? 0.6 : 3.2));
  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const output = buffer.getChannelData(0);
  const ring = new Float32Array(ringLength);

  // A little random energy starts the string moving; the fractional loop length
  // keeps every fret in tune instead of rounding the period to a whole sample.
  for (let index = 0; index < ringLength; index += 1) {
    const pluckShape = Math.sin((Math.PI * index) / delaySamples);
    ring[index] =
      (Math.random() * 2 - 1) * (0.65 + 0.35 * Math.max(0, pluckShape));
  }

  const decay = palmMute ? 0.968 : 0.9965;
  let writeIndex = 0;
  let previousLoopSample = 0;
  let previousAllPassInput = 0;
  let previousAllPassOutput = 0;

  // The all-pass stage adds a small, stable phase shift in the loop. This gives
  // the upper harmonics a hint of steel-string stiffness without bending the note.
  for (let index = 0; index < totalSamples; index += 1) {
    let readPosition = writeIndex - delaySamples;
    if (readPosition < 0) readPosition += ringLength;

    const readIndex = Math.floor(readPosition);
    const fraction = readPosition - readIndex;
    const nextIndex = (readIndex + 1) % ringLength;
    const delayed =
      ring[readIndex] * (1 - fraction) + ring[nextIndex] * fraction;

    const averaged = 0.5 * (delayed + previousLoopSample) * decay;
    previousLoopSample = delayed;

    const stiffened =
      stiffnessAmount * averaged +
      previousAllPassInput -
      stiffnessAmount * previousAllPassOutput;
    previousAllPassInput = averaged;
    previousAllPassOutput = stiffened;

    ring[writeIndex] = stiffened;
    writeIndex = (writeIndex + 1) % ringLength;
    output[index] = delayed;
  }

  // A pickup does not hear the whole string equally. Subtracting a short,
  // position-based delayed copy creates the harmonic notches of a real pickup.
  const pickupDistance = pickup === "neck" ? 0.22 : 0.08;
  const pickupDelay = Math.max(1, targetPeriodSamples * pickupDistance);
  const pickupRing = new Float32Array(Math.ceil(pickupDelay) + 2);
  let pickupWriteIndex = 0;

  for (let index = 0; index < totalSamples; index += 1) {
    let readPosition = pickupWriteIndex - pickupDelay;
    if (readPosition < 0) readPosition += pickupRing.length;

    const readIndex = Math.floor(readPosition);
    const fraction = readPosition - readIndex;
    const delayed =
      pickupRing[readIndex] * (1 - fraction) +
      pickupRing[(readIndex + 1) % pickupRing.length] * fraction;
    const stringSample = output[index];

    output[index] = stringSample - delayed * 0.48;
    pickupRing[pickupWriteIndex] = stringSample;
    pickupWriteIndex = (pickupWriteIndex + 1) % pickupRing.length;
  }

  // The first two milliseconds carry a filtered pick scrape. It is short enough
  // to feel like a pick, not a layer of hiss sitting on every note.
  const transientSamples = Math.min(totalSamples, Math.floor(sampleRate * 0.002));
  let previousNoise = 0;
  let transientLowpass = 0;

  for (let index = 0; index < transientSamples; index += 1) {
    const noise = Math.random() * 2 - 1;
    const highPassedNoise = noise - previousNoise * 0.86;
    previousNoise = noise;
    transientLowpass += 0.42 * (highPassedNoise - transientLowpass);
    const envelope = 1 - index / Math.max(1, transientSamples);
    output[index] += transientLowpass * envelope * 0.16;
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
    options.pickup,
  );

  const pickupFilter = ctx.createBiquadFilter();
  pickupFilter.type = "peaking";
  pickupFilter.frequency.value =
    options.pickup === "neck" ? 2200 : 3400;
  pickupFilter.Q.value = options.pickup === "neck" ? 1.25 : 1.65;
  pickupFilter.gain.value = options.pickup === "neck" ? 2.8 : 3.8;

  const startTime = options.startTime ?? ctx.currentTime;
  const volume = Math.max(0, Math.min(1, options.volume ?? 1));
  const noteGain = ctx.createGain();
  noteGain.gain.setValueAtTime(volume, startTime);

  // Hard low-string attacks start slightly sharp, then settle into the target
  // pitch over 35 ms. Softer notes and higher strings stay closer to steady pitch.
  const pickStrength = Math.max(0, Math.min(1, options.pickStrength ?? 1));
  const lowStringWeight = Math.max(0, Math.min(1, (180 - options.freq) / 110));
  const pitchLiftCents = 18 * pickStrength * lowStringWeight;

  if (pitchLiftCents > 0.5) {
    source.playbackRate.setValueAtTime(
      Math.pow(2, pitchLiftCents / 1200),
      startTime,
    );
    source.playbackRate.exponentialRampToValueAtTime(1, startTime + 0.035);
  }

  if (options.durationSeconds && options.durationSeconds > 0.03) {
    const stopAt = startTime + options.durationSeconds;
    noteGain.gain.setValueAtTime(volume, Math.max(startTime, stopAt - 0.02));
    noteGain.gain.exponentialRampToValueAtTime(0.0001, stopAt);
  }

  source.connect(pickupFilter);
  pickupFilter.connect(noteGain);

  const playback = {
    volume,
    durationSeconds: options.durationSeconds,
    startTime,
  };

  if (processSignal) {
    // Keep note volume and release local; the shared amp receives the finished guitar mix.
    processSignal(ctx, noteGain, playback);
  } else {
    noteGain.connect(ctx.destination);
  }

  source.onended = () => {
    source.disconnect();
    pickupFilter.disconnect();
    noteGain.disconnect();
  };

  source.start(startTime);

  // MIDI notes stop after their drawn length; live fretboard notes keep ringing.
  if (options.durationSeconds && options.durationSeconds > 0.03) {
    source.stop(startTime + options.durationSeconds + 0.025);
  }
}
