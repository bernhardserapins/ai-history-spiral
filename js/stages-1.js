// Scenes of 1943-1969. A stage has:
//   sky    four colours, top to bottom          year   colour of the numeral behind the scene
//   env    colours of the room objects reflect: top, sides, floor, warm window, strength
//   hemi   sky light, ground light, strength    sun    colour, strength, position, half size of its shadow area, softness, target
//   cam    { p position, at look-at point, fov, w/h room the subject needs on narrow screens, ox/oy shift }, or a function of time
//   lens   blur strength    exposure    still (time shown when motion is reduced)    cine (seconds without interface)    stay (seconds in the film)
//   build(K, g, st) makes the scene in units of roughly half a metre, standing on y = 0 and facing +z, and returns tick(t), t = seconds since arrival
STAGE('neuron', {
  sky: ['#cfe3ec', '#dfecf1', '#edf3f4', '#f3f5f3'], year: '#f7fbfc', env: ['#ffffff', '#dfeaef', '#dbe5e8', '#ffe9cf', .2], hemi: ['#ffffff', '#d5e2e6', .4], sun: ['#fff1de', 1.35, [-5, 9, 5], 8, 16],
  cam: { p: [-3.6, 3.1, 12.6], at: [.6, 1.85, 0], fov: 27, w: 9, h: 4.6, ox: .03, nx: -.02 }, lens: .045, still: 1.25,
  build(K) {
    K.floor('#eef3f4', { r: .7 });
    const { V3, smooth } = K, hot = K.mat('#ff2e7e', { r: .2, coat: 1, cr: .05, own: true }), C = V3(.6, 2.2, 0), ins = [V3(-2.9, 3.55, .1), V3(-3.3, 2.1, .9), V3(-2.7, .85, -.2)], out = V3(3.6, 2.2, .3), brass = K.brass();
    const soma = K.add(K.ball(1.02, 72), hot, C.x, C.y, C.z), steel = K.steel();
    K.rod([.6, 0, 0], [.6, 1.25, 0], .07, brass); K.add(K.cyl(.62, .68, .12), brass, .6, .06, 0); K.add(K.torus(1.06, .035, 80), brass, C.x, C.y, C.z).rotation.set(1.45, .1, 0);
    const lamps = ins.map((p, i) => { const m = K.mat('#3f7f95', { r: .2, coat: 1, own: true }), b = K.add(K.ball(.44, 48), m, p.x, p.y, p.z); K.rod(p, C, .062, brass); K.rod([p.x, 0, p.z], [p.x, p.y - .4, p.z], .045, brass); K.add(K.cyl(.3, .34, .09), brass, p.x, .045, p.z); b.glow = K.glow('#7fd0ea', 2, { at: [p.x, p.y, p.z + .3], op: 0 }); return b; });
    K.rod(C, out, .062, brass); K.rod([out.x, 0, out.z], [out.x, out.y - .2, out.z], .045, brass); K.add(K.cyl(.3, .34, .09), brass, out.x, .045, out.z);
    const bulb = K.add(K.ball(.4, 48), K.mat('#fff3d0', { r: .15, coat: 1, own: true, em: '#ffb02e', ei: 0 }), out.x, out.y, out.z), halo = K.glow('#ffc65c', 3.4, { at: [out.x, out.y, out.z + .3], op: 0 }), flash = K.glow('#ff8fb8', 5.2, { at: [C.x, C.y, C.z - .6], op: 0 });
    const beads = [0, 1, 2, 3].map(i => K.add(K.ball(.13, 24), K.mat(i < 3 ? '#ffffff' : '#ff2e7e', { r: .2, coat: 1, em: i < 3 ? '#bfeeff' : '#ff2e7e', ei: .5 }), 0, -9, 0)); beads.forEach(b => { b.userData.nograin = 1; });
    const pat = [[1, 0, 0], [1, 1, 0], [0, 0, 1], [0, 1, 1], [1, 0, 1], [0, 1, 0], [1, 1, 1]], P = 2.4, on = L => K.L(L), dim = on('#3f7f95'), lit = on('#7fd8f5');
    return t => {
      const k = Math.floor(t / P), u = t - k * P, a = pat[k % pat.length], fire = a[0] + a[1] + a[2] >= 2, z = V3();
      lamps.forEach((b, i) => { const v = a[i] ? smooth(.1, .3, u) * (1 - smooth(1.7, 2.2, u)) : 0; b.material.color.copy(dim).lerp(lit, v); b.glow.material.opacity = v * .7; const w = (u - .35) / .6; beads[i].visible = !!a[i] && w > 0 && w < 1; if (beads[i].visible) beads[i].position.copy(z.copy(ins[i]).lerp(C, w)); });
      const hit = smooth(.9, 1.02, u) * (1 - smooth(1.15, 1.9, u)), f = fire ? hit : hit * .16; soma.scale.setScalar(1 + .09 * f * Math.cos((u - 1) * 14)); flash.material.opacity = fire ? hit * .75 : 0;
      const w = (u - 1.05) / .45; beads[3].visible = fire && w > 0 && w < 1; if (beads[3].visible) beads[3].position.copy(z.copy(C).lerp(out, w)); const l = fire ? smooth(1.48, 1.6, u) * (1 - smooth(1.95, 2.4, u)) : 0; bulb.material.emissiveIntensity = l * .9; halo.material.opacity = l * .95;
      K.cue(t, P, [[.12, 'tick', .4], ...(fire ? [[1.0, 'thud', .5], [1.5, 'chime', .7]] : [])]);
    };
  } });

