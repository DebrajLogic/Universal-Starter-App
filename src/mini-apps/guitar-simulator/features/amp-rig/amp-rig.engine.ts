import type { AmpSettings } from "./amp-rig.types";

// SA-AMP-RIG-ENGINE — Shape every guitar note through two tube stages and a 4x12 speaker model.
function makeTubeCurve(driveAmount: number, asymmetry = 0.14): Float32Array {
  const samples = 44100;
  const curve = new Float32Array(samples);
  const k = Math.max(1, driveAmount * 28);
  // Keep the offset small and independent of drive so the tube curve stays stable.
  const bias = asymmetry * 0.35;
  const biasValue = Math.tanh(bias);
  const negativePeak = Math.tanh(-k + bias) - biasValue;
  const positivePeak = Math.tanh(k + bias) - biasValue;
  const normalization = Math.max(
    Math.abs(negativePeak),
    Math.abs(positivePeak),
    Number.EPSILON,
  );

  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / (samples - 1) - 1;
    // Normalize both sides so even the hottest channel stays inside [-1, 1].
    curve[i] = (Math.tanh(k * x + bias) - biasValue) / normalization;
  }

  return curve;
}

type AmpPlaybackOptions = {
  volume?: number;
  durationSeconds?: number;
  startTime?: number;
};

export function routeThroughSoldanoAmp(
  ctx: AudioContext,
  inputNode: AudioNode,
  amp: AmpSettings,
  playback: AmpPlaybackOptions = {},
): void {
  const now = playback.startTime ?? ctx.currentTime;

  // 1. Cut loose low-end before distortion so low tunings stay tight.
  const tightFilter = ctx.createBiquadFilter();
  tightFilter.type = "highpass";
  tightFilter.frequency.value = amp.channel === "clean" ? 75 : 135;

  // 2. First 12AX7-style stage: channel gain feeds asymmetric tube clipping.
  const preampGain = ctx.createGain();
  const channelBoost =
    amp.channel === "clean" ? 0.8 : amp.channel === "crunch" ? 2.4 : 4.2;
  preampGain.gain.value = (0.4 + (amp.preamp / 10) * 2.2) * channelBoost;

  const stage1Tube = ctx.createWaveShaper();
  stage1Tube.curve = makeTubeCurve(
    amp.channel === "clean" ? 0.15 : (amp.preamp / 10) * 1.4,
    0.1,
  );
  stage1Tube.oversample = "4x";

  // 3. Second gain stage adds the SLO-style overdrive cascade.
  const odGain = ctx.createGain();
  odGain.gain.value =
    amp.channel === "overdrive"
      ? 1.2 + (amp.overdrive / 10) * 3.8
      : amp.channel === "crunch"
        ? 0.9 + (amp.overdrive / 10) * 1.4
        : 0.7;

  const stage2Tube = ctx.createWaveShaper();
  stage2Tube.curve = makeTubeCurve(
    amp.channel === "overdrive"
      ? 0.6 + (amp.overdrive / 10) * 2.4
      : amp.channel === "crunch"
        ? 0.4 + (amp.overdrive / 10) * 0.9
        : 0.1,
    0.18,
  );
  stage2Tube.oversample = "4x";

  // 4. Shape the familiar three-band guitar tone stack.
  const bass = ctx.createBiquadFilter();
  bass.type = "lowshelf";
  bass.frequency.value = 120;
  bass.gain.value = (amp.bass - 5) * 2.4;

  const mid = ctx.createBiquadFilter();
  mid.type = "peaking";
  mid.frequency.value = 780;
  mid.Q.value = 1.1;
  mid.gain.value = (amp.mid - 5) * 2.2;

  const treble = ctx.createBiquadFilter();
  treble.type = "highshelf";
  treble.frequency.value = 2600;
  treble.gain.value = (amp.treble - 5) * 2.4;

  // 5. Add the power-amp presence bite before the speaker cabinet.
  const presence = ctx.createBiquadFilter();
  presence.type = "peaking";
  presence.frequency.value = 4100;
  presence.Q.value = 1.5;
  presence.gain.value = (amp.presence - 5) * 2.0;

  // 6. Simulate the low resonance and high-frequency rolloff of a 4x12 cab.
  const cabResonance = ctx.createBiquadFilter();
  cabResonance.type = "peaking";
  cabResonance.frequency.value = 115;
  cabResonance.Q.value = 2.0;
  cabResonance.gain.value = 4.5;

  const cabRolloff1 = ctx.createBiquadFilter();
  cabRolloff1.type = "lowpass";
  cabRolloff1.frequency.value = 4600;
  cabRolloff1.Q.value = 0.85;

  const cabRolloff2 = ctx.createBiquadFilter();
  cabRolloff2.type = "lowpass";
  cabRolloff2.frequency.value = 5400;

  // 7. Keep the amp master control exact; player volume and note length sit after it.
  const masterGain = ctx.createGain();
  masterGain.gain.value = (amp.master / 10) * 0.42;

  const outputGain = ctx.createGain();
  const volume = Math.max(0, Math.min(1, playback.volume ?? 1));
  outputGain.gain.setValueAtTime(volume, now);

  if (
    playback.durationSeconds !== undefined &&
    playback.durationSeconds > 0.03
  ) {
    const stopAt = now + playback.durationSeconds;
    outputGain.gain.setValueAtTime(volume, Math.max(now, stopAt - 0.02));
    outputGain.gain.exponentialRampToValueAtTime(0.0001, stopAt);
  }

  // Keep the complete amp chain in one place so any sound source can plug into it.
  inputNode.connect(tightFilter);
  tightFilter.connect(preampGain);
  preampGain.connect(stage1Tube);
  stage1Tube.connect(odGain);
  odGain.connect(stage2Tube);
  stage2Tube.connect(bass);
  bass.connect(mid);
  mid.connect(treble);
  treble.connect(presence);
  presence.connect(cabResonance);
  cabResonance.connect(cabRolloff1);
  cabRolloff1.connect(cabRolloff2);
  cabRolloff2.connect(masterGain);
  masterGain.connect(outputGain);
  outputGain.connect(ctx.destination);
}
