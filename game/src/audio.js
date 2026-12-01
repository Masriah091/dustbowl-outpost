// GLOAMMIRE audio.js — original WebAudio synth, no external assets
const GloamAudio = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    return ctx;
  }
  function tone(freq, dur, type, gain, slideTo) {
    const c = ensure(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.value = freq;
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(gain || 0.08, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
    o.connect(g); g.connect(c.destination); o.start(); o.stop(c.currentTime + dur);
  }
  function noise(dur, gain, freq) {
    const c = ensure(); if (!c) return;
    const len = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource(); src.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 800;
    const g = c.createGain(); g.gain.value = gain || 0.12;
    src.connect(f); f.connect(g); g.connect(c.destination); src.start();
  }
  return {
    splash() { noise(0.25, 0.10, 500); tone(180, 0.2, 'sine', 0.04, 70); },
    craftClick() { tone(880, 0.06, 'square', 0.05); setTimeout(() => tone(1320, 0.08, 'square', 0.05), 60); },
    hiss() { noise(0.5, 0.07, 3000); },
    eat() { tone(300, 0.12, 'triangle', 0.07, 200); },
    hurt() { tone(140, 0.25, 'sawtooth', 0.09, 60); },
    build() { tone(220, 0.15, 'triangle', 0.08); setTimeout(() => tone(330, 0.2, 'triangle', 0.08), 110); }
  };
})();