STAGE('turing', {
  sky: ['#c6d8e2', '#d9e5ea', '#e6ebeb', '#eee9e1'], year: '#f3f8fa', env: ['#ffffff', '#d6e3e9', '#d8d2c6', '#ffd9a8', .2], hemi: ['#f2f8fb', '#d8d2c8', .42], sun: ['#fff0da', 1.15, [-4.5, 7, 6.5], 7, 14],
  cam: { p: [-1.5, 2.9, 12.4], at: [.15, 1.6, 0], fov: 28, w: 5.6, h: 4.6, ox: .1 }, lens: .034, still: 4,
  build(K) {
    const { smooth, back } = K, door = K.mat('#17566b', { r: .3, coat: .8, cr: .15 }), frame = K.mat('#f6f2ea', { r: .4, coat: .4, cr: .3 }), brass = K.brass(), warm = K.flat('#ffd58a'), parts = [];
    K.floor('#e9e6df', { r: .35, mat: { coat: .6, cr: .25 }, s: 24 });
    const notes = [['I had toast for breakfast.', 'I had toast for breakfast.'], ['34957 + 70764 = 105621', 'That sum? Give me a minute.'], ['Are you a machine?', 'Are you?']];
    const sides = [-1.85, 1.75].map((x, i) => {
      const g = K.group(x, 0, -.6); g.rotation.y = i ? -.16 : .16;
      K.add(K.rbox(1.62, 3.44, .13, .02), door, 0, 1.79, 0, g); for (const [y, h] of [[2.62, 1.12], [1.2, 1.35]]) for (const px of [-.37, .37]) { K.add(K.rbox(.56, h, .06, .03), K.mat('#1f6a82', { r: .3, coat: .8, cr: .15 }), px, y, .06, g); }
      K.add(K.rbox(.17, 3.62, .3, .03), frame, -.93, 1.81, 0, g); K.add(K.rbox(.17, 3.62, .3, .03), frame, .93, 1.81, 0, g); K.add(K.rbox(2.1, .2, .34, .03), frame, 0, 3.66, 0, g);
      K.add(K.ball(.085, 24), brass, .62, 1.72, .18, g); K.add(K.cyl(.05, .05, .1, 20), brass, .62, 1.72, .1, g).rotation.x = Math.PI / 2;
      const plate = K.card(.62, .62, (c, w, h) => { c.fillStyle = '#c8963c'; c.fillRect(0, 0, w, h); c.fillStyle = '#06222e'; c.font = K.font(h * .74, 800, 112); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(i ? 'B' : 'A', w / 2, h * .55); }, { p: g, at: [0, 2.72, .14], mat: { r: .3, m: .5 } });
      const slit = K.add(K.plane(1.6, .07), warm, 0, .04, .07, g); slit.castShadow = false; K.glow('#ffc870', 2.6, { p: g, at: [0, .1, .3], op: .55 }).scale.y = .7;
      const cards = notes.map(n => { const c = K.card(1.72, .74, (c, w, h) => { c.fillStyle = '#fffdf6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ff2e7e'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, h * .16); c.lineTo(w, h * .16); c.stroke(); c.fillStyle = '#06222e'; c.textAlign = 'center'; c.textBaseline = 'middle'; const t = n[i], two = t.length > 17 && !/\d{5}/.test(t), words = t.split(' '), m = Math.ceil(words.length / 2); c.font = K.font(h * (two ? .27 : .29), 800); if (two) { c.fillText(words.slice(0, m).join(' '), w / 2, h * .42, w - 20); c.fillText(words.slice(m).join(' '), w / 2, h * .73, w - 20); } else c.fillText(t, w / 2, h * .58, w - 24); }, { p: g, res: 230 }); c.userData.nograin = 1; return c; });
      return { g, cards }; });
    // the judge, seen from behind
    const stool = K.mat('#b67f3f', { r: .5, coat: .3 }); K.add(K.cyl(.36, .36, .09), stool, -.2, .62, 3.2); for (const a of [.6, 2.2, 3.8, 5.4]) K.rod([-.2 + Math.cos(a) * .26, .6, 3.2 + Math.sin(a) * .26], [-.2 + Math.cos(a) * .36, 0, 3.2 + Math.sin(a) * .36], .035, stool);
    const judge = K.person('#ff2e7e', { x: -.2, y: .66, z: 3.2, s: .92 }), P = 6.4;
    return t => {
      const k = Math.floor(t / P) % notes.length, u = t % P;
      sides.forEach(({ cards }, i) => cards.forEach((c, n) => { c.visible = n === k; if (n !== k) return; const d = .5 + i * .9, a = smooth(d, d + .8, u), b = smooth(d + .7, d + 1.5, u), out = smooth(5.5, 6.2, u); c.position.set(0, .03 + b * .74 - out * .6, .1 + a * 1.0 + b * .5 + out * .4); c.rotation.x = -Math.PI / 2 + b * 1.32 - out * 1.2; c.scale.setScalar(Math.max(.001, 1 - out * .6) * (a > 0 ? 1 : .001)); }));
      const w = u < 2.2 ? smooth(.8, 1.3, u) * .42 : .42 - .84 * smooth(2.3, 2.9, u) + .84 * .5 * smooth(4.2, 5, u); judge.rotation.y = w * .9;
      K.cue(t, P, [[.55, 'paper', .6], [1.45, 'paper', .6]]);
    };
  } });

