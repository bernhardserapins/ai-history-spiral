// Scenes of 1973-1987: winters and rules. Field names are explained at the top of stages-1.js.
// A snowfield with drifts. bumps: [x, z, height, narrow x, narrow z]; prints: footprints [x, z]
K.snow = (o = {}) => {
  const bumps = o.bumps || [], prints = o.prints || [], h = (x, z) => { let y = (Math.sin(x * .5 + 1.3) * Math.cos(z * .42 - .4) * .35 + Math.sin(x * 1.1 - z * .7) * .12 + Math.sin(x * 2.3 + z * 1.9) * .03) * Math.min(1, .35 + Math.hypot(x, z) * .12) - .1;
    for (const [a, b, k, p, q] of bumps) y += k * Math.exp(-((x - a) ** 2 * p + (z - b) ** 2 * q));
    for (const [a, b] of prints) { const dx = (x - a) / .15, dz = (z - b) / .24; if (dx * dx + dz * dz > 14) continue; const d = dx * dx + dz * dz; y -= .16 * Math.exp(-d * d) - .035 * Math.exp(-((Math.sqrt(d) - 1.45) ** 2) * 6); } return y; };
  const n = K.D < 1 ? 200 : 380, g = new THREE.PlaneGeometry(40, 36, n, Math.round(n * .9)).rotateX(-Math.PI / 2), p = g.attributes.position, cz = -6; for (let i = 0; i < p.count; i++) p.setY(i, h(p.getX(i), p.getZ(i) + cz)); g.computeVertexNormals();
  const f = K.add(g, K.mat('#f4f9fc', { r: .92, soft: true, alphaMap: K.fade('far', .02, .3), envMapIntensity: .8 }), 0, 0, cz); f.castShadow = false; return h; };
const COLD = { env: ['#ffffff', '#cfe0ea', '#e6eef2', '#ffe9d2', .2], hemi: ['#dcecf8', '#b9d0df', .3], sun: ['#ffe2c4', 1.45, [-9, 4.6, -4.5], 9, 14, [.3, 0, 0]] };
STAGE('winter', Object.assign({}, COLD, {
  sky: ['#b9cfdb', '#d3e2ea', '#eaf1f4', '#f3f7f9'], year: '#eef4f7',
  cam: { p: [1.0, 1.9, 9.8], at: [.9, 1.2, 0], fov: 30, w: 7.8, h: 4, nx: .06 }, lens: .035, exposure: 1.02, still: 3,
  build(K, g) {
    const { smooth, V3 } = K, prints = []; for (let i = 0; i < 24; i++) { const u = i / 23; prints.push([.2 + 3.6 * u + Math.sin(u * 4) * .5 + (i & 1 ? .16 : -.16), 2.3 - 1.0 * u - 11 * u * u]); }
    const h = K.snow({ bumps: [[-2.5, .5, 1, .5, .7], [-.3, 1, .42, .8, 1.4], [.9, -.9, .55, 1.2, 1.3]], prints });
    const T = K.group(-1.5, -.5, .1); T.rotation.set(-.16, .46, .15); const shell = K.mat('#d9cfb8', { r: .6 }), dark = K.mat('#0b2430', { r: .12, coat: 1 });   // an abandoned terminal
    K.add(K.plate(2.5, 2.0, .16, 1.1, .06), shell, 0, 1.45, 0, T); K.add(K.plate(1.7, 1.4, .2, 1.0, .06), shell, 0, 1.45, -.95, T); K.add(K.plate(2.1, 1.55, .2, .06, .06), K.mat('#8f8672', { r: .7 }), 0, 1.5, .6, T); K.add(K.plate(1.88, 1.34, .22, .05, .06), dark, 0, 1.5, .65, T); K.add(K.plate(2.7, .28, .1, 1.5, .06), shell, 0, .28, .15, T);
    const cur = K.add(K.plane(.1, .16), K.flat('#ff2e7e'), -.66, 1.98, .775, T); cur.castShadow = false; const gl = K.glow('#ff2e7e', .9, { p: T, at: [-.66, 1.98, .82], op: .5 });
    K.snowcap(1.22, .3, .62, .02, 2.5, .02, T); K.snowcap(.95, .2, .55, .02, 2.18, -1, T);
    const coin = K.mat('#e89a00', { r: .28, m: .55 }), r = K.rng(4); for (const [x, z, n] of [[.55, -.75, 6], [1.25, -.95, 3], [.98, -.35, 2]]) { for (let i = 0; i < n; i++) K.add(K.cyl(.27, .27, .085, 48), coin, x + (r() - .5) * .05, h(x, z) - .05 + i * .093, z + (r() - .5) * .05); K.snowcap(.265, .11, .265, x, h(x, z) - .09 + n * .093, z); }
    K.drift(1300, { box: [18, 8, 17], at: [0, -.3, -5.5], size: .075, v: .55, sway: .25, wind: -.35, op: .95 }); K.drift(160, { box: [14, 6, 4], at: [0, -.3, 4.7], size: .1, v: .7, sway: .3, wind: -.45, seed: 9 }); K.drift(16, { box: [8, 5, 1.6], at: [1, -.3, 7.4], size: .2, v: .9, wind: -.5, seed: 5, op: .55 });
    return t => { const on = (t % 1.2) < .7 || t < .1; cur.visible = on; gl.visible = on; };
  } }));

