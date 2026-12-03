// All sound is synthesised with WebAudio — no audio files, no network. Engine hum follows
// speed, drafting plays a soft shimmer, boost adds filtered noise, and the countdown,
// feats and finish get short beeps and jingles. Created lazily on the first user gesture.
export function createSound() {
  let ctx = null;
  let engine = null;
  let engineGain = null;
  let noise = null;
  let noiseGain = null;
  let muted = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
    } catch {
      return false;
    }
    engine = ctx.createOscillator();
    engine.type = 'sawtooth';
    engine.frequency.value = 55;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engine.connect(engineGain);
    engineGain.connect(ctx.destination);
    engine.start();
    const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start();
    return true;
  }

  function beep(freq, seconds, when = 0, type = 'sine', volume = 0.18) {
    if (!ctx || muted) return;
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  return {
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume();
    },
    engine(speed, boosting, drafting) {
      if (!ctx || muted) return;
      const target = 0.03 + Math.min(0.09, (speed / 340) * 0.09) + (boosting ? 0.03 : 0);
      engineGain.gain.setTargetAtTime(target, ctx.currentTime, 0.08);
      engine.frequency.setTargetAtTime(55 + speed * 0.32, ctx.currentTime, 0.08);
      noiseGain.gain.setTargetAtTime(boosting ? 0.06 : drafting ? 0.015 : 0, ctx.currentTime, 0.1);
    },
    count(final) {
      beep(final ? 880 : 440, 0.16, 0, 'square', 0.12);
    },
    go() {
      beep(880, 0.3, 0, 'square', 0.16);
      beep(1320, 0.3, 0.12, 'square', 0.12);
    },
    feat() {
      beep(660, 0.12, 0, 'sine', 0.16);
      beep(880, 0.12, 0.1, 'sine', 0.16);
      beep(1320, 0.22, 0.2, 'sine', 0.16);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.22, i * 0.14, 'triangle', 0.18));
    },
    click() {
      beep(700, 0.05, 0, 'square', 0.08);
    },
    toggleMute() {
      muted = !muted;
      if (engineGain) engineGain.gain.value = 0;
      return muted;
    },
  };
}
