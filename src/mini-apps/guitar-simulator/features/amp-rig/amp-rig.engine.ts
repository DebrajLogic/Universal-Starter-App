import type { AmpSettings } from "./amp-rig.types";

// SA-AMP-RIG-ENGINE — Sum the guitar first, then run one shared tube and cabinet chain.
function makeTubeCurve(driveAmount: number, asymmetry = 0.14): Float32Array {
  const samples = 44100;
  const curve = new Float32Array(samples);
  const k = Math.max(1, driveAmount * 28);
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
    curve[i] = (Math.tanh(k * x + bias) - biasValue) / normalization;
  }

  return curve;
}

function setParam(param: AudioParam, value: number, now: number) {
  param.cancelScheduledValues(now);
  param.setTargetAtTime(value, now, 0.012);
}

export type SoldanoAmpBus = {
  /** Every string connects here after its own volume envelope. */
  input: GainNode;
  updateSettings: (next: AmpSettings) => void;
  setBypassed: (bypassed: boolean) => void;
  dispose: () => void;
};

export function createSoldanoAmpBus(
  ctx: AudioContext,
  initialSettings: AmpSettings,
  initiallyBypassed = false,
): SoldanoAmpBus {
  const input = ctx.createGain();
  const output = ctx.createGain();
  const bypassGain = ctx.createGain();
  const ampGain = ctx.createGain();

  // The dry branch stays alive so bypass never cuts off the guitar.
  input.connect(bypassGain);
  bypassGain.connect(output);
  output.connect(ctx.destination);

  // Keep one nonlinear chain for the whole guitar mix, not one per note.
  const tightFilter = ctx.createBiquadFilter();
  tightFilter.type = "highpass";

  const preampGain = ctx.createGain();
  const stage1Tube = ctx.createWaveShaper();
  stage1Tube.oversample = "4x";

  // This filter reins in the fizz before the second tube stage adds more drive.
  const interstageFilter = ctx.createBiquadFilter();
  interstageFilter.type = "lowpass";
  interstageFilter.frequency.value = 3200;
  interstageFilter.Q.value = 0.707;

  const odGain = ctx.createGain();
  const stage2Tube = ctx.createWaveShaper();
  stage2Tube.oversample = "4x";

  // A small upper-mid push helps distorted notes keep their pick and chord shape.
  const midPush = ctx.createBiquadFilter();
  midPush.type = "peaking";
  midPush.frequency.value = 1200;
  midPush.Q.value = 0.85;

  const bass = ctx.createBiquadFilter();
  bass.type = "lowshelf";
  bass.frequency.value = 120;

  const mid = ctx.createBiquadFilter();
  mid.type = "peaking";
  mid.frequency.value = 780;
  mid.Q.value = 1.1;

  const treble = ctx.createBiquadFilter();
  treble.type = "highshelf";
  treble.frequency.value = 2600;

  const presence = ctx.createBiquadFilter();
  presence.type = "peaking";
  presence.frequency.value = 4100;
  presence.Q.value = 1.5;

  // A compact V30-style response: low thump, upper-mid bark, a presence notch,
  // then two gentle low-pass stages. This is a synthetic cabinet model, not an IR.
  const cabResonance = ctx.createBiquadFilter();
  cabResonance.type = "peaking";
  cabResonance.frequency.value = 115;
  cabResonance.Q.value = 2;
  cabResonance.gain.value = 4.5;

  const cabBark = ctx.createBiquadFilter();
  cabBark.type = "peaking";
  cabBark.frequency.value = 1400;
  cabBark.Q.value = 1.15;
  cabBark.gain.value = 2.2;

  const cabNotch = ctx.createBiquadFilter();
  cabNotch.type = "peaking";
  cabNotch.frequency.value = 2300;
  cabNotch.Q.value = 1.35;
  cabNotch.gain.value = -2;

  const cabRolloff1 = ctx.createBiquadFilter();
  cabRolloff1.type = "lowpass";
  cabRolloff1.frequency.value = 4800;
  cabRolloff1.Q.value = 0.707;

  const cabRolloff2 = ctx.createBiquadFilter();
  cabRolloff2.type = "lowpass";
  cabRolloff2.frequency.value = 5200;
  cabRolloff2.Q.value = 0.707;

  input.connect(tightFilter);
  tightFilter.connect(preampGain);
  preampGain.connect(stage1Tube);
  stage1Tube.connect(interstageFilter);
  interstageFilter.connect(odGain);
  odGain.connect(stage2Tube);
  stage2Tube.connect(midPush);
  midPush.connect(bass);
  bass.connect(mid);
  mid.connect(treble);
  treble.connect(presence);
  presence.connect(cabResonance);
  cabResonance.connect(cabBark);
  cabBark.connect(cabNotch);
  cabNotch.connect(cabRolloff1);
  cabRolloff1.connect(cabRolloff2);
  cabRolloff2.connect(ampGain);
  ampGain.connect(output);

  const nodes: AudioNode[] = [
    input,
    output,
    bypassGain,
    ampGain,
    tightFilter,
    preampGain,
    stage1Tube,
    interstageFilter,
    odGain,
    stage2Tube,
    midPush,
    bass,
    mid,
    treble,
    presence,
    cabResonance,
    cabBark,
    cabNotch,
    cabRolloff1,
    cabRolloff2,
  ];

  let settings = { ...initialSettings };
  let bypassed = initiallyBypassed;
  const now = ctx.currentTime;

  function applySettings(next: AmpSettings, updateCurves: boolean) {
    const channelBoost =
      next.channel === "clean" ? 0.8 : next.channel === "crunch" ? 2.4 : 4.2;

    setParam(
      tightFilter.frequency,
      next.channel === "clean" ? 75 : 135,
      ctx.currentTime,
    );
    setParam(
      preampGain.gain,
      (0.4 + (next.preamp / 10) * 2.2) * channelBoost,
      ctx.currentTime,
    );
    setParam(
      odGain.gain,
      next.channel === "overdrive"
        ? 1.2 + (next.overdrive / 10) * 3.8
        : next.channel === "crunch"
          ? 0.9 + (next.overdrive / 10) * 1.4
          : 0.7,
      ctx.currentTime,
    );

    if (updateCurves) {
      stage1Tube.curve = makeTubeCurve(
        next.channel === "clean" ? 0.15 : (next.preamp / 10) * 1.4,
        0.1,
      );
      stage2Tube.curve = makeTubeCurve(
        next.channel === "overdrive"
          ? 0.6 + (next.overdrive / 10) * 2.4
          : next.channel === "crunch"
            ? 0.4 + (next.overdrive / 10) * 0.9
            : 0.1,
        0.18,
      );
    }

    setParam(
      midPush.gain,
      1.2 + (next.mid - 5) * 0.25,
      ctx.currentTime,
    );
    setParam(bass.gain, (next.bass - 5) * 2.4, ctx.currentTime);
    setParam(mid.gain, (next.mid - 5) * 2.2, ctx.currentTime);
    setParam(treble.gain, (next.treble - 5) * 2.4, ctx.currentTime);
    setParam(presence.gain, (next.presence - 5) * 2, ctx.currentTime);
    setParam(ampGain.gain, bypassed ? 0 : (next.master / 10) * 0.42, ctx.currentTime);
  }

  stage1Tube.curve = makeTubeCurve(
    settings.channel === "clean" ? 0.15 : (settings.preamp / 10) * 1.4,
    0.1,
  );
  stage2Tube.curve = makeTubeCurve(
    settings.channel === "overdrive"
      ? 0.6 + (settings.overdrive / 10) * 2.4
      : settings.channel === "crunch"
        ? 0.4 + (settings.overdrive / 10) * 0.9
        : 0.1,
    0.18,
  );
  applySettings(settings, false);

  bypassGain.gain.setValueAtTime(initiallyBypassed ? 1 : 0, now);
  ampGain.gain.setValueAtTime(initiallyBypassed ? 0 : (settings.master / 10) * 0.42, now);

  return {
    input,
    updateSettings(next) {
      const curvesChanged =
        next.channel !== settings.channel ||
        next.preamp !== settings.preamp ||
        next.overdrive !== settings.overdrive;
      settings = { ...next };
      applySettings(settings, curvesChanged);
    },
    setBypassed(nextBypassed) {
      bypassed = nextBypassed;
      const time = ctx.currentTime;
      setParam(bypassGain.gain, bypassed ? 1 : 0, time);
      setParam(ampGain.gain, bypassed ? 0 : (settings.master / 10) * 0.42, time);
    },
    dispose() {
      nodes.forEach((node) => node.disconnect());
    },
  };
}