STAGE('expert', {
  sky: ['#c3cfd4', '#d8e0e2', '#e9ebe8', '#efece2'], year: '#f4f7f7', env: ['#ffffff', '#dbe4e6', '#d9d0bf', '#ffe0b0', .2], hemi: ['#f4f8f9', '#d6cdbd', .42], sun: ['#ffe9c8', 1.3, [-5, 7, 7], 7, 14],
  cam: { p: [2.7, 2.5, 11.4], at: [.2, 1.95, 0], fov: 28, w: 7.2, h: 4.4, ox: .09 }, lens: .022, still: 5.6,
  build(K) {
    const { smooth, V3 } = K; K.floor('#ece7da', { r: .6, s: 20, a: .25 });
    const wood = K.mat('#ffffff', { map: K.wood('#c98f4f', '#8a5626'), r: .42, coat: .5, cr: .25 }), side = K.mat('#8a5626', { r: .5, coat: .4 }), brass = K.brass(), CX = 8, CY = 5, W = .8, H = .62, X = i => (i - (CX - 1) / 2) * W - .35, Y = j => .55 + j * H;
    K.add(K.rbox(CX * W + .24, CY * H + .24, 1.3, .05), side, -.35, .55 + (CY - 1) / 2 * H, -.72); K.add(K.rbox(CX * W + .5, .13, 1.6, .04), wood, -.35, .55 + CY * H - .16, -.7); K.add(K.rbox(CX * W + .4, .2, 1.4, .04), wood, -.35, .11, -.7);
    const front = K.rbox(W - .06, H - .06, .09, .03), ring = K.torus(.075, .016, 24), frame = K.rbox(.4, .19, .03, .01), slip = K.rbox(.33, .12, .035, .005), white = K.mat('#fffdf4', { r: .8 });
    const RULES = [[['IF', 'the engine', 'won’t start'], [1, 3]], [['AND', 'the lights', 'are dim'], [4, 1]], [['THEN', 'charge the', 'battery'], [6, 3]], [['IF', 'it has', 'feathers'], [0, 1]], [['AND', 'it cannot', 'fly'], [3, 3]], [['THEN', 'it is a', 'penguin'], [5, 1]]], open = RULES.map(r => r[1].join());
    const n = CX * CY - open.length, A = K.inst(front, wood, n), B = K.inst(ring, brass, n), C = K.inst(frame, brass, n), D = K.inst(slip, white, n); let q = 0;
    for (let i = 0; i < CX; i++) for (let j = 0; j < CY; j++) if (!open.includes(i + ',' + j)) { A.put(q, X(i), Y(j), 0); B.put(q, X(i), Y(j) - .13, .075, .35); C.put(q, X(i), Y(j) + .1, .045); D.put(q, X(i), Y(j) + .1, .052); q++; }
    const box = K.rbox(W - .1, .4, 1.0, .02), dr = RULES.map(([txt, [i, j]], k) => { const g = K.group(X(i), Y(j), 0); K.add(front, wood, 0, 0, 0, g); K.add(ring, brass, 0, -.13, .075, g).rotation.x = .35; K.add(frame, brass, 0, .1, .045, g); K.add(slip, white, 0, .1, .052, g); K.add(box, side, 0, -.05, -.54, g).userData.nomini = 1;
      const then = txt[0] === 'THEN', c = K.card(1.36, 1.02, (x, w, h) => { x.fillStyle = then ? '#ff2e7e' : '#fffdf4'; x.fillRect(0, 0, w, h); if (!then) { x.fillStyle = '#8fa9b3'; x.fillRect(0, h * .3, w, 4); } x.fillStyle = then ? '#fff' : '#06222e'; x.textBaseline = 'middle'; x.font = K.font(h * .2, 800, 112); x.fillText(txt[0], w * .07, h * .17); x.font = K.font(h * .235, 700); x.fillText(txt[1], w * .07, h * .5, w * .88); x.fillText(txt[2], w * .07, h * .77, w * .88); }, { p: g, res: 260 }); c.userData.nograin = 1; g.card = c; return g; });
    const thread = K.mat('#ff2e7e', { r: .4, em: '#ff2e7e', ei: .25 }), beads = [0, 1].map(() => K.add(K.rbox(1, 1, 1, .5), thread, 0, 0, 0)), knob = K.add(K.ball(.09, 20), thread, 0, 0, 0); [...beads, knob].forEach(b => { b.userData.nograin = 1; });
    const P = 9.4, a = V3(), b = V3(); K.floor('#ffffff', { y: .012, x: -4.6, z: 1.2, s: 1.1, a: .5, r: .95 }); K.floor('#ffffff', { y: .012, x: 3.8, z: 2, s: .8, a: .5, r: .95 });
    return t => { const u = t % P, set = Math.floor(t / P) % 2, tip = dr.map(() => null);
      dr.forEach((g, k) => { const on = (k < 3 ? 0 : 1) === set, i = k % 3, at = .5 + i * 1.6, o = on ? K.back((u - at) / .7) * (u > at ? 1 : 0) * (1 - smooth(8.2, 8.9, u)) : 0, r = on ? smooth(at + .35, at + .95, u) * (1 - smooth(7.9, 8.4, u)) : 0; g.position.z = Math.max(0, o) * .72; g.card.visible = r > .01; g.card.position.set(0, -.1 + r * .78, -.3 + r * .55); g.card.rotation.x = -.12; g.card.scale.setScalar(.4 + .6 * r); tip[k] = [g.position.x, g.position.y - .1 + .78, g.position.z + .3]; });
      beads.forEach((o, i) => { const s = set * 3 + i, w = smooth(1.35 + i * 1.6, 2.0 + i * 1.6, u) * (1 - smooth(7.7, 8.1, u)); o.visible = w > .01; if (!o.visible) return; a.set(...tip[s]).x += .6; b.set(...tip[s + 1]).x -= .6; b.lerp(a, 1 - w); K.aim(o, a, b); o.scale.x = o.scale.z = .045; });
      knob.visible = false; K.cue(t, P, [[.5, 'slide', .6], [.95, 'paper', .5], [2.1, 'slide', .6], [2.55, 'paper', .5], [3.7, 'slide', .6], [4.2, 'chime', .7]]); };
  } });

