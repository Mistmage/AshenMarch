// Web Audio synth for grimdark SFX. No dependencies, no assets.

const AudioFX = (() => {
  let ctx = null, muted = false;
  function ensure() {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  }
  function tone(freq, type = 'sine', dur = 0.14, vol = 0.11, slide = 0) {
    if (muted) return;
    try {
      ensure();
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(35, freq + slide), ctx.currentTime + dur);
      g.gain.setValueAtTime(vol, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(); o.stop(ctx.currentTime + dur);
    } catch (e) {}
  }
  return {
    toggleMute() { muted = !muted; return muted; },
    click() { tone(360, 'triangle', 0.05, 0.07, -40); },
    coin() { tone(920, 'sine', 0.07, 0.08, 220); setTimeout(() => tone(1220, 'sine', 0.11, 0.07), 50); },
    clang() { tone(210, 'sawtooth', 0.11, 0.12, -110); tone(620, 'square', 0.06, 0.05, -240); },
    bone() { tone(160, 'square', 0.08, 0.09, -90); },
    heal() { tone(392, 'sine', 0.22, 0.09, 120); setTimeout(() => tone(494, 'sine', 0.25, 0.08), 80); },
    horn() { tone(110, 'sawtooth', 0.55, 0.1, 20); tone(165, 'triangle', 0.55, 0.08, 30); },
    bell() { tone(196, 'sine', 0.75, 0.14, -4); tone(294, 'triangle', 0.45, 0.06); }
  };
})();

export default AudioFX;
