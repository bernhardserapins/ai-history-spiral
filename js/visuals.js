// One small 3D scene per milestone. Each builder returns { g: THREE.Group, tick(t) }.
// Scenes are about 5 units wide, stand on y = 0 and face +z (towards the camera).
(function () {
  const T = THREE;
  const INK = '#06222e', PAPER = '#ffffff', PALE = '#b7cad1', HOT = '#ff2e7e', BLUE = '#0a5cff', AMBER = '#e89a00';
  const mat = (c, o = {}) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .05 }, o));
  const box = (w, h, d, c, o) => new T.Mesh(new T.BoxGeometry(w, h, d), mat(c, o));
  const ball = (r, c, o) => new T.Mesh(new T.SphereGeometry(r, 20, 14), mat(c, o));
  const cyl = (r, h, c, o, s = 24) => new T.Mesh(new T.CylinderGeometry(r, r, h, s), mat(c, o));
  const at = (o, x, y, z = 0) => (o.position.set(x, y, z), o);
  const ease = x => x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x);
  const frac = x => x - Math.floor(x);
  const UP = new T.Vector3(0, 1, 0);
  // a rod between two points
  function rod(a, b, r, c, o) {
    const m = cyl(r, 1, c, o, 8); place(m, a, b); return m;
  }
  function place(m, a, b) {
    const d = new T.Vector3().subVectors(b, a);
    m.scale.set(1, Math.max(d.length(), 1e-4), 1);
    m.position.copy(a).addScaledVector(d, .5);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
  }
  const V = (x, y, z = 0) => new T.Vector3(x, y, z);
  // flat text card, drawn on a canvas
  function label(text, { w = 2, h = .5, fg = INK, bg = null, size = .7, weight = 700, align = 'center' } = {}) {
    const cv = document.createElement('canvas'), px = 256;
    cv.width = Math.round(w * px); cv.height = Math.round(h * px);
    const x = cv.getContext('2d');
    if (bg) { x.fillStyle = bg; roundRect(x, 0, 0, cv.width, cv.height, 28); x.fill(); }
    x.fillStyle = fg; x.font = `${weight} ${Math.round(cv.height * size)}px Archivo, "Helvetica Neue", Arial, sans-serif`;
    x.textAlign = align; x.textBaseline = 'middle';
    x.fillText(text, align === 'center' ? cv.width / 2 : 24, cv.height / 2 + 2);
    const tx = new T.CanvasTexture(cv); tx.anisotropy = 4;
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
  }
  function roundRect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
  function board(w, h, y, c = PAPER) { return at(box(w, h, .08, c), 0, y, -.1); }
  // A gentle lift only: light already brings a face up to its palette colour, and adding much more
  // clips the strongest channel and shifts the hue (hot pink turns magenta).
  function glow(m, on, c) { m.material.emissive.set(c || m.material.color); m.material.emissiveIntensity = on * .3; }
  function snow(g, n, w, h) {
    const p = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - .5) * w; p[i * 3 + 1] = Math.random() * h; p[i * 3 + 2] = (Math.random() - .5) * 2; }
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(p, 3));
    const pts = new T.Points(geo, new T.PointsMaterial({ color: '#8fb0bd', size: .09 }));
    g.add(pts);
    return dt => { for (let i = 0; i < n; i++) { let y = p[i * 3 + 1] - dt * .8; if (y < 0) y += h; p[i * 3 + 1] = y; p[i * 3] += Math.sin(y * 3 + i) * .003; } geo.attributes.position.needsUpdate = true; };
  }
  // a simple landscape picture, used by several scenes
  function paintScene(x, w, h) {
    const sky = x.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, '#7cc6e6'); sky.addColorStop(1, '#dff1f7');
    x.fillStyle = sky; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffb400'; x.beginPath(); x.arc(w * .72, h * .32, h * .13, 0, 7); x.fill();
    x.fillStyle = '#3f7f95'; x.beginPath(); x.moveTo(0, h * .75); x.quadraticCurveTo(w * .3, h * .45, w * .6, h * .72); x.lineTo(w, h * .6); x.lineTo(w, h); x.lineTo(0, h); x.fill();
    x.fillStyle = '#06222e'; x.beginPath(); x.moveTo(0, h * .88); x.quadraticCurveTo(w * .5, h * .68, w, h * .85); x.lineTo(w, h); x.lineTo(0, h); x.fill();
  }
  function picture(w, h, noise = 0) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = Math.round(256 * h / w);
    const x = cv.getContext('2d'), tx = new T.CanvasTexture(cv);
    const draw = n => {
      paintScene(x, cv.width, cv.height);
      if (n > 0) {
        const img = x.getImageData(0, 0, cv.width, cv.height), d = img.data;
        for (let i = 0; i < d.length; i += 4) { const r = Math.random() * 255; d[i] += (r - d[i]) * n; d[i + 1] += (r - d[i + 1]) * n; d[i + 2] += (r - d[i + 2]) * n; }
        x.putImageData(img, 0, 0);
      }
      tx.needsUpdate = true;
    };
    draw(noise);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx }));
    m.userData.draw = draw; return m;
  }

  const B = {};

  B.neuron = c => {
    const g = new T.Group(), soma = at(ball(.6, c), .6, 1.9), ins = [], pulse = ball(.13, HOT);
    const pat = [[1, 0, 0], [1, 1, 0], [0, 0, 1], [0, 1, 1], [1, 1, 1], [0, 1, 0]];
    [2.9, 1.9, .9].forEach((y, i) => { const s = at(ball(.24, PALE), -2, y); ins.push(s); g.add(s, rod(V(-2, y), V(.6, 1.9), .045, INK)); });
    g.add(soma, rod(V(.6, 1.9), V(2.4, 1.9), .07, INK), at(ball(.18, INK), 2.4, 1.9), pulse);
    const th = at(label('fires at 2 or more', { w: 2.4, h: .32, fg: INK }), .6, .9, .1); g.add(th);
    return { g, tick(t) {
      const k = Math.floor(t / 1.1) % pat.length, p = pat[k], n = p[0] + p[1] + p[2];
      ins.forEach((s, i) => { s.material.color.set(p[i] ? c : PALE); glow(s, p[i] ? .5 : 0); });
      glow(soma, n >= 2 ? .9 : 0, HOT); soma.material.color.set(n >= 2 ? HOT : c);
      const f = frac(t / 1.1); pulse.visible = n >= 2; pulse.position.set(.6 + f * 1.8, 1.9, 0);
    } };
  };

  B.turing = c => {
    const g = new T.Group();
    const term = (x, z, s, txt, col) => {
      const t = new T.Group(); t.add(at(box(1.1 * s, .8 * s, .7 * s, INK), 0, .4 * s), at(box(.9 * s, .6 * s, .02, col), 0, .45 * s, .36 * s));
      if (txt) t.add(at(label(txt, { w: .8 * s, h: .5 * s, fg: PAPER }), 0, .45 * s, .38 * s));
      t.position.set(x, .1, z); g.add(t); return t;
    };
    term(-1.6, -.6, 1.2, 'A', c); term(1.6, -.6, 1.2, 'B', c); term(0, 1.2, .9, '', PAPER);
    g.add(at(box(.08, 1.8, 1.8, PALE), 0, 1, -.6));
    const q = at(label('?', { w: .8, h: .8, fg: HOT, size: .9 }), 0, 2.2, 1.2); g.add(q);
    const msg = ball(.1, HOT); g.add(msg);
    return { g, tick(t) {
      q.position.y = 2.1 + Math.sin(t * 2) * .12;
      const k = Math.floor(t / 1.4) % 2, f = frac(t / 1.4), x = k ? 1.6 : -1.6, b = f < .5 ? f * 2 : 2 - f * 2;
      msg.position.set(x * b, 1 + Math.sin(b * Math.PI) * .8, 1.2 - 1.8 * b);
    } };
  };

  B.dartmouth = c => {
    const g = new T.Group(), heads = [], lines = [];
    g.add(at(cyl(1.3, .12, PAPER), 0, .9), at(cyl(.12, .9, INK), 0, .45));
    const bulb = at(ball(.42, AMBER), 0, 3), bulbCol = new T.Color(AMBER); g.add(bulb);
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * Math.PI * 2, x = Math.cos(a) * 1.9, z = Math.sin(a) * 1.3;
      g.add(at(cyl(.2, .9, c), x, .45, z)); const h = at(ball(.2, c), x, 1.08, z); heads.push(h); g.add(h);
      const l = rod(V(x, 1.2, z), V(0, 2.75), .02, AMBER, { transparent: true, opacity: 0 }); lines.push(l); g.add(l);
    }
    return { g, tick(t) {
      const n = Math.floor(t * 2.2) % 14;
      lines.forEach((l, i) => l.material.opacity = i < n ? .7 : 0);
      const s = .7 + Math.min(n, 10) / 10 * .6; bulb.scale.setScalar(s); glow(bulb, Math.min(n, 10) / 10 * .9, bulbCol);
    } };
  };

  function dots(g, pts, y0) {
    return pts.map(([x, y, k]) => { const d = at(ball(.14, k ? HOT : BLUE), x, y0 + y, .05); g.add(d); return { d, x, y, k }; });
  }
  B.perceptron = c => {
    const g = new T.Group(); g.add(board(4.4, 3.2, 1.9));
    const ds = dots(g, [[-1.6, .9, 0], [-1, 1.2, 0], [-1.3, .2, 0], [-.4, .9, 0], [-1.8, -.3, 0], [-.7, .3, 0], [.1, 1.3, 0],
      [1.6, -.9, 1], [1, -1.2, 1], [1.3, -.2, 1], [.4, -.9, 1], [1.8, .3, 1], [.7, -.3, 1], [-.1, -1.2, 1]], 1.9);
    const line = at(box(4.6, .06, .06, INK), 0, 1.9, .1); g.add(line);
    const target = Math.atan2(1, 1.25);
    return { g, tick(t) {
      const f = frac(t / 7), a = target + 1.4 * Math.exp(-f * 6) * Math.cos(f * 22);
      line.rotation.z = a; const nx = -Math.sin(a), ny = Math.cos(a);
      ds.forEach(o => { const side = o.x * nx + o.y * ny > 0 ? 0 : 1, bad = side !== o.k; glow(o.d, bad ? .8 * (Math.sin(t * 12) > 0) : 0, '#ffffff'); o.d.scale.setScalar(bad ? 1.3 : 1); });
    } };
  };

  B.eliza = c => {
    const g = new T.Group(), lines = ['I feel sad today.', 'Why do you feel sad today?', 'My mother worries about me.', 'Tell me more about your family.'];
    const bs = lines.map((s, i) => { const me = i % 2 === 0; const b = label(s, { w: 3.6, h: .52, fg: me ? INK : PAPER, bg: me ? PAPER : c, size: .42, weight: 600 }); b.position.set(me ? -.5 : .5, 3.3 - i * .72, 0); g.add(b); return b; });
    return { g, tick(t) {
      const n = Math.floor(t / 1.3) % 6;
      bs.forEach((b, i) => { const on = i < n; b.material.opacity = on ? 1 : 0; b.position.z = on ? 0 : -.3; });
    } };
  };

  B.xor = c => {
    const g = new T.Group(); g.add(board(4.4, 3.2, 1.9));
    dots(g, [[-1.2, -.9, 0], [1.2, .9, 0], [-1.2, .9, 1], [1.2, -.9, 1]], 1.9).forEach(o => o.d.scale.setScalar(1.8));
    const line = at(box(4.6, .06, .06, INK), 0, 1.9, .1); g.add(line);
    const no = at(label('no single line works', { w: 3, h: .36, fg: HOT }), 0, .1, .2); g.add(no);
    return { g, tick(t) { line.rotation.z = t * .9; line.position.x = Math.sin(t * 1.3) * .6; no.material.opacity = .6 + .4 * Math.sin(t * 3); } };
  };

  B.winter = c => {
    const g = new T.Group(), bars = [], h0 = [2.6, 2.2, 1.9, 1.5, 1.2];
    h0.forEach((h, i) => { const b = at(box(.6, 1, .6, c), -1.6 + i * .8, 0, 0); bars.push(b); g.add(b); });
    g.add(at(label('funding', { w: 1.6, h: .34, fg: INK }), 0, -.1, .5));
    const fall = snow(g, 160, 5, 4); let last = 0;
    return { g, tick(t) {
      const f = ease(frac(t / 6) * 1.6);
      bars.forEach((b, i) => { const h = h0[i] * (1 - .8 * f) + .05; b.scale.y = h; b.position.y = h / 2 + .1; });
      fall(Math.min(.1, Math.max(0, t - last))); last = t;
    } };
  };

  B.expert = c => {
    const g = new T.Group(), nodes = [[0, 3.4], [-1.3, 2.3], [1.3, 2.3], [-2, 1.1], [-.6, 1.1], [.6, 1.1], [2, 1.1]], ms = [];
    const ed = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
    ed.forEach(([a, b]) => g.add(rod(V(...nodes[a]), V(...nodes[b]), .03, INK)));
    nodes.forEach(([x, y], i) => { const m = at(box(i < 3 ? .9 : .7, .42, .3, i < 3 ? PAPER : PALE), x, y); ms.push(m); g.add(m); if (i < 3) g.add(at(label('if…', { w: .8, h: .36, fg: INK, size: .6 }), x, y, .16)); });
    const tok = ball(.14, HOT); g.add(tok); const paths = [[0, 1, 4], [0, 2, 6], [0, 1, 3], [0, 2, 5]];
    return { g, tick(t) {
      const k = Math.floor(t / 3) % 4, p = paths[k], f = frac(t / 3) * 3, s = Math.min(1, Math.floor(f)), u = ease(f - s);
      const a = V(...nodes[p[s]]), b = V(...nodes[p[Math.min(2, s + 1)]]); tok.position.lerpVectors(a, b, f >= 2 ? 1 : u); tok.position.z = .25;
      ms.forEach((m, i) => { m.material.color.set(i === p[2] && f >= 2 ? c : i < 3 ? PAPER : PALE); });
    } };
  };

  B.backprop = c => {
    const g = new T.Group(), L = [3, 4, 4, 2], xs = [-2, -.7, .7, 2], P = L.map((n, l) => Array.from({ length: n }, (_, i) => V(xs[l], 1.9 + (i - (n - 1) / 2) * .8)));
    P.flat().forEach(p => g.add(at(ball(.18, PAPER), p.x, p.y)));
    const E = []; for (let l = 0; l < 3; l++) P[l].forEach(a => P[l + 1].forEach(b => { g.add(rod(a, b, .015, '#9fb6bf')); const s = ball(.07, c); g.add(s); E.push({ l, a, b, s }); }));
    return { g, tick(t) {
      const f = frac(t / 4) * 2, back = f >= 1, q = (back ? f - 1 : f) * 3, k = Math.min(2, Math.floor(q)), u = q - k, layer = back ? 2 - k : k;
      E.forEach(e => { const on = e.l === layer; e.s.visible = on; if (on) { e.s.position.lerpVectors(back ? e.b : e.a, back ? e.a : e.b, u); e.s.material.color.set(back ? HOT : c); } });
    } };
  };

  B.collapse = c => {
    const g = new T.Group(), piv = new T.Group(); piv.position.set(.9, 0, 0); g.add(piv);
    const bl = [0, 1, 2, 3, 4].map(i => { const b = at(box(1, .62, .8, i % 2 ? INK : c), -.9, .31 + i * .64); piv.add(b); b.add(at(box(.7, .05, .01, AMBER), 0, .12, .41)); return b; });
    const fall = snow(g, 120, 5, 4); let last = 0;
    return { g, tick(t) {
      const f = frac(t / 6), u = ease((f - .3) * 3);
      piv.rotation.z = -1.35 * u; bl.forEach((b, i) => { b.position.x = -.9 + u * i * .18; b.rotation.z = u * i * .15; });
      fall(Math.min(.1, Math.max(0, t - last))); last = t;
    } };
  };

  B.lenet = c => {
    const g = new T.Group(), D = ['.####.', '#....#', '.....#', '..###.', '.....#', '#....#', '.####.'];
    D.forEach((r, y) => [...r].forEach((ch, x) => g.add(at(box(.3, .3, .08, ch === '#' ? INK : PAPER), -2.3 + x * .32, 3.2 - y * .32))));
    const win = new T.Group(); [[0, .48], [0, -.48], [-.48, 0], [.48, 0]].forEach(([x, y]) => win.add(at(box(x ? .05 : 1, y ? .05 : 1, .05, HOT), x, y)));
    win.position.z = .1; g.add(win);
    const bars = []; for (let i = 0; i < 10; i++) { const b = at(box(.22, 1, .22, i === 3 ? c : PALE), .9 + i * .24, .1); bars.push(b); g.add(b); }
    g.add(at(label('0 … 9', { w: 1.4, h: .3, fg: INK }), 2, -.25, .2));
    return { g, tick(t) {
      const f = frac(t / 5), s = Math.floor(f * 20), cx = s % 5, cy = Math.floor(s / 5);
      win.position.x = -2.3 + .32 + cx * .32; win.position.y = 3.2 - .32 - cy * .4;
      bars.forEach((b, i) => { const h = i === 3 ? .2 + 1.8 * ease(f * 1.3) : .2 + .25 * Math.abs(Math.sin(i * 7 + f * 3)); b.scale.y = h; b.position.y = h / 2 + .1; });
    } };
  };

  B.chess = c => {
    const g = new T.Group(), bd = new T.Group(); bd.rotation.x = .45; bd.position.y = .6; g.add(bd);
    for (let i = 0; i < 64; i++) { const x = i % 8, z = Math.floor(i / 8); bd.add(at(box(.44, .1, .44, (x + z) % 2 ? INK : PAPER), -1.54 + x * .44, 0, -1.54 + z * .44)); }
    const piece = (col, h, top) => { const p = new T.Group(); p.add(at(cyl(.15, h, col), 0, h / 2 + .05), at(cyl(.19, .08, col), 0, .09)); if (top) p.add(top); return p; };
    const king = piece('#f2f6f7', .9, at(box(.08, .26, .08, '#f2f6f7'), 0, 1.1)); king.add(at(box(.22, .08, .08, '#f2f6f7'), 0, 1.12)); king.position.set(.22, .05, -.22); bd.add(king);
    const q = piece(c, .75, at(ball(.14, c), 0, .9)); q.position.set(-.66, .05, .66); bd.add(q);
    const r = piece(c, .5, at(box(.3, .14, .3, c), 0, .62)); r.position.set(1.1, .05, -1.1); bd.add(r);
    return { g, tick(t) { const f = frac(t / 5); king.rotation.z = -1.45 * ease((f - .35) * 4); king.position.x = .22 + .2 * ease((f - .35) * 4); } };
  };

  B.imagenet = c => {
    const g = new T.Group(), words = ['cat', 'car', 'tree', 'sun', 'boat', 'dog', 'cup'], hues = ['#3f7f95', '#e89a00', '#0a5cff', '#e4002b', '#8fa9b3', '#ff2e7e', '#06222e'];
    const tex = words.map((w, i) => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d');
      x.fillStyle = hues[i]; x.fillRect(0, 0, 128, 128); x.fillStyle = 'rgba(255,255,255,.85)';
      x.beginPath(); [() => x.arc(64, 54, 30, 0, 7), () => x.rect(28, 40, 72, 32), () => { x.moveTo(64, 20); x.lineTo(98, 88); x.lineTo(30, 88); }][i % 3](); x.fill();
      x.font = '700 22px Arial'; x.textAlign = 'center'; x.fillText(w, 64, 116); return new T.CanvasTexture(cv);
    });
    const tiles = []; for (let r = 0; r < 5; r++) for (let k = 0; k < 7; k++) {
      const m = new T.Mesh(new T.PlaneGeometry(.6, .6), new T.MeshBasicMaterial({ map: tex[(r * 3 + k) % 7], side: T.DoubleSide }));
      m.position.set(-1.98 + k * .66, .5 + r * .66, 0); tiles.push(m); g.add(m);
    }
    return { g, tick(t) { const f = frac(t / 6) * 45; tiles.forEach((m, i) => { const u = ease(f - i * .9); m.rotation.y = (1 - u) * Math.PI / 2; m.visible = u > 0.02; }); } };
  };

  B.watson = c => {
    const g = new T.Group(), tiles = [];
    for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) {
      const t = new T.Group(); t.add(box(.78, .52, .08, '#1d3f99'));
      const v = label(String((r + 1) * 200), { w: .7, h: .4, fg: '#ffd257', size: .7 }); v.position.z = .05; t.add(v);
      const a = label('?', { w: .7, h: .4, fg: '#ffffff', size: .8 }); a.position.z = -.05; a.rotation.y = Math.PI; t.add(a);
      t.position.set(-1.7 + k * .85, 3.4 - r * .58, -.2); tiles.push(t); g.add(t);
    }
    const av = at(ball(.38, INK), 0, .7, 1.1), ring = new T.Mesh(new T.TorusGeometry(.6, .03, 8, 48), mat(c)); ring.position.copy(av.position); g.add(av, ring);
    return { g, tick(t) {
      const k = Math.floor(t / 2.5) % 20, f = frac(t / 2.5);
      tiles.forEach((m, i) => { m.rotation.y = i === k ? Math.PI * ease(f * 2.5) : 0; });
      ring.rotation.x = t * 1.5; ring.rotation.y = t; glow(av, .4 + .4 * Math.sin(t * 6), c);
    } };
  };

  B.alexnet = c => {
    const g = new T.Group(), sz = [[1.6, .06], [1.2, .18], [.9, .3], [.6, .42], [.4, .5]];
    sz.forEach(([s, d], i) => { const b = at(box(d, s, s, i ? c : PAPER, { transparent: true, opacity: .9 }), -2.2 + i * .55, 2.2); b.rotation.y = -.5; g.add(b); });
    const vals = [26.2, 27, 29.6, 15.3], bars = vals.map((v, i) => { const b = at(box(.36, 1, .36, i === 3 ? c : PALE), .9 + i * .48, 0); g.add(b); return b; });
    g.add(at(label('26%', { w: .7, h: .3, fg: INK }), .9, 3, .2), at(label('15%', { w: .7, h: .3, fg: c }), 2.34, 2, .2), at(label('error', { w: 1, h: .3, fg: INK }), 1.6, -.2, .3));
    return { g, tick(t) { const f = ease(frac(t / 6) * 2); bars.forEach((b, i) => { const h = vals[i] / 10 * f + .02; b.scale.y = h; b.position.y = h / 2; }); } };
  };

  B.gan = c => {
    const g = new T.Group();
    g.add(at(box(1.1, 1.4, 1, INK), -2, .8), at(label('forger', { w: 1.2, h: .3, fg: PAPER }), -2, 1.2, .52));
    g.add(at(box(1.1, 1.4, 1, c), 2, .8), at(label('critic', { w: 1.2, h: .3, fg: PAPER }), 2, 1.2, .52));
    const pic = picture(1.5, 1.1, 1); g.add(pic); const tick = at(label('looks real', { w: 1.6, h: .34, fg: c }), 2, 2.1, .2); g.add(tick);
    let lastStage = -1;
    return { g, tick(t) {
      const f = frac(t / 8) * 4, stage = Math.floor(f), u = f - stage;
      if (stage !== lastStage) { pic.userData.draw(Math.max(0, .95 - stage * .32)); lastStage = stage; }
      const dir = stage % 2 ? -1 : 1, x = dir * (-1.3 + 2.6 * ease(u));
      pic.position.set(x, 2.3 + Math.sin(u * Math.PI) * .5, .3); tick.material.opacity = stage === 3 && u > .6 ? 1 : 0;
    } };
  };

  B.go = c => {
    const g = new T.Group(), bd = new T.Group(); bd.rotation.x = .5; bd.position.y = .7; g.add(bd);
    bd.add(box(3.6, .14, 3.6, '#e2b56b'));
    for (let i = 0; i < 9; i++) { const p = -1.6 + i * .4; bd.add(at(box(3.2, .01, .02, INK), 0, .075, p), at(box(.02, .01, 3.2, INK), p, .075, 0)); }
    const seq = [[2, 2], [6, 6], [6, 2], [2, 6], [4, 3], [3, 4], [5, 4], [4, 5], [3, 2], [5, 6], [2, 4], [6, 4], [4, 7], [4, 1], [7, 5]], st = [];
    seq.forEach(([x, z], i) => { const s = at(ball(.17, i % 2 ? PAPER : INK), -1.6 + x * .4, .14, -1.6 + z * .4); s.scale.y = .45; st.push(s); bd.add(s); });
    const star = at(ball(.2, HOT), -1.6 + 5 * .4, .16, -1.6 + 2 * .4); star.scale.y = .5; bd.add(star);
    const ring = new T.Mesh(new T.TorusGeometry(.3, .03, 8, 40), mat(HOT)); ring.rotation.x = Math.PI / 2; ring.position.copy(star.position); bd.add(ring);
    return { g, tick(t) {
      const f = frac(t / 8), n = Math.floor(f * 22); st.forEach((s, i) => s.visible = i < n);
      const on = n > 16; star.visible = ring.visible = on; glow(star, .6, HOT); ring.scale.setScalar(1 + frac(t) * 1.2); ring.material.opacity = 1;
    } };
  };

  B.attention = c => {
    const g = new T.Group(), w = ['The', 'cat', 'sat', 'on', 'the', 'mat'], xs = w.map((_, i) => -2.25 + i * .9), arcs = [];
    w.forEach((s, i) => { g.add(at(box(.78, .4, .3, PAPER), xs[i], .6), at(label(s, { w: .78, h: .34, fg: INK, size: .62 }), xs[i], .6, .16)); });
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) {
      const cur = new T.QuadraticBezierCurve3(V(xs[i], .85), V((xs[i] + xs[j]) / 2, .9 + (j - i) * .55), V(xs[j], .85));
      const m = new T.Mesh(new T.TubeGeometry(cur, 30, .035, 6), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .1 }));
      arcs.push({ i, j, m, w: .25 + .75 * Math.abs(Math.sin(i * 3.1 + j * 1.7)) }); g.add(m);
    }
    return { g, tick(t) { const f = Math.floor(t / 1.6) % 6; arcs.forEach(a => a.m.material.opacity = a.i === f || a.j === f ? a.w : .06); } };
  };

  B.pretrain = c => {
    const g = new T.Group();
    for (let i = 0; i < 14; i++) { const p = at(box(.9, .04, 1.1, i % 3 ? PAPER : PALE), -2.1, .2 + i * .1); p.rotation.y = Math.sin(i) * .12; g.add(p); }
    const core = at(new T.Mesh(new T.IcosahedronGeometry(.75, 1), mat(c, { flatShading: true })), 0, 1.6); g.add(core);
    const tasks = [[2, 2.8, BLUE], [2.2, 1.9, AMBER], [2.2, 1.1, INK], [2, .3, '#3f7f95']];
    tasks.forEach(([x, y, col]) => { g.add(at(box(.45, .45, .45, col), x, y), rod(V(.5, 1.6), V(x - .25, y), .02, '#9fb6bf')); });
    const fl = Array.from({ length: 10 }, () => { const s = ball(.06, INK); g.add(s); return s; });
    return { g, tick(t) {
      core.rotation.y = t * .5; core.rotation.x = t * .2;
      fl.forEach((s, i) => { const f = frac(t / 2 + i / 10); if (f < .5) s.position.set(-2.1 + f * 4, .9 + Math.sin(i) * .5 + f * 1.4 * (1 - f * 2), 0); else { const k = tasks[i % 4], u = (f - .5) * 2; s.position.set(u * k[0], 1.6 + (k[1] - 1.6) * u, 0); } });
    } };
  };

  B.fold = c => {
    const g = new T.Group(), n = 46, A = [], Bp = [], beads = [];
    for (let i = 0; i < n; i++) {
      A.push(V(-2.4 + i * 4.8 / (n - 1), 1.9, 0));
      const s = i / n * Math.PI * 2;
      Bp.push(V(Math.cos(s * 3) * .9 + Math.sin(s * 1.5) * .3, 1.9 + Math.sin(s * 2) * .9, Math.sin(s * 3) * .9 * Math.cos(s)));
    }
    const col = new T.Color();
    for (let i = 0; i < n; i++) { col.set(c).lerp(new T.Color(BLUE), i / n); const b = ball(.13, '#' + col.getHexString()); beads.push(b); g.add(b); }
    const geo = new T.BufferGeometry().setFromPoints(A); const ln = new T.Line(geo, new T.LineBasicMaterial({ color: INK })); g.add(ln);
    const pos = geo.attributes.position;
    return { g, tick(t) {
      const f = frac(t / 8), u = ease(f < .5 ? f * 2.4 : (1 - f) * 2.4);
      beads.forEach((b, i) => { b.position.lerpVectors(A[i], Bp[i], ease(u * 1.3 - (i / n) * .3)); pos.setXYZ(i, b.position.x, b.position.y, b.position.z); });
      pos.needsUpdate = true; g.rotation.y = Math.sin(t * .4) * .5;
    } };
  };

  B.diffusion = c => {
    const g = new T.Group(); g.add(at(box(3.5, 2.6, .12, INK), 0, 2, -.08));
    const pic = at(picture(3.2, 2.3, 1), 0, 2, .0); g.add(pic);
    const steps = []; for (let i = 0; i < 8; i++) { const s = at(ball(.09, PALE), -1.4 + i * .4, .35, .1); steps.push(s); g.add(s); }
    let last = -1;
    return { g, tick(t) {
      const f = frac(t / 7), k = Math.min(7, Math.floor(f * 10));
      if (k !== last) { pic.userData.draw(Math.max(0, 1 - k / 7)); last = k; }
      steps.forEach((s, i) => s.material.color.set(i <= k ? c : PALE));
    } };
  };

  B.multimodal = c => {
    const g = new T.Group(), pic = at(picture(1.4, 1, 0), -1.9, 2.7); g.add(pic);
    [0, 1, 2].forEach(i => g.add(at(box(1.4 - i * .3, .14, .06, INK), -1.9 - i * .15, 1.3 - i * .3)));
    const core = at(ball(.7, c), 1.2, 1.9), ring = new T.Mesh(new T.TorusGeometry(1, .03, 8, 60), mat(INK)); ring.position.copy(core.position); g.add(core, ring);
    const fl = Array.from({ length: 12 }, (_, i) => { const s = ball(.07, i % 2 ? INK : BLUE); g.add(s); return s; });
    return { g, tick(t) {
      ring.rotation.x = t; ring.rotation.y = t * .6; glow(core, .3 + .2 * Math.sin(t * 3));
      fl.forEach((s, i) => { const f = frac(t / 2 + i / 12), from = i % 2 ? V(-1.2, 1, 0) : V(-1.2, 2.7, 0); s.position.lerpVectors(from, core.position, ease(f)); s.visible = f < .95; });
    } };
  };

  B.reason = c => {
    const g = new T.Group(), nodes = [V(0, .2)], edges = [];
    const grow = (p, lvl, spread) => { if (lvl > 3) return; const k = lvl === 1 ? 3 : 2; for (let i = 0; i < k; i++) { const q = V(p.x + (i - (k - 1) / 2) * spread, p.y + 1.05); nodes.push(q); edges.push({ a: p, b: q, lvl, m: null }); grow(q, lvl + 1, spread * .45); } };
    grow(nodes[0], 1, 1.7);
    const win = new Set(); let cur = nodes[0]; [1, 0, 1].forEach(ch => { const kids = edges.filter(e => e.a === cur); const e = kids[Math.min(ch, kids.length - 1)]; win.add(e); cur = e.b; });
    edges.forEach(e => { e.m = rod(e.a, e.b, .04, INK, { transparent: true, opacity: 1 }); g.add(e.m); });
    const star = at(new T.Mesh(new T.OctahedronGeometry(.3), mat(HOT)), cur.x, cur.y + .4); g.add(star, at(ball(.15, INK), 0, .2));
    return { g, tick(t) {
      const f = frac(t / 7) * 5; star.visible = f > 3.6; star.rotation.y = t * 2;
      edges.forEach(e => { const shown = f > e.lvl - 1; e.m.visible = shown; const dim = f > 3 && !win.has(e); e.m.material.opacity = dim ? .15 : 1; e.m.material.color.set(f > 3 && win.has(e) ? c : INK); });
    } };
  };

  B.agent = c => {
    const g = new T.Group(), st = [V(-1.9, 0, 0), V(0, 0, -1), V(1.9, 0, 0)];
    const term = at(box(1.2, .9, .2, INK), -1.9, 1); [0, 1, 2].forEach(i => term.add(at(box(.7 - i * .15, .06, .01, '#7fe0a8'), -.15, .25 - i * .18, .11)));
    const web = at(box(1.3, 1, .12, PAPER), 0, 1.1, -1); web.add(at(box(1.3, .18, .13, PALE), 0, .41, 0));
    const doc = at(box(.9, 1.2, .08, PAPER), 1.9, 1.1); [0, 1, 2, 3].forEach(i => doc.add(at(box(.6, .05, .01, '#9fb6bf'), 0, .35 - i * .2, .05)));
    g.add(term, web, doc);
    const ticks = st.map((p, i) => { const m = at(label('✓', { w: .5, h: .5, fg: c, size: .9 }), p.x, 2.1, p.z); g.add(m); return m; });
    const bot = new T.Group(); bot.add(ball(.25, c), at(ball(.06, PAPER), .1, .05, .22), at(ball(.06, PAPER), -.1, .05, .22)); g.add(bot);
    return { g, tick(t) {
      const f = frac(t / 7.5) * 3, k = Math.floor(f), u = f - k, a = st[k], b = st[(k + 1) % 3];
      bot.position.lerpVectors(a, b, ease((u - .4) / .6)); bot.position.y = 2.4 + Math.sin(t * 4) * .08; bot.position.z += .9;
      ticks.forEach((m, i) => m.material.opacity = (i < k || (i === k && u > .25)) ? 1 : 0);
    } };
  };

  B.cowork = c => {
    const g = new T.Group(), orbs = [], hub = at(box(.7, .9, .06, PAPER), 0, 3.1, -.5); g.add(hub);
    [0, 1, 2, 3].forEach(i => hub.add(at(box(.5, .04, .01, '#9fb6bf'), 0, .28 - i * .18, .04)));
    [-1.8, 0, 1.8].forEach((x, i) => {
      g.add(at(box(1.3, .08, .8, PAPER), x, .9), at(box(.08, .9, .6, INK), x - .5, .45), at(box(.08, .9, .6, INK), x + .5, .45));
      g.add(at(cyl(.2, .6, INK), x, 1.25, .6), at(ball(.17, INK), x, 1.7, .6), at(box(.5, .34, .04, PALE), x, 1.15, -.1));
      const o = at(ball(.14, c), x + .35, 1.9, .2); orbs.push(o); g.add(o, rod(V(x + .35, 2, .2), V(0, 2.7, -.5), .015, '#9fb6bf'));
    });
    const pk = ball(.07, HOT); g.add(pk);
    return { g, tick(t) {
      orbs.forEach((o, i) => { o.position.y = 1.9 + Math.sin(t * 2 + i * 2) * .12; glow(o, .3 + .3 * Math.sin(t * 3 + i), c); });
      const f = frac(t / 1.2), k = Math.floor(t / 1.2) % 3, o = orbs[k]; pk.position.lerpVectors(o.position, V(0, 2.7, -.5), f);
    } };
  };

  B.lab = c => {
    const g = new T.Group(); g.add(at(box(3.4, .14, 1.2, PAPER), 0, .9), at(box(.1, .9, 1, INK), -1.5, .45), at(box(.1, .9, 1, INK), 1.5, .45));
    const glass = { transparent: true, opacity: .45, roughness: .1 };
    g.add(at(cyl(.22, .6, '#bfe3ee', glass), -.8, 1.27), at(ball(.4, '#bfe3ee', glass), .1, 1.4), at(ball(.28, c, { transparent: true, opacity: .8 }), .1, 1.3));
    g.add(at(box(2.6, 1.7, .06, PAPER), .5, 2.9, -.6));
    const bars = [0, 1, 2, 3, 4].map(i => { const b = at(box(.3, 1, .05, c), -.4 + i * .45, 2.1, -.55); g.add(b); return b; });
    const orb = ball(.16, INK); g.add(orb);
    return { g, tick(t) {
      orb.position.set(Math.cos(t * 1.2) * 1.6, 1.8 + Math.sin(t * 2.4) * .3, Math.sin(t * 1.2) * .8);
      const f = frac(t / 6); bars.forEach((b, i) => { const h = .1 + Math.min(1, f * 1.4) * (.25 + i * .3); b.scale.y = h; b.position.y = 2.1 + h / 2; });
    } };
  };

  B.robot = c => {
    const g = new T.Group(), base = at(cyl(.4, .3, INK), 0, .15), yaw = new T.Group(); yaw.position.y = .3; g.add(base, yaw);
    const L1 = 1.6, L2 = 1.4, up = new T.Group(); yaw.add(up); up.add(at(box(.22, L1, .22, c), 0, L1 / 2));
    const el = new T.Group(); el.position.y = L1; up.add(el, at(ball(.18, INK), 0, L1)); el.add(at(box(.18, L2, .18, c), 0, L2 / 2), at(box(.3, .1, .3, INK), 0, L2));
    const blocks = [0, 1, 2].map(i => { const b = box(.4, .4, .4, [BLUE, AMBER, HOT][i]); g.add(b); return b; });
    const src = V(-1.6, .2, .8), dst = V(1.5, .2, .6);
    const ik = p => { const r = Math.hypot(p.x, p.z), h = p.y + .25 - .3, d = Math.min(L1 + L2 - .01, Math.hypot(r, h));
      const a2 = Math.acos((L1 * L1 + L2 * L2 - d * d) / (2 * L1 * L2)), a1 = Math.atan2(r, h) - Math.acos((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d));
      yaw.rotation.y = Math.atan2(p.x, p.z); up.rotation.x = a1; el.rotation.x = Math.PI - a2; };
    return { g, tick(t) {
      const cyc = frac(t / 9) * 3, k = Math.floor(cyc), u = cyc - k, p = new T.Vector3();
      blocks.forEach((b, i) => { if (i < k) b.position.set(dst.x, .2 + i * .4, dst.z); else if (i > k) b.position.set(src.x + (i - k) * .5, .2, src.z); });
      const from = V(src.x, .2, src.z), to = V(dst.x, .2 + k * .4, dst.z);
      p.lerpVectors(from, to, ease(u * 1.25)); p.y += Math.sin(Math.min(1, u * 1.25) * Math.PI) * 1.2; blocks[k].position.copy(p); ik(p);
    } };
  };

  B.fork = c => {
    const g = new T.Group(), ends = [];
    [[-2, 3.4, -.5], [0, 3.8, -1], [2, 3.2, -.3]].forEach(([x, y, z], i) => {
      const cur = new T.CubicBezierCurve3(V(0, .2), V(0, 1.4), V(x * .6, y * .6, z), V(x, y, z));
      g.add(new T.Mesh(new T.TubeGeometry(cur, 40, .09, 8), mat(i === 1 ? c : '#9fb6bf', { transparent: true, opacity: .75 })));
      const e = at(ball(.22, i === 1 ? c : '#9fb6bf', { transparent: true, opacity: .7 }), x, y, z); ends.push(e); g.add(e, at(label('?', { w: .5, h: .5, fg: INK, size: .8 }), x, y + .55, z));
    });
    return { g, tick(t) { ends.forEach((e, i) => { e.scale.setScalar(1 + .25 * Math.sin(t * 1.6 + i * 2)); }); } };
  };

  // Build a scene, sat on a round plinth. Future scenes are drawn translucent.
  window.buildVisual = function (key, color, future) {
    const v = (B[key] || B.neuron)(color);
    const plinth = at(cyl(2.7, .1, PAPER, { roughness: .9 }, 48), 0, -.05);
    v.g.add(plinth);
    if (future) v.g.traverse(o => { if (o.material && o.material !== plinth.material) { o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity ?? 1, .7); } });
    return v;
  };
})();