STAGE('backprop', {
  sky: ['#c1d2dc', '#dbe4e8', '#f1ebe2', '#fbdfc6'], year: '#f7fafb', env: ['#ffffff', '#dde6ea', '#eedcc8', '#ffc48a', .2], hemi: ['#f4f9fb', '#e9d7c6', .42], sun: ['#ffd9b0', 1.35, [-7, 6.5, 2.5], 9, 14, [0, 0, -2]],
  cam: { p: [-5.0, 3.5, 10.6], at: [-.3, 1.75, -1.5], fov: 29, w: 6.6, h: 4.8, ox: .1, focus: 11.6 }, lens: .024, still: 4.35,
  build(K) {
    const { V3, smooth, clamp, lerp } = K; K.floor('#f0e8df', { r: .45, mat: { coat: .4, cr: .35 }, s: 24, a: .3 });
    const zs = [-6.2, -3.6, -1.0, 1.7], ringOf = (n, r, z, y = 2.05, o = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.2832 + o; return V3(Math.cos(a) * r - .4, y + Math.sin(a) * r, z); }), L = [ringOf(4, 1.15, zs[0], 2.05, .785), ringOf(7, 1.55, zs[1], 2.05, .3), ringOf(6, 1.4, zs[2], 2.05, 0), [V3(-.4, 2.05, zs[3])]];
    const mats = L.map((l, i) => K.mat(i === 3 ? '#ffffff' : '#5b8396', { r: .16, coat: 1, own: true, em: '#ffab2e', ei: 0 })), balls = L.map((l, i) => l.map(p => K.add(K.ball(i === 3 ? .5 : .33, 40), mats[i], p.x, p.y, p.z)));
    const links = []; for (let k = 0; k < 3; k++) L[k].forEach(a => L[k + 1].forEach(b => links.push({ a, b, k, w: .5, to: .2 + Math.abs(Math.sin(links.length * 12.9)) * 1.5, from: .3 + Math.abs(Math.sin(links.length * 4.7)) }))); const R = K.inst(K.cyl(1, 1, 1, 8), K.steel(), links.length); R.userData.grain = .6; const q = new THREE.Object3D(), d = V3(), up = V3(0, 1, 0);
    const setLinks = m => links.forEach((l, i) => { d.copy(l.b).sub(l.a); const len = d.length(), w = .02 * lerp(l.from, l.to, m); q.position.copy(l.a).addScaledVector(d, .5); q.quaternion.setFromUnitVectors(up, d.normalize()); q.scale.set(w, len, w); q.updateMatrix(); R.setMatrixAt(i, q.matrix); }); setLinks(0);
    const fwd = K.inst(K.ball(1, 12), K.flat('#ffb02e'), links.length), bwd = K.inst(K.ball(1, 12), K.flat('#ff2e7e'), links.length); for (const o of [fwd, bwd]) { o.castShadow = false; o.userData.nograin = 1; }
    // the dial: how far off the answer still is
    const G = K.group(-3.75, -.3, 1.7); G.scale.setScalar(.8); G.rotation.y = -.2; const brass = K.brass(); K.add(K.cyl(.06, .06, .5), brass, 0, .95, 0, G); K.add(K.cyl(.42, .48, .1), brass, 0, .78, 0, G); K.add(new THREE.CircleGeometry(.85, 64), K.mat('#ffffff', { r: .6, map: K.canvas(340, 340, (x, w, h) => { x.fillStyle = '#fffdf6'; x.fillRect(0, 0, w, h); x.lineWidth = w * .075; x.strokeStyle = '#dfe6e6'; x.beginPath(); x.arc(w / 2, h / 2, w * .37, Math.PI * .8, Math.PI * 2.2); x.stroke(); x.strokeStyle = '#ff2e7e'; x.beginPath(); x.arc(w / 2, h / 2, w * .37, Math.PI * 1.42, Math.PI * 1.58); x.stroke(); x.fillStyle = '#06222e'; x.font = K.font(w * .12, 800); x.textAlign = 'center'; x.fillText('target', w / 2, h * .36); }) }), 0, 1.75, .05, G); K.add(K.torus(.86, .06, 64), brass, 0, 1.75, .04, G); const needle = K.group(0, 1.75, .1, G); K.add(K.rbox(.055, .72, .03, .012), K.dark(), 0, .3, 0, needle); K.add(K.cyl(.09, .09, .06, 24), K.dark(), 0, 0, 0, needle).rotation.x = Math.PI / 2;
    K.rod([-.4, 0, zs[3]], [-.4, 1.6, zs[3]], .045, brass); K.add(K.cyl(.3, .35, .08), brass, -.4, .04, zs[3]);
    const D = 3.3, N = 5, P = N * D + 3, miss = [1.75, -1.15, .7, -.34, 0], base = mats.map(m => m.color.clone());
    return t0 => { const t = t0 % P, k = Math.min(N - 1, Math.floor(t / D)), u = t - k * D, last = k === N - 1, f = clamp(u / 1.25) * 3, b = last ? 0 : clamp((u - 1.75) / 1.2) * 3, m = lerp(k / (N - 1), Math.min(1, (k + 1) / (N - 1)), last ? 0 : smooth(1.8, 3.1, u)); setLinks(m); R.instanceMatrix.needsUpdate = true;
      links.forEach((l, i) => { const w = lerp(l.from, l.to, m), a = f - l.k, c = b - (2 - l.k), s1 = u < 1.25 && a > 0 && a < 1 ? .05 + .035 * w : 0, s2 = b > 0 && c > 0 && c < 1 ? .05 + .035 * w : 0; d.copy(l.a).lerp(l.b, a); fwd.put(i, d.x, d.y, d.z, 0, 0, 0, s1); d.copy(l.b).lerp(l.a, c); bwd.put(i, d.x, d.y, d.z, 0, 0, 0, s2); });
      mats.forEach((q, i) => { const g = Math.exp(-(((f - i) * 2.2) ** 2)) * (u < 1.6 ? 1 : 0), e = b > 0 && b < 3 ? Math.exp(-(((b - (3 - i)) * 2.2) ** 2)) : 0, win = last ? smooth(1.3, 1.7, u) * (1 - smooth(5, 6, u)) : 0; q.emissive.set(e > g ? '#ff2e7e' : '#ffab2e').convertSRGBToLinear(); q.emissiveIntensity = Math.max(g, e, win * .75) * .85; });
      const prev = k ? miss[k - 1] : 2.1, now = lerp(prev, miss[k], K.back((u - 1.2) / .5) * (u > 1.2 ? 1 : 0)); needle.rotation.z = now; K.cue(t0, P, [...miss.map((_, i) => [i * D + 1.2, i === N - 1 ? 'chime' : 'tick', .6]), ...miss.slice(1).map((_, i) => [i * D + 1.8, 'whoosh', .25])]); };
  } });