STAGE('dartmouth', {
  sky: ['#a9d3ea', '#c9e5f1', '#e3f0ec', '#dcebcf'], year: '#f4fbff', env: ['#ffffff', '#cfe6f0', '#9fbf7a', '#fff0c8', .19], hemi: ['#e6f5ff', '#b6cf8e', .45], sun: ['#fff3d2', 1.45, [-6, 7, 4], 9, 9],
  cam: { p: [1.8, 4.6, 12.2], at: [.25, 1.75, 0], fov: 29, w: 6.2, h: 4.8, ox: .08 }, lens: .035, still: 3,
  sunAt: t => { const a = 2.5 - (t % 12) / 12 * 3.6; return [Math.cos(a) * 8.5, 4 + 3.4 * Math.sin(Math.min(Math.PI, Math.max(0, (t % 12) / 12 * Math.PI))), 5.4]; },
  build(K) {
    const { smooth } = K, r = K.rng(8), grass = K.canvas(512, 512, (x, W, H) => { const q = K.rng(3); x.fillStyle = '#86b058'; x.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { x.fillStyle = q() < .5 ? '#7dab52' : '#a5cd78'; x.globalAlpha = .5; x.fillRect(q() * W, q() * H, 1.5, 3 + q() * 5); } x.globalAlpha = 1; }, { type: false, repeat: [9, 9] });
    K.floor('#ffffff', { map: grass, r: .95, s: 22, a: .3, b: .95 });
    // tufts
    const tuft = K.inst(new THREE.ConeGeometry(.028, .26, 4), K.mat('#8dbb5e', { r: .9 }), 420); tuft.userData.nograin = 1; for (let i = 0; i < 420; i++) { const a = r() * 6.3, d = 2.7 + r() * r() * 8; tuft.put(i, Math.cos(a) * d, .1, Math.sin(a) * d, r() * .5 - .25, r() * 3, r() * .5 - .25, 1, .6 + r() * .9, 1); }
    const wood = K.mat('#ffffff', { map: K.wood(), r: .5, coat: .3, cr: .3 }), leg = K.mat('#a06c34', { r: .6 }); K.add(K.cyl(1.55, 1.55, .1, 64), wood, 0, .95, 0); K.add(K.cyl(.12, .2, .95), leg, 0, .47, 0); K.add(K.cyl(.6, .66, .08), leg, 0, .04, 0);
    const cols = ['#3f7f95', '#ff2e7e', '#f6f2ea', '#0a5cff', '#e89a00', '#17566b', '#e4002b', '#c9dfe7', '#ffb02e', '#06222e'], people = cols.map((c, i) => { const a = i / 10 * Math.PI * 2 + .3, p = K.person(c, { x: Math.cos(a) * 2.32, z: Math.sin(a) * 2.32, s: .98 }); p.rotation.y = -a - Math.PI / 2; p.a = a; return p; });
    for (let i = 0; i < 9; i++) { const a = i * .7 + .2, d = .5 + (i % 3) * .3, p = K.add(K.box(.3, .006, .4), K.mat('#fffdf6', { r: .8 }), Math.cos(a) * d, 1.006 + i * .002, Math.sin(a) * d); p.rotation.y = r() * 3; }
    K.turned([[0, 0], [.13, 0], [.15, .1], [.12, .26], [.07, .34], [.08, .4], [.1, .42]], K.mat('#dff1f7', { glass: .35, side: THREE.DoubleSide }), .1, 1.0, .15);
    // the idea: a bulb that hangs in the air above them
    const B = K.group(0, 3.35, 0), glass = K.turned([[.0, .62], [.2, .58], [.42, .38], [.5, .1], [.4, -.18], [.24, -.42], [.2, -.56]], K.mat('#fff3c4', { glass: .28, side: THREE.DoubleSide }), 0, 0, 0, B), hot = K.mat('#ffcf5c', { own: true, em: '#ffb02e', ei: 1, r: .4 });
    K.add(K.cyl(.21, .19, .26), K.brass(), 0, -.68, 0, B); K.add(K.cyl(.1, .06, .1), K.dark(), 0, -.86, 0, B); K.add(K.tube([[-.12, -.5, 0], [-.16, 0, 0], [-.07, .16, 0], [0, .02, 0], [.07, .16, 0], [.16, 0, 0], [.12, -.5, 0]], .017, 60, 6), hot, 0, 0, 0, B); glass.renderOrder = 3;
    const halo = K.glow('#ffd36b', 4.6, { p: B, op: .8 });
    // a tree at the edge of the lawn
    const T = K.group(-5.2, 0, -4.6), bark = K.mat('#8a6238', { r: .9 }); K.add(K.cyl(.2, .34, 2.6, 16), bark, 0, 1.3, 0, T); const leaf = K.mat('#6fa548', { r: .8 }), leaf2 = K.mat('#86bb5a', { r: .8 }); for (let i = 0; i < 16; i++) { const a = r() * 6.3, d = r() * 1.3; K.add(K.ball(1, 20), i & 1 ? leaf : leaf2, Math.cos(a) * d, 3.1 + r() * 1.5, Math.sin(a) * d, T).scale.setScalar(.6 + r() * .5); }
    K.drift(60, { box: [12, 5, 8], at: [0, .2, 0], size: .05, v: -.08, sway: .5, c: '#fff7d8', op: .8 });
    return t => { const fl = .55 + .45 * Math.sin(t * 2.1) * Math.sin(t * .9 + 1) + (Math.sin(t * 19) > .93 ? -.4 : 0); hot.emissiveIntensity = .5 + fl; halo.material.opacity = Math.max(.12, .35 + fl * .45); B.position.y = 3.35 + Math.sin(t * .9) * .08; B.rotation.y = t * .3;
      people.forEach((p, i) => { const s = Math.max(0, Math.sin(t * 1.3 + i * 2.4)) ** 6; p.position.y = s * .07; p.head.rotation.x = 0; p.rotation.z = Math.sin(t * .8 + i) * .035; p.scale.y = .98 + s * .03; }); K.cue(t, 12, [[.4, 'birds', .4], [6.2, 'birds', .3]]); };
  } });

