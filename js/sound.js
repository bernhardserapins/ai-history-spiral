// Sound, off until the visitor switches it on. Nothing is downloaded: every tone is made here with Web Audio.
// SND.stage(i) sets the mood of an era, SND.travel(a, b) plays the climb, SND.play(name, volume) the sound of an object in a scene.
(function () {
const S = window.SND = { on: false };
let C, out, room, wet, hiss, bed, era = -1, timer, next = 0, step = 0, wind, air;
const now = () => C.currentTime, hz = n => 440 * Math.pow(2, (n - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
// eras: chord notes (MIDI), melody notes, seconds between melody notes, how likely one is, wind, brightness
const ERAS = [
  { pad: [50, 57], mel: [74, 77, 81, 84], gap: 1.3, p: .45, wind: 0, lp: 700 },
  { pad: [53, 60, 64], mel: [72, 76, 77, 79, 84], gap: .8, p: .5, wind: 0, lp: 1000 },
  { pad: [45, 52], mel: [69, 72, 76], gap: 2.6, p: .35, wind: 1, lp: 480 },
  { pad: [48, 55, 64], mel: [67, 72, 74, 76, 79], gap: .7, p: .5, wind: 0, lp: 1100 },
  { pad: [43, 55, 62, 67], mel: [67, 71, 74, 78, 79, 83], gap: .55, p: .55, wind: 0, lp: 1300 },
  { pad: [41, 53, 60, 67, 69], mel: [72, 76, 79, 81, 84, 88], gap: .42, p: .6, wind: 0, lp: 1700 },
  { pad: [50, 57, 64, 69], mel: [76, 81, 83, 88], gap: 1.5, p: .5, wind: .25, lp: 1200 }], WIDE = { pad: [53, 60, 67], mel: [72, 76, 79, 84], gap: 1.1, p: .5, wind: 0, lp: 1200 };
function begin() {
  C = new (window.AudioContext || window.webkitAudioContext)(); out = C.createGain(); out.gain.value = 0; const lim = C.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; out.connect(lim); lim.connect(C.destination);
  const n = C.sampleRate * 2.6, b = C.createBuffer(2, n, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2); }
  room = C.createConvolver(); room.buffer = b; wet = C.createGain(); wet.gain.value = .55; room.connect(wet); wet.connect(out);
  hiss = C.createBuffer(1, C.sampleRate * 3, C.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // the wind of the AI winters: noise through a slowly wandering filter
  const src = C.createBufferSource(), f = C.createBiquadFilter(), g = C.createGain(), lfo = C.createOscillator(), depth = C.createGain(); src.buffer = hiss; src.loop = true; f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 1.1; g.gain.value = 0; lfo.frequency.value = .11; depth.gain.value = 210; lfo.connect(depth); depth.connect(f.frequency); src.connect(f); f.connect(g); g.connect(out); g.connect(room); src.start(); lfo.start(); wind = g;
}
// one tone: type, frequency, start, length, volume; glide = end frequency
const tone = (type, f, at, len, vol, o = {}) => { const w = C.createOscillator(), g = C.createGain(), a = o.a ?? .004; w.type = type; w.frequency.setValueAtTime(f, at); if (o.to) w.frequency.exponentialRampToValueAtTime(o.to, at + len); g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + len); w.connect(g); if (!o.dry) g.connect(room); g.connect(out); w.start(at); w.stop(at + len + .05); };
// a burst of noise through a filter
const puff = (kind, f, at, len, vol, o = {}) => { const s = C.createBufferSource(), q = C.createBiquadFilter(), g = C.createGain(); s.buffer = hiss; q.type = kind; q.frequency.setValueAtTime(f, at); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, at + len); q.Q.value = o.q ?? .8; g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(vol, at + (o.a ?? .003)); g.gain.exponentialRampToValueAtTime(.0001, at + len); s.connect(q); q.connect(g); g.connect(out); if (o.wet) g.connect(room); s.start(at, Math.random() * 2); s.stop(at + len + .05); };
const THING = {
  tick: (t, v) => tone('sine', 1900, t, .05, .1 * v), key: (t, v) => { puff('bandpass', rnd(1900, 2600), t, .05, .5 * v, { q: 1.4 }); tone('sine', rnd(150, 190), t, .06, .16 * v, { dry: 1 }); },
  thud: (t, v) => { tone('sine', 130, t, .34, .6 * v, { to: 44, dry: 1 }); puff('lowpass', 420, t, .16, .5 * v); }, clack: (t, v) => { puff('bandpass', 1500, t, .05, .7 * v, { q: 2.2, wet: 1 }); tone('triangle', 420, t, .09, .22 * v, { to: 260 }); },
  stone: (t, v) => { tone('sine', 1240, t, .16, .3 * v, { to: 980 }); tone('sine', 2630, t, .07, .16 * v); tone('sine', 210, t, .22, .4 * v, { to: 120 }); puff('highpass', 3200, t, .03, .5 * v, { wet: 1 }); }, stamp: (t, v) => { tone('sine', 105, t, .28, .8 * v, { to: 48, dry: 1 }); puff('lowpass', 900, t, .09, .9 * v, { wet: 1 }); },
  chime: (t, v) => [79, 84, 88].forEach((n, i) => tone('sine', hz(n), t + i * .085, 1.5, .13 * v)), bell: (t, v) => [1, 2.01, 2.99, 4.2].forEach((k, i) => tone('sine', 523 * k, t, 2.6 / (1 + i * .5), .17 * v / (1 + i))), pop: (t, v) => tone('sine', 380, t, .1, .26 * v, { to: 760 }),
  buzz: (t, v) => { tone('sawtooth', 196, t, .3, .1 * v, { dry: 1 }); tone('sawtooth', 198.5, t, .3, .1 * v, { dry: 1 }); }, slide: (t, v) => puff('bandpass', 700, t, .42, .26 * v, { to: 1500, a: .12, q: .7 }), paper: (t, v) => { puff('highpass', 2600, t, .2, .24 * v, { a: .03 }); puff('highpass', 3800, t + .09, .14, .2 * v, { a: .02 }); },
  page: (t, v) => puff('bandpass', 2600, t, .26, .26 * v, { to: 5200, a: .07, q: .8 }), whoosh: (t, v) => puff('bandpass', 300, t, .9, .5 * v, { to: 1700, a: .34, q: .9, wet: 1 }), wind: (t, v) => puff('bandpass', 380, t, 2.2, .4 * v, { to: 620, a: .8, q: 1.2, wet: 1 }),
  birds: (t, v) => { for (let i = 0; i < 4; i++) tone('sine', rnd(2600, 3300), t + i * .13 + rnd(0, .05), .09, .035 * v, { to: rnd(3400, 4200) }); } };
S.play = (name, vol = 1) => { if (S.on && C && THING[name]) THING[name](now() + .01, vol); };
function mood(m) {
  if (!C) return; const t = now(); if (bed) { const b = bed; b.g.gain.cancelScheduledValues(t); b.g.gain.setTargetAtTime(0, t, 1.1); b.o.forEach(o => o.stop(t + 6)); }
  const g = C.createGain(), f = C.createBiquadFilter(), o = []; f.type = 'lowpass'; f.frequency.value = m.lp; g.gain.value = 0; g.gain.setTargetAtTime(.034, t, 1.6); f.connect(g); g.connect(out); g.connect(room);
  m.pad.forEach((n, i) => [-4, 4].forEach(c => { const w = C.createOscillator(); w.type = i ? 'triangle' : 'sine'; w.frequency.value = hz(n); w.detune.value = c + rnd(-2, 2); w.connect(f); w.start(); o.push(w); })); bed = { g, o, m }; wind.gain.setTargetAtTime(m.wind * .17, t, 1.4);
}
const loop = () => { if (!bed) return; const t = now(), m = bed.m; if (next < t) next = t + .05; while (next < t + .5) { if (Math.random() < m.p) { const n = pick(m.mel); tone('sine', hz(n), next, 1.7, rnd(.02, .045), { a: .012 }); if (era > 3 && Math.random() < .3) tone('triangle', hz(n - 12), next + m.gap / 2, 1.1, .018, { a: .01 }); } next += m.gap * (step++ & 1 ? 1 : 1.06); } };
S.stage = i => { const D = AI_DATA.milestones[i], e = D ? D.e : -1; S.at = i; if (!S.on || (bed && e === era)) return; era = e; mood(D ? ERAS[e] : WIDE); };
S.travel = (a, b) => { if (!S.on || !C) return; const t = now(), up = b > a; puff('bandpass', up ? 500 : 2400, t, 2.9, .2, { to: up ? 2600 : 520, a: 1, q: .6, wet: 1 }); const m = bed ? bed.m.mel : WIDE.mel; for (let i = 0; i < 12; i++) { const k = i / 11, n = m[Math.floor((up ? k : 1 - k) * (m.length - .01))] + (k > .5 === up ? 12 : 0); tone('sine', hz(n), t + .35 + k * 2 + rnd(0, .08), .7, .022, { a: .01 }); } };
S.toggle = () => { S.on = !S.on; if (S.on && !C) { try { begin(); } catch (e) { S.on = false; return false; } } if (S.on) { C.resume(); out.gain.setTargetAtTime(.9, now(), .3); era = -2; bed = bed && (bed.g.gain.setTargetAtTime(0, now(), .1), null); S.stage(S.at ?? -1); timer = setInterval(loop, 180); } else { out.gain.setTargetAtTime(0, now(), .12); clearInterval(timer); setTimeout(() => { if (!S.on) C.suspend(); }, 700); } return S.on; };
document.addEventListener('visibilitychange', () => { if (C && S.on) document.hidden ? C.suspend() : C.resume(); });
})();