STAGE('collapse', Object.assign({}, COLD, {
  sky: ['#aebfca', '#c8d6de', '#dfe8ed', '#eef3f6'], year: '#e9f0f4', sun: ['#ffe6cf', 1.4, [-8, 5.2, -3.5], 9, 13, [.3, 0, 0]],
  cam: { p: [2.6, 1.55, 10.8], at: [.35, 1.5, 0], fov: 32, w: 8.4, h: 4.2, ox: .12 }, lens: .035, still: 3.05,
  build(K) {
    const { clamp, smooth } = K, h = K.snow({ bumps: [[-4, -1, .5, .4, .6], [3.4, 1.8, .4, .5, .8]] }), N = 6, H = 2.75, T = .82, GAP = 1.28, X0 = -3.6, shell = K.mat('#e6dfcf', { r: .5, coat: .2 }), dark = K.mat('#17323e', { r: .35, coat: .5 }), vent = K.mat('#c9c0ac', { r: .7 });
    const plate = K.canvas(256, 96, (x, w, h) => { x.fillStyle = '#0b2a38'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = K.font(64, 800, 125); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('LISP', w / 2, h * .55); });
    const cab = [], lamps = []; for (let i = 0; i < N; i++) { const piv = K.group(X0 + i * GAP, -.12, -.35 - i * .06), g = K.group(-T / 2, 0, 0, piv); K.add(K.rbox(T, H, 1.7, .06), shell, 0, H / 2, 0, g); K.add(K.rbox(T * .84, .62, .05, .02), dark, 0, H - .5, .86, g); for (let q = 0; q < 6; q++) K.add(K.rbox(T * .78, .055, .03, .01), vent, 0, .42 + q * .13, .86, g); const p = K.add(K.plane(.56, .21), K.mat('#ffffff', { map: plate, r: .5 }), 0, H - 1.13, .862, g); p.castShadow = false;
      const m = K.mat('#ff2e7e', { own: true, em: '#ff2e7e', ei: .8, r: .3 }); for (let q = 0; q < 4; q++) K.add(K.ball(.042, 12), m, -.21 + q * .14, H - .36, .9, g); lamps.push(m); K.snowcap(T * .5, .1, .8, 0, H - .01, 0, g); cab.push(piv); }
    // work the fall out once, step by step: each cabinet pushes the next
    const DT = 1 / 60, a = Array(N).fill(0), w = Array(N).fill(0), log = [], hit = Array(N).fill(-1), W2 = (th, i, ph) => { const x = -GAP + H * Math.sin(th), y = H * Math.cos(th); return x * Math.cos(ph) - y * Math.sin(ph); }; w[0] = .22; a[0] = .02;
    for (let s = 0; s < 420; s++) { for (let i = 0; i < N; i++) if (a[i] > 0) { w[i] += Math.sin(a[i] - .05) * 5.2 * DT; a[i] += w[i] * DT; } for (let i = 0; i < N - 1; i++) { let g = 0; while (W2(a[i], i, a[i + 1]) > -T && g++ < 200) { a[i + 1] += .002; if (a[i + 1] >= Math.PI / 2) { a[i + 1] = Math.PI / 2; a[i] -= .004; w[i] *= .5; } } if (g > 0) { if (hit[i] < 0) hit[i] = s * DT; w[i + 1] = Math.max(w[i + 1], w[i] * .75); w[i] = Math.min(w[i], w[i + 1] + .3); } } const e = N - 1; if (a[e] > Math.PI / 2 - .04) { a[e] = Math.PI / 2 - .04; if (hit[e] < 0) hit[e] = s * DT; w[e] *= -.18; } log.push(a.slice()); }
    const puffs = Array.from({ length: 22 }, (_, i) => { const s = K.glow('#ffffff', 1, { op: 0 }); s.a = i * 2.4; s.v = .5 + (i * .37) % 1; return s; }), end = hit[N - 1] + .02, P = 13;
    K.drift(1100, { box: [18, 8, 16], at: [0, -.3, -5], size: .075, v: .6, sway: .25, wind: -.9, op: .95 }); K.drift(140, { box: [14, 6, 4], at: [0, -.3, 4.7], size: .1, v: .75, wind: -1.1, seed: 9 });
    return t0 => { const t = t0 % P, back = smooth(11.3, 12.8, t), s = clamp((t - 1.1) / DT * (t < 11 ? 1 : 1), 0, log.length - 1), k = Math.floor(s), f = s - k, A = log[k], B = log[Math.min(log.length - 1, k + 1)]; cab.forEach((p, i) => { const v = (A[i] + (B[i] - A[i]) * f) * (1 - back); p.rotation.z = -v; const on = v < .25; lamps[i].emissiveIntensity = on ? .5 + .4 * Math.sin(t * 7 + i * 2) : 0; lamps[i].color.copy(K.L(on ? '#ff2e7e' : '#5b4650')); });
      const u = t - 1.1 - end; puffs.forEach(q => { const o = clamp(u / 1.5); q.visible = u > 0 && u < 1.5; q.material.opacity = .75 * (1 - o); q.position.set(X0 + (N - 1) * GAP + 1.1 + Math.cos(q.a) * (.5 + o * 1.7) * q.v + 1.0, .15 + Math.sin(o * 3) * .5 * q.v, Math.sin(q.a) * (.4 + o * 1.5)); q.scale.setScalar(.6 + o * 1.8); }); K.cue(t0, P, [...hit.slice(0, N - 1).map(x => [1.1 + x, 'clack', .5]), [1.1 + end, 'thud', 1]]); };
  } }));