STAGE('perceptron', {
  sky: ['#bcd4fb', '#d3e2fb', '#e8eefa', '#f3f3f4'], year: '#f5f9ff', env: ['#ffffff', '#d5e2f7', '#dfe3ea', '#ffe9c4', .2], hemi: ['#ffffff', '#cfd9ea', .42], sun: ['#fff0d8', 1.35, [-5, 8, 3.5], 7, 13],
  cam: { p: [-3.0, 6.0, 9.6], at: [.4, .35, .1], fov: 28, w: 7.4, h: 4.6, ox: .09, oy: -.05 }, lens: .035, still: 11,
  build(K) {
    const { smooth, lerp } = K; K.floor('#d7e2f6', { y: -.62, r: .7, s: 13, a: .2 });
    K.add(K.rbox(6.6, .5, 4.7, .12, 3), K.mat('#ffffff', { map: K.wood('#e3b87c', '#bd8646'), r: .42, coat: .5, cr: .2 }), 0, -.26, 0); const felt = K.add(K.rbox(6.1, .06, 4.2, .03), K.mat('#fbf8f1', { map: K.speck('#fbf8f1', '#7a6a4a', .06), r: .95 }), 0, 0, 0); felt.castShadow = false;
    const brass = K.brass(); for (const [w, d, x, z] of [[6.3, .1, 0, 2.15], [6.3, .1, 0, -2.15], [.1, 4.2, 3.1, 0], [.1, 4.2, -3.1, 0]]) K.add(K.rbox(w, .22, d, .03), brass, x, .09, z);
    const pts = [[-2.4, -1.2, 0], [-1.6, -1.6, 0], [-2.1, .2, 0], [-1.2, -.5, 0], [-2.5, 1.3, 0], [-.5, -1.5, 0], [-1.35, .75, 0], [.35, -1.7, 0], [2.4, 1.2, 1], [1.5, 1.6, 1], [2.2, -.2, 1], [1.2, .5, 1], [2.5, -1.3, 1], [.5, 1.6, 1], [1.45, -.75, 1], [-.35, 1.75, 1]];
    const red = K.mat('#e4002b', { r: .12, coat: 1, cr: .04 }), blue = K.mat('#0a5cff', { r: .12, coat: 1, cr: .04 }), balls = pts.map(([x, z, c]) => K.add(K.ball(.25, 40), c ? blue : red, x, .28, z)), ring = K.add(K.torus(.42, .035, 48), K.mat('#ff2e7e', { r: .4, em: '#ff2e7e', ei: .5 }), 0, .06, 0); ring.rotation.x = Math.PI / 2; ring.userData.nograin = 1; ring.castShadow = false;
    // the real learning rule, run in advance: every mistake moves the line
    const steps = []; let w = [-.25, 1, .35]; steps.push([...w, -1]); for (let e = 0; e < 60; e++) { let bad = -1; for (let i = 0; i < pts.length; i++) { const j = (i * 5 + e * 3) % pts.length, [x, z, c] = pts[j]; if ((w[0] * x + w[1] * z + w[2]) * (c ? 1 : -1) <= .28 * Math.hypot(w[0], w[1])) { bad = j; break; } } if (bad < 0) break; const [x, z, c] = pts[bad], s = (c ? 1 : -1) * .17; w = [w[0] + s * x, w[1] + s * z, w[2] + s * .5]; steps.push([...w, bad]); }
    while (steps.length > 11) steps.splice(1 + Math.floor((steps.length - 2) * .4), 1);
    const bar = K.group(0, .2, 0), rod = K.add(K.cyl(.055, .055, 6.2, 20), brass, 0, 0, 0, bar); rod.rotation.z = Math.PI / 2; for (const s of [-1, 1]) K.add(K.ball(.12, 24), brass, 3.1 * s, 0, 0, bar);
    const pose = s => { const l = Math.hypot(s[0], s[1]); return { a: Math.atan2(-s[0], s[1]), d: -s[2] / l, n: [s[0] / l, s[1] / l] }; }, S0 = steps.map(pose), D = 1.05, P = steps.length * D + 4.5; for (let i = 1; i < S0.length; i++) while (S0[i].a - S0[i - 1].a > Math.PI) S0[i].a -= 2 * Math.PI; 
    return t0 => { const t = t0 % P, k = Math.min(steps.length - 1, Math.floor(t / D)), n = Math.min(steps.length - 1, k + 1), e = K.back((t / D - k - .45) / .5) * (k < steps.length - 1 ? 1 : 0), A = S0[k], B = S0[n], q = Math.max(0, e), a = lerp(A.a, B.a, q), d = lerp(A.d, B.d, q), nx = -Math.sin(a), nz = Math.cos(a);
      bar.position.set(nx * d, .2, nz * d); bar.rotation.y = -a; const m = steps[n][3], on = k < steps.length - 1 && t / D - k > .08; ring.visible = on; if (on) ring.position.set(pts[m][0], .06, pts[m][1]); ring.scale.setScalar(1 + .12 * Math.sin(t * 16));
      const done = t - (steps.length - 1) * D; balls.forEach((b, i) => { b.position.y = .28 + (i === m && on ? Math.abs(Math.sin((t / D - k) * 9)) * .22 * (1 - (t / D - k)) : 0) + (done > .5 ? Math.max(0, Math.sin((done - .5) * 5 - i * .35)) * .3 * (done - .5 < 1.25 + i * .07 && (done - .5) * 5 > i * .35 ? 1 : 0) : 0); });
      K.cue(t0, P, [...steps.slice(1).map((_, i) => [i * D + .5, 'tick', .5]), [(steps.length - 1) * D + .55, 'chime', .7]]); };
  } });

