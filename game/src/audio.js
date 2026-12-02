// Tiny WebAudio synth: engine hum, boost whoosh, scrape, countdown beeps, finish
// jingle. No audio files, no network — everything is an oscillator. Only starts
// after the first user gesture (browser autoplay policy).
let ctx = null;
let engineOsc = null;
let engineGain = null;

export function ensureAudio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      engineOsc.connect(filter);
      filter.connect(engineGain);
      engineGain.connect(ctx.destination);
      engineOsc.start();
    }
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    ctx = null;
  }
}

/** Engine pitch follows speed; call every frame while racing. */
export function engineSound(speedRatio, boosting) {
  if (!ctx || !engineOsc) return;
  engineOsc.frequency.value = 55 + speedRatio * 165 + (boosting ? 40 : 0);
  engineGain.gain.value = 0.045 + speedRatio * 0.03;
}

function blip(freq, seconds, type = 'sine', gain = 0.12) {
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + seconds);
}

export function beepCountdown(final) {
  blip(final ? 880 : 440, 0.18, 'square', 0.1);
}

export function scrapeSound() {
  blip(140, 0.12, 'sawtooth', 0.08);
}

export function finishJingle() {
  if (!ctx) return;
  [523, 659, 784, 1046].forEach((freq, i) => {
    setTimeout(() => blip(freq, 0.25, 'triangle', 0.14), i * 130);
  });
}

export function silenceEngine() {
  if (engineGain) engineGain.gain.value = 0;
}
