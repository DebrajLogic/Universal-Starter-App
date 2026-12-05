import type { AmpSettings } from "./amp-rig.types";

// SA-AMP-RIG-ENGINE — Turn the summed guitar signal into a driven amp and speaker sound.
function makeTubeCurve(driveAmount: number, asymmetry = 0.22): Float32Array {
  const samples = 44100;
  const curve = new Float32Array(samples);
  const k = Math.max(1, driveAmount * 8);
  const bias = asymmetry * 0.45;
  const biasValue = Math.tanh(bias);
  const negativePeak = Math.tanh(-k + bias) - biasValue;
  const positivePeak = Math.tanh(k + bias) - biasValue;
  const normalization = Math.max(
    Math.abs(negativePeak),
    Math.abs(positivePeak),
    Number.EPSILON,
  );

  for (let index = 0; index < samples; index += 1) {
    const x = (index * 2) / (samples - 1) - 1;
    curve[index] = (Math.tanh(k * x + bias) - biasValue) / normalization;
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

  // Keep the dry branch alive so bypass returns the untouched guitar mix.
  input.connect(bypassGain);
  bypassGain.connect(output);
  output.connect(ctx.destination);

  const tightFilter = ctx.createBiquadFilter();
  tightFilter.type = "highpass";

  // Trim brittle pick noise before it reaches the first nonlinear stage.
  const inputLowpass = ctx.createBiquadFilter();
  inputLowpass.type = "lowpass";
  inputLowpass.frequency.value = 6200;
  inputLowpass.Q.value = 0.707;

  const preampGain = ctx.createGain();
  const stage1Tube = ctx.createWaveShaper();
  stage1Tube.oversample = "4x";

  // Shape the first stage before the next gain stage adds more drive.
  const interstageFilter = ctx.createBiquadFilter();
  interstageFilter.type = "lowpass";
  interstageFilter.frequency.value = 3200;
  interstageFilter.Q.value = 0.707;

  const odGain = ctx.createGain();
  const stage2Tube = ctx.createWaveShaper();
  stage2Tube.oversample = "4x";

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
  presence.frequency.value = 3800;
  presence.Q.value = 1.35;

  // Add a shared power-amp stage so chords compress and saturate together.
  const powerAmpDrive = ctx.createGain();
  const powerAmpTube = ctx.createWaveShaper();
  powerAmpTube.curve = makeTubeCurve(0.9, 0.3);
  powerAmpTube.oversample = "4x";

  const powerAmpCompressor = ctx.createDynamicsCompressor();
  powerAmpCompressor.threshold.value = -22;
  powerAmpCompressor.knee.value = 12;
  powerAmpCompressor.ratio.value = 3;
  powerAmpCompressor.attack.value = 0.004;
  powerAmpCompressor.release.value = 0.14;

  // This synthetic speaker curve adds low thump, upper-mid bark and a firm
  // high-frequency roll-off. It is intentionally not presented as a real IR.
  const cabResonance = ctx.createBiquadFilter();
  cabResonance.type = "peaking";
  cabResonance.frequency.value = 115;
  cabResonance.Q.value = 2;
  cabResonance.gain.value = 4;

  const cabBark = ctx.createBiquadFilter();
  cabBark.type = "peaking";
  cabBark.frequency.value = 1400;
  cabBark.Q.value = 1.15;
  cabBark.gain.value = 3.2;

  const cabNotch = ctx.createBiquadFilter();
  cabNotch.type = "peaking";
  cabNotch.frequency.value = 2300;
  cabNotch.Q.value = 1.35;
  cabNotch.gain.value = -3;

  const cabRolloff1 = ctx.createBiquadFilter();
  cabRolloff1.type = "lowpass";
  cabRolloff1.frequency.value = 4000;
  cabRolloff1.Q.value = 0.707;

  const cabRolloff2 = ctx.createBiquadFilter();
  cabRolloff2.type = "lowpass";
  cabRolloff2.frequency.value = 4600;
  cabRolloff2.Q.value = 0.707;

  input.connect(bypassGain);
  input.connect(tightFilter);
  tightFilter.connect(inputLowpass);
  inputLowpass.connect(preampGain);
  preampGain.connect(stage1Tube);
  stage1Tube.connect(interstageFilter);
  interstageFilter.connect(odGain);
  odGain.connect(stage2Tube);
  stage2Tube.connect(midPush);
  midPush.connect(bass);
  bass.connect(mid);
  mid.connect(treble);
  treble.connect(presence);
  presence.connect(powerAmpDrive);
  powerAmpDrive.connect(powerAmpTube);
  powerAmpTube.connect(powerAmpCompressor);
  powerAmpCompressor.connect(cabResonance);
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
    inputLowpass,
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
    powerAmpDrive,
    powerAmpTube,
    powerAmpCompressor,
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
      next.channel === "clean" ? 0.7 : next.channel === "crunch" ? 2.2 : 4.8;

    setParam(
      tightFilter.frequency,
      next.channel === "clean" ? 75 : 105,
      ctx.currentTime,
    );
    setParam(
      preampGain.gain,
      (0.55 + (next.preamp / 10) * 2.4) * channelBoost,
      ctx.currentTime,
    );
    setParam(
      odGain.gain,
      next.channel === "overdrive"
        ? 1.5 + (next.overdrive / 10) * 4.5
        : next.channel === "crunch"
          ? 0.9 + (next.overdrive / 10) * 1.7
          : 0.65,
      ctx.currentTime,
    );
    setParam(
      powerAmpDrive.gain,
      next.channel === "overdrive"
        ? 1.8
        : next.channel === "crunch"
          ? 1.35
          : 1,
      ctx.currentTime,
    );

    if (updateCurves) {
      stage1Tube.curve = makeTubeCurve(
        next.channel === "clean" ? 0.12 : (next.preamp / 10) * 1.25,
        0.22,
      );
      stage2Tube.curve = makeTubeCurve(
        next.channel === "overdrive"
          ? 0.75 + (next.overdrive / 10) * 2.8
          : next.channel === "crunch"
            ? 0.4 + (next.overdrive / 10) * 1.1
            : 0.1,
        0.3,
      );
    }

    setParam(
      midPush.gain,
      2 + (next.mid - 5) * 0.35,
      ctx.currentTime,
    );
    setParam(bass.gain, (next.bass - 5) * 2, ctx.currentTime);
    setParam(mid.gain, (next.mid - 5) * 2, ctx.currentTime);
    setParam(treble.gain, (next.treble - 5) * 1.6, ctx.currentTime);
    setParam(presence.gain, (next.presence - 5) * 1.3, ctx.currentTime);
    setParam(
      ampGain.gain,
      bypassed ? 0 : (next.master / 10) * 0.4,
      ctx.currentTime,
    );
  }

  stage1Tube.curve = makeTubeCurve(
    settings.channel === "clean" ? 0.12 : (settings.preamp / 10) * 1.25,
    0.22,
  );
  stage2Tube.curve = makeTubeCurve(
    settings.channel === "overdrive"
      ? 0.75 + (settings.overdrive / 10) * 2.8
      : settings.channel === "crunch"
        ? 0.4 + (settings.overdrive / 10) * 1.1
        : 0.1,
    0.3,
  );
  applySettings(settings, false);

  bypassGain.gain.setValueAtTime(initiallyBypassed ? 1 : 0, now);
  ampGain.gain.setValueAtTime(
    initiallyBypassed ? 0 : (settings.master / 10) * 0.4,
    now,
  );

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
      setParam(ampGain.gain, bypassed ? 0 : (settings.master / 10) * 0.4, time);
    },
    dispose() {
      nodes.forEach((node) => node.disconnect());
    },
  };
}