STAGE('eliza', {
  sky: ['#b5cffa', '#cddffb', '#e4ecfa', '#f4f1ea'], year: '#f2f7ff', env: ['#ffffff', '#d5e2f7', '#e6dfd2', '#ffd9a0', .2], hemi: ['#ffffff', '#d9d4ca', .42], sun: ['#ffeccb', 1.3, [-5, 6.5, 6], 6, 13],
  cam: { p: [-2.9, 2.9, 9.6], at: [.4, 2.05, -.2], fov: 28, w: 4.6, h: 4.8, ox: .12 }, lens: .05, still: 17, stay: 13,
  build(K) {
    const { smooth } = K, body = K.mat('#2f6df0', { r: .3, coat: .8, cr: .2 }), dark = K.dark(), brass = K.brass(), key = K.mat('#f7f1e3', { r: .35, coat: .6, cr: .2 });
    K.floor('#ffffff', { map: K.wood('#e6c390', '#c79a5c', [5, 5]), r: .6, s: 20, a: .25 });
    K.add(K.rbox(4.1, .75, 2.2, .18, 3), body, 0, .42, .5); K.add(K.rbox(4.1, .95, 1.0, .2, 3), body, 0, 1.0, -.35); K.add(K.rbox(3.7, .1, 1.1, .05), dark, 0, .81, 1.0).rotation.x = .16;
    const roll = K.add(K.cyl(.2, .2, 3.9, 32), dark, 0, 1.52, -.28); roll.rotation.z = Math.PI / 2; for (const s of [-1, 1]) { const k = K.add(K.cyl(.24, .24, .2, 24), brass, 2.05 * s, 1.52, -.28); k.rotation.z = Math.PI / 2; }
    const keys = [], K0 = K.cyl(.125, .135, .1, 24); for (let r = 0; r < 4; r++) for (let i = 0; i < 11 - (r === 3 ? 1 : 0); i++) { const q = K.add(K0, key, -1.55 + i * .31 + r * .07, .93 - r * .055, .58 + r * .29); q.y0 = q.position.y; keys.push(q); }
    const head = K.add(K.rbox(.34, .26, .3, .05), brass, 0, 1.62, .02), LINES = [['u', 'Men are all alike.'], ['m', 'IN WHAT WAY'], ['u', 'They’re always bugging us', ''], ['u', 'about something or other.'], ['m', 'CAN YOU THINK OF A SPECIFIC', ''], ['m', 'EXAMPLE'], ['u', 'Well, *my boyfriend made', ''], ['u', '*me come here.'], ['m', '*YOUR *BOYFRIEND *MADE *YOU', ''], ['m', '*COME *HERE']];
    const plain = LINES.map(l => l[1].replace(/\*/g, '')), pre = [0]; const CH = .062, GAP = .5; plain.forEach((s, i) => pre.push(pre[i] + s.length * CH + (LINES[i][2] === '' ? .1 : GAP))); const P = pre[pre.length - 1] + 5; let shown = -1, now = [0, 0];
    const PW = 3.3, PH = 3.5, LH = 118, paper = K.card(PW, PH, (x, w, h, L0 = 0, C0 = 0) => { x.fillStyle = '#fffdf7'; x.fillRect(0, 0, w, h); x.fillStyle = '#dbe6f5'; for (let y = h - 60 - LH * .82; y > -LH; y -= LH * 2) x.fillRect(0, y - LH * .3, w, LH); x.fillStyle = '#c9d6e6'; for (let y = 20; y < h; y += 50) { x.beginPath(); x.arc(22, y, 8, 0, 7); x.arc(w - 22, y, 8, 0, 7); x.fill(); }
      x.textBaseline = 'middle'; for (let i = 0; i <= L0 && i < LINES.length; i++) { const y = h - 80 - (L0 - i) * LH; if (y < -40) continue; const me = LINES[i][0] === 'u', n = i === L0 ? C0 : 99; x.font = K.font(58, me ? 600 : 800); let px = 58, c = 0; for (const word of LINES[i][1].split(/(?<= )/)) { const hot = word[0] === '*', s = word.replace('*', ''), part = s.slice(0, Math.max(0, n - c)); c += s.length; const W = x.measureText(part).width; if (hot && !me && part.trim()) { x.fillStyle = '#ff2e7e'; x.fillRect(px - 6, y - 36, x.measureText(part.trimEnd()).width + 12, 72); x.fillStyle = '#fff'; } else x.fillStyle = me ? '#46626c' : '#06222e'; x.fillText(part, px, y); px += W; } } }, { res: 300, curl: 0 });
    { const g = new THREE.PlaneGeometry(PW, PH, 4, 40), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = (p.getY(i) + PH / 2) / PH, b = Math.max(0, v - .55); p.setY(i, v * PH - b * b * 1.6); p.setZ(i, -.25 * v + .16 * Math.sin(v * 3) - b * b * 3.6); } g.computeVertexNormals(); paper.geometry = g; paper.position.set(0, 1.62, -.16); }
    return t0 => { const t = (t0 + .3) % P; let i = 0; while (i < plain.length - 1 && t >= pre[i + 1]) i++; const c = Math.min(plain[i].length, Math.floor((t - pre[i]) / CH)), id = i * 100 + c; if (id !== shown) { if (c < plain[i].length || shown < 0) { const k = keys[(id * 7) % keys.length]; k.hit = 1; } shown = id; paper.redraw(i, c); }
      keys.forEach(k => { if (k.hit > 0) { k.hit = Math.max(0, k.hit - .16); k.position.y = k.y0 - .07 * k.hit; } }); head.position.x = -1.35 + Math.min(1, c / 27) * 2.7; if (i !== now[0]) { now = [i, t]; } paper.position.y = 1.62 - .12 * (1 - smooth(0, .14, t - now[1])); if (window.SND && SND.on && c < plain[i].length && id !== keys.last) { keys.last = id; SND.play('key', .35); } };
  } });

STAGE('xor', {
  sky: ['#b3bfe6', '#cbd2ec', '#e2e2ee', '#efe6e6'], year: '#f2f3fc', env: ['#ffffff', '#d3d8ec', '#dcd6da', '#ffc9b0', .2], hemi: ['#eef0ff', '#d9ccd0', .4], sun: ['#ffd9bd', 1.4, [-7, 5, 1.5], 7.5, 14],
  cam: { p: [3.2, 4.7, 11.2], at: [.35, .95, 0], fov: 28, w: 6.2, h: 4.4, ox: .09 }, lens: .04, still: 1.2,
  build(K) {
    const { smooth, V3 } = K; K.floor('#e6e3ea', { r: .75, y: -.3 }); K.add(K.cyl(3.0, 3.1, .3, 96), K.mat('#f7f5f4', { r: .45, coat: .4, cr: .3 }), 0, -.15, 0);
    const cols = ['#e4002b', '#0a5cff'], P = [[-1.35, -1.35, 0], [1.35, 1.35, 0], [1.35, -1.35, 1], [-1.35, 1.35, 1]], H = K.group(0, .012, 0), OFF = 1.05, RD = 2.86, th = Math.acos(OFF / RD);   // two tinted parts of the table turn with the pane
    const seg = (a, b) => { const q = new THREE.Shape(); q.absarc(0, 0, RD, a, b, false); return new THREE.ShapeGeometry(q, 40).rotateX(-Math.PI / 2); }, tint = [seg(-Math.PI / 2 - th, -Math.PI / 2 + th), seg(-Math.PI / 2 + th, Math.PI * 1.5 - th)].map((g, i) => { const m = K.mat(cols[i], { r: .7, own: true, op: .3, soft: true }), o = K.add(g, m, 0, i * .002, 0, H); o.castShadow = false; return m; });
    const balls = P.map(([x, z, c]) => { const m = K.mat(cols[c], { r: .16, coat: 1, own: true }), b = K.add(K.ball(.72, 64), m, x, .72, z); const cross = K.group(x, 1.95, z); for (const a of [1, -1]) K.add(K.rbox(.62, .14, .14, .05), K.mat('#ff2e7e', { r: .3, em: '#ff2e7e', ei: .35 }), 0, 0, 0, cross).rotation.z = a * Math.PI / 4; cross.traverse(q => { q.userData.nograin = 1; }); b.cross = cross; b.wrong = 0; return b; });
    const G = K.group(), pane = K.add(K.rbox(5.7, 2.2, .07, .02), K.mat('#cfeef8', { glass: .2 }), 0, 1.12, 0, G), brass = K.brass(); pane.castShadow = false; pane.renderOrder = 4; K.add(K.rbox(5.8, .1, .16, .03), brass, 0, .06, 0, G); K.add(K.rbox(5.8, .07, .1, .02), brass, 0, 2.24, 0, G); for (const s of [-1, 1]) { K.add(K.rbox(.09, 2.2, .1, .02), brass, 2.87 * s, 1.14, 0, G); K.add(K.ball(.12, 20), brass, 2.87 * s, 2.32, 0, G); }
    K.drift(70, { box: [12, 6, 9], at: [0, 0, 0], size: .07, v: .32, sway: .4, op: .85 });
    const spots = [2, 0, 3, 1].map(i => ({ i, a: Math.atan2(P[i][0], P[i][1]) })), D = 3.1; for (let k = 1; k < 4; k++) while (spots[k].a < spots[k - 1].a) spots[k].a += Math.PI * 2;
    G.children.forEach(o => { o.position.z += OFF; });
    return t => { const k = Math.floor(t / D), u = t / D - k, m = smooth(.62, 1, u), A = spots[k % 4], turn = Math.floor(k / 4) * Math.PI * 2, B = spots[(k + 1) % 4], b = B.a + (k % 4 === 3 ? Math.PI * 2 : 0); G.rotation.y = H.rotation.y = K.lerp(A.a, b, m) + turn; const c = P[A.i][2], near = u > .8 ? P[B.i][2] : c; tint[0].color.copy(K.L(cols[near])); tint[1].color.copy(K.L(cols[1 - near]));
      // the sphere that is cut off matches its side only if the far one of the same colour does not: one is always wrong
      balls.forEach((o, i) => { const bad = i !== A.i && P[i][2] === c, w = bad ? smooth(.1, .2, u) * (1 - smooth(.56, .64, u)) : 0; o.cross.scale.setScalar(Math.max(.001, K.back(w))); o.cross.position.y = 1.95 + Math.sin(t * 3 + i) * .05; o.position.y = .72 + (bad ? Math.abs(Math.sin(u * 22)) * .16 * w * (1 - u) : 0); o.material.color.copy(K.L(cols[P[i][2]])).lerp(K.L('#a7a3ad'), w * .45); });
      const g2 = smooth(.0, .3, u) * (1 - smooth(.55, .68, u)); tint[0].opacity = tint[1].opacity = .12 + .4 * g2; K.cue(t, D, [[.4, 'buzz', .5], [2.0, 'slide', .4]]); };
  } });
