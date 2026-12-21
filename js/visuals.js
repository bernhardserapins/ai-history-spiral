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
  // Text is painted on canvases. If the web font arrives after a scene was built, repaint them all.
  const redraws = [];
  window.redrawLabels = () => redraws.forEach(f => f());
  const font = (weight, px) => `${weight} ${Math.round(px)}px Archivo, "Helvetica Neue", Arial, sans-serif`;
  // flat text card, drawn on a canvas ('✓' is drawn as a stroke, so it never depends on a fallback font)
  function label(text, { w = 2, h = .5, fg = INK, bg = null, size = .7, weight = 700, align = 'center' } = {}) {
    const cv = document.createElement('canvas'), px = 256;
    cv.width = Math.round(w * px); cv.height = Math.round(h * px);
    const x = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.anisotropy = 4;
    const draw = () => {
      const W = cv.width, H = cv.height; x.clearRect(0, 0, W, H);
      if (bg) { x.fillStyle = bg; roundRect(x, 0, 0, W, H, 28); x.fill(); }
      if (text === '✓') {
        const r = H * size * .42; x.strokeStyle = fg; x.lineWidth = r * .42; x.lineCap = x.lineJoin = 'round';
        x.beginPath(); x.moveTo(W / 2 - r, H / 2); x.lineTo(W / 2 - r * .3, H / 2 + r * .7); x.lineTo(W / 2 + r, H / 2 - r * .7); x.stroke();
      } else {
        x.fillStyle = fg; x.font = font(weight, H * size); x.textAlign = align; x.textBaseline = 'middle';
        x.fillText(text, align === 'center' ? W / 2 : 24, H / 2 + 2);
      }
      tx.needsUpdate = true;
    };
    draw(); redraws.push(draw);
    return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
  }
  // a flat card painted by paint(ctx, W, H, ...args); m.userData.draw(...args) repaints it
  function sheet(w, h, paint) {
    const cv = document.createElement('canvas'); cv.width = Math.round(w * 220); cv.height = Math.round(h * 220);
    const x = cv.getContext('2d'), tx = new T.CanvasTexture(cv); tx.anisotropy = 4; let last = [];
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: tx, transparent: true }));
    m.userData.draw = (...a) => { last = a; x.clearRect(0, 0, cv.width, cv.height); paint(x, cv.width, cv.height, ...a); tx.needsUpdate = true; };
    redraws.push(() => m.userData.draw(...last));
    return m;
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
    const pts = new T.Points(geo, new T.PointsMaterial({ color: '#8fb0bd', size: .11 }));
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
    const th = at(label('fires at 2 or more', { w: 3.1, h: .42, fg: INK }), .6, .9, .1); g.add(th);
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
    const g = new T.Group();
    // a teletype: keyboard deck, body, roller, and the paper it types on
    const roller = cyl(.16, 3.3, PALE); roller.rotation.z = Math.PI / 2;
    g.add(at(box(3.5, .3, 1.3, INK), 0, .15, .45), at(box(3.5, .85, .8, c), 0, .425, -.5), at(roller, 0, .95, -.42));
    const keys = sheet(3.1, .95, (x, W, H) => { x.fillStyle = PALE; for (let r = 0; r < 3; r++) for (let k = 0; k < 11 - r; k++) { roundRect(x, W * (.03 + r * .035 + k * .088), H * (.08 + r * .31), W * .066, H * .22, 8); x.fill(); } });
    keys.rotation.x = -Math.PI / 2; keys.userData.draw(); g.add(at(keys, 0, .305, .5));
    // [line, who (0 person, 1 ELIZA), the words ELIZA lifts or the topic it swaps in]
    const say = [['I feel sad.', 0, [2, 10]], ['Why do you feel sad?', 1, [11, 19]], ['My mother worries.', 0, [3, 9]], ['Tell me about your', 1, null], ['family.', 1, [0, 6]]];
    const total = say.reduce((a, l) => a + l[0].length, 0);
    const paper = sheet(3.1, 3, (x, W, H, n = total, hi = 2) => {
      x.fillStyle = PAPER; roundRect(x, 0, 0, W, H, 10); x.fill();
      x.fillStyle = '#d5e2e7'; for (let y = 20; y < H; y += 44) { x.beginPath(); x.arc(20, y, 7, 0, 7); x.fill(); x.beginPath(); x.arc(W - 20, y, 7, 0, 7); x.fill(); }   // feed holes
      const px = W * .078; x.font = font(700, px); x.textBaseline = 'middle'; x.textAlign = 'left';
      let left = n, yy = H * .13;
      say.forEach(([s, who, mark], i) => {
        if (i && who !== say[i - 1][1]) yy += px * .7;   // a gap between speakers
        const shown = s.slice(0, Math.max(0, left)); left -= s.length;
        if (mark && hi > (i > 1) && shown.length === s.length) {   // marker pen over the borrowed words
          const a = x.measureText(s.slice(0, mark[0])).width, b = x.measureText(s.slice(0, mark[1])).width;
          x.fillStyle = 'rgba(255,46,126,.3)'; x.fillRect(W * .1 + a - 5, yy - px * .62, b - a + 10, px * 1.24);
        }
        x.fillStyle = who ? c : INK; x.fillText(shown, W * .1, yy); yy += px * 1.45;
      });
    });
    paper.rotation.x = -.1; paper.userData.draw(); g.add(at(paper, 0, 2.5, -.52));
    let key = '';
    return { g, tick(t) {
      const f = (t + 5.4) % 10, n = Math.round(Math.min(1, f / 6.2) * total), hi = n >= total ? 2 : n >= 31 ? 1 : 0, k = n + '/' + hi;   // type, then hold
      if (k !== key) { key = k; paper.userData.draw(n, hi); }
    } };
  };

  B.xor = c => {
    const g = new T.Group(); g.add(board(4.4, 3.2, 1.9));
    dots(g, [[-1.2, -.9, 0], [1.2, .9, 0], [-1.2, .9, 1], [1.2, -.9, 1]], 1.9).forEach(o => o.d.scale.setScalar(1.8));
    const line = at(box(4.6, .06, .06, INK), 0, 1.9, .1); g.add(line);
    const no = at(label('no single line works', { w: 3.8, h: .46, fg: HOT }), 0, 3.86, .1); g.add(no);
    return { g, tick(t) { line.rotation.z = t * .9; line.position.x = Math.sin(t * 1.3) * .6; no.material.opacity = .8 + .2 * Math.sin(t * 3); } };
  };

  B.winter = c => {
    const g = new T.Group(), h0 = [2.3, 1.9, 1.5, 1.15, .85], stacks = [], caps = [], ice = [], tmp = V(0, 0);
    // the chart behind: funding, falling; icicles grow along its lower edge
    g.add(at(box(4.6, 2.3, .08, PAPER), 0, 2.75, -1.1), at(label('funding', { w: 1.8, h: .46, fg: INK, align: 'left' }), -1.3, 3.56, -1.04));
    const P = [[-1.95, 3.02], [-1.1, 3.1], [-.3, 2.8], [.5, 2.45], [1.2, 2.15], [1.9, 1.9]].map(([x, y]) => V(x, y, -1.02));
    const segs = P.slice(1).map((b, i) => { const m = rod(P[i], b, .045, INK); g.add(m); return m; });
    const tip = new T.Mesh(new T.ConeGeometry(.14, .32, 12), mat(HOT)); g.add(tip);
    for (let i = 0; i < 9; i++) { const m = new T.Mesh(new T.ConeGeometry(.07, 1, 8), mat('#c5dde6')); m.rotation.x = Math.PI; m.userData.len = .25 + .45 * Math.abs(Math.sin(i * 2.3)); m.position.set(-2 + i * .5, 1.6, -1.1); ice.push(m); g.add(m); }
    // the money: stacks of coins that shrink as the snow settles on them
    const coin = () => { const cv = document.createElement('canvas'); cv.width = 4; cv.height = 16; const x = cv.getContext('2d'); x.fillStyle = AMBER; x.fillRect(0, 0, 4, 16); x.fillStyle = '#b87700'; x.fillRect(0, 13, 4, 3); const tx = new T.CanvasTexture(cv); tx.wrapT = T.RepeatWrapping; return tx; };
    h0.forEach((h, i) => { const x = -1.7 + i * .85, st = cyl(.33, 1, PAPER, { roughness: .4, map: coin() }), cap = ball(.36, PAPER); g.add(at(st, x, 0, .5), at(cap, x, 0, .5)); stacks.push(st); caps.push(cap); });
    const fall = snow(g, 220, 5.2, 4.2); let last = 0;
    return { g, tick(t) {
      const f = ease(frac(t / 8) * 1.5);
      stacks.forEach((st, i) => { const h = h0[i] * (1 - .8 * f) + .1, k = .55 + .45 * f; st.scale.y = h; st.position.y = h / 2; st.material.map.repeat.y = h / .17; caps[i].position.y = h + .01; caps[i].scale.set(k, .12 + .32 * f, k); });
      const u = f * segs.length; let end = P[0], dir = null;
      segs.forEach((m, i) => { const k = Math.min(1, Math.max(0, u - i)); m.visible = k > 0; if (k > 0) { place(m, P[i], tmp.lerpVectors(P[i], P[i + 1], k)); end = tmp.clone(); dir = i; } });
      tip.visible = dir !== null; if (dir !== null) { tip.position.copy(end); tip.quaternion.setFromUnitVectors(UP, tmp.subVectors(P[dir + 1], P[dir]).normalize()); }
      ice.forEach(m => { const l = m.userData.len * f + .02; m.scale.y = l; m.position.y = 1.6 - l / 2; });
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
    P.flat().forEach(p => g.add(at(ball(.18, INK), p.x, p.y)));
    const E = []; for (let l = 0; l < 3; l++) P[l].forEach(a => P[l + 1].forEach(b => { g.add(rod(a, b, .015, '#9fb6bf')); const s = ball(.085, c); g.add(s); E.push({ l, a, b, s }); }));
    return { g, tick(t) {
      const f = frac(t / 4) * 2, back = f >= 1, q = (back ? f - 1 : f) * 3, k = Math.min(2, Math.floor(q)), u = q - k, layer = back ? 2 - k : k;
      E.forEach(e => { const on = e.l === layer; e.s.visible = on; if (on) { e.s.position.lerpVectors(back ? e.b : e.a, back ? e.a : e.b, u); e.s.material.color.set(back ? HOT : c); } });
    } };
  };

  B.collapse = c => {
    const g = new T.Group(), piv = new T.Group(); piv.position.set(.2, 0, 0); g.add(piv);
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
    const bars = []; for (let i = 0; i < 10; i++) { const b = at(box(.22, 1, .22, i === 3 ? c : PALE), .55 + i * .24, .1); bars.push(b); g.add(b); }
    g.add(at(box(2.6, .08, .34, INK), 1.63, .56), at(label('0 … 9', { w: 1.7, h: .42, fg: INK }), 1.63, .27, .2));   // the ten possible answers, on a shelf
    return { g, tick(t) {
      const f = frac(t / 5), s = Math.floor(f * 20), cx = s % 5, cy = Math.floor(s / 5);
      win.position.x = -2.3 + .32 + cx * .32; win.position.y = 3.2 - .32 - cy * .4;
      bars.forEach((b, i) => { const h = i === 3 ? .2 + 1.8 * ease(f * 1.3) : .2 + .25 * Math.abs(Math.sin(i * 7 + f * 3)); b.scale.y = h; b.position.y = h / 2 + .6; });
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
    g.add(at(label('26%', { w: .95, h: .42, fg: INK }), .9, 3.05, .2), at(label('15%', { w: .95, h: .42, fg: c }), 2.34, 2.02, .2), at(label('error', { w: 1.25, h: .42, fg: INK, bg: PAPER }), 1.62, .3, .32));
    return { g, tick(t) { const f = ease(frac(t / 6) * 2); bars.forEach((b, i) => { const h = vals[i] / 10 * f + .02; b.scale.y = h; b.position.y = h / 2; }); } };
  };

  B.vectors = c => {
    const g = new T.Group(), step = V(1.25, 1.05, 0), man = V(-1.75, .95, .35), king = V(.35, 1.4, -.25);
    const woman = man.clone().add(step), queen = king.clone().add(step), o = V(-2.2, .04, -1.1);
    // the space the words live in: three axes, and other words as pale points
    g.add(rod(o, V(2.2, .04, -1.1), .02, INK), rod(o, V(-2.2, 3.2, -1.1), .02, INK), rod(o, V(-2.2, .04, 1.3), .02, INK));
    [[-.9, .7, -.7], [1.5, .8, .6], [.2, 2.9, -.8], [-1.5, 2.6, -.5], [1.95, 1.4, -.6], [-.3, .5, .8], [.95, .55, -.2]].forEach(p => g.add(at(ball(.07, PALE), ...p), rod(V(p[0], .04, p[2]), V(...p), .008, PALE)));
    const tag = (txt, p, dy, bg) => at(label(txt, { w: .34 + .17 * txt.length, h: .4, fg: PAPER, bg, size: .64 }), p.x, p.y + dy, p.z + .05);
    const word = (txt, p, dy) => { const b = at(ball(.15, INK), p.x, p.y, p.z); g.add(b, rod(V(p.x, .04, p.z), p, .012, PALE), tag(txt, p, dy, INK)); return b; };
    word('man', man, -.42); word('woman', woman, .42); word('king', king, -.42);
    const qb = at(ball(.15, PALE), queen.x, queen.y, queen.z), qm = tag('?', queen, .42, '#8fa9b3'), qw = tag('queen', queen, .42, HOT);
    g.add(qb, qm, qw, rod(V(queen.x, .04, queen.z), queen, .012, PALE), at(label('king − man + woman ≈ queen', { w: 4.7, h: .44, size: .62 }), 0, 3.72, -.3));
    // an arrow that can be drawn part of the way, and moved
    const arrow = () => {
      const r = cyl(.035, 1, c, {}, 8), k = new T.Mesh(new T.ConeGeometry(.1, .26, 14), mat(c)), dir = V(0, 0), s = V(0, 0), e = V(0, 0); g.add(r, k);
      return (a, b, u) => {
        r.visible = k.visible = u > .02; if (!r.visible) return;
        dir.subVectors(b, a); const len = (dir.length() - .44) * u; dir.normalize();
        s.copy(a).addScaledVector(dir, .22); e.copy(s).addScaledVector(dir, Math.max(len - .24, .001)); place(r, s, e);
        k.position.copy(s).addScaledVector(dir, Math.max(len - .13, .001)); k.quaternion.setFromUnitVectors(UP, dir);
      };
    };
    const a1 = arrow(), a2 = arrow(), shift = king.clone().sub(man), p = V(0, 0), q = V(0, 0);
    return { g, tick(t) {
      // 1 the step from man to woman; 2 the same step carried over to king; 3 it lands on queen
      const f = frac((t + 2.8) / 8) * 4, k = Math.floor(f), u = f - k, m = k < 1 ? 0 : k === 1 ? ease(u) : 1, hit = k >= 2;
      a1(man, woman, k === 0 ? ease(u * 1.4) : 1);
      a2(p.copy(man).addScaledVector(shift, m), q.copy(woman).addScaledVector(shift, m), k < 1 ? 0 : 1);
      qm.visible = !hit; qw.visible = hit; qw.scale.setScalar(k === 2 ? .6 + .4 * ease(u * 4) : 1);
      qb.material.color.set(hit ? HOT : PALE); glow(qb, hit ? .5 + .4 * Math.sin(t * 5) : 0);
    } };
  };

  B.gan = c => {
    const g = new T.Group();
    g.add(at(box(1.1, 1.4, 1, INK), -2, .8), at(label('forger', { w: 1.08, h: .38, fg: PAPER, size: .74 }), -2, 1.2, .52));
    g.add(at(box(1.1, 1.4, 1, c), 2, .8), at(label('critic', { w: 1.08, h: .38, fg: PAPER, size: .74 }), 2, 1.2, .52));
    const pic = picture(1.5, 1.1, 1); g.add(pic); const tick = at(label('looks real', { w: 2.1, h: .46, fg: c }), 2, 2.15, .2); g.add(tick);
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
    const g = new T.Group(), w = ['The', 'cat', 'ran', 'when', 'it', 'saw', 'rain'], wd = w.map(s => .32 + .15 * s.length), xs = [], tiles = [], arcs = [];
    let x0 = -(wd.reduce((a, b) => a + b, 0) + .08 * (w.length - 1)) / 2;
    w.forEach((s, i) => { xs.push(x0 + wd[i] / 2); x0 += wd[i] + .08; const b = at(box(wd[i], .52, .34, INK), xs[i], .27); b.add(at(label(s, { w: wd[i], h: .46, fg: PAPER, size: .66 }), 0, 0, .175)); tiles.push(b); g.add(b); });
    // how much each word looks at each other word: mostly a little, but "it" looks hard at "cat"
    const wt = (i, j) => i === 1 && j === 4 ? 1 : .15 + .3 * Math.abs(Math.sin(i * 3.1 + j * 1.7 + i * j));
    for (let i = 0; i < w.length; i++) for (let j = i + 1; j < w.length; j++) {
      const k = wt(i, j), cur = new T.QuadraticBezierCurve3(V(xs[i], .55), V((xs[i] + xs[j]) / 2, 1 + (j - i) * .95), V(xs[j], .55));
      const m = new T.Mesh(new T.TubeGeometry(cur, 32, .018 + .055 * k, 6), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: .06 }));
      arcs.push({ i, j, m, k }); g.add(m);
    }
    const order = [0, 1, 2, 3, 4, 4, 5, 6];   // each word takes a turn; "it" gets two
    return { g, tick(t) {
      const f = order[Math.floor((t + 2.9) / 1.4) % order.length];
      tiles.forEach((b, i) => b.material.color.set(i === f ? c : INK));
      arcs.forEach(a => { const on = a.i === f || a.j === f; a.m.material.opacity = on ? .3 + .7 * a.k : .06; });
    } };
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

  B.copilot = c => {
    const g = new T.Group(), code = ['# add two numbers', 'def add(a, b):', '    return a + b'];
    const mono = px => `600 ${px}px ui-monospace, "SF Mono", Menlo, Consolas, "DejaVu Sans Mono", monospace`;
    // a laptop with an editor: the programmer types the first line, the model offers the rest in grey
    const scr = new T.Group(); scr.position.set(0, .16, -.55); scr.rotation.x = -.14; g.add(scr);
    scr.add(at(box(3.9, 2.6, .1, INK), 0, 1.3, 0));
    const ed = at(sheet(3.6, 2.3, (x, W, H, n = 0, stage = 0, blink = true) => {
      x.fillStyle = '#12414f'; x.fillRect(0, 0, W, H * .13);
      for (let i = 0; i < 3; i++) { x.fillStyle = '#8fa9b3'; x.beginPath(); x.arc(34 + i * 34, H * .065, 9, 0, 7); x.fill(); }
      x.textBaseline = 'middle'; x.textAlign = 'left'; x.font = mono(54);
      const cw = x.measureText('m').width, x0 = 84, y0 = H * .34, lh = H * .21, row = i => y0 + i * lh;
      code.forEach((ln, i) => {
        x.font = mono(32); x.fillStyle = 'rgba(143,169,179,.6)'; x.fillText(i + 1, 24, row(i)); x.font = mono(54);
        if (i === 0) { x.fillStyle = '#8fa9b3'; x.fillText(ln.slice(0, n), x0, row(i)); }
        else if (stage === 1) { x.fillStyle = 'rgba(255,255,255,.4)'; x.fillText(ln, x0, row(i)); }
        else if (stage === 2) ln.split(/(def|return)/).reduce((px, part) => { x.fillStyle = part === 'def' || part === 'return' ? HOT : PAPER; x.fillText(part, px, row(i)); return px + part.length * cw; }, x0);
      });
      if (blink) { const [cx, cy] = stage === 0 ? [x0 + n * cw, row(0)] : stage === 1 ? [x0 - 12, row(1)] : [x0 + code[2].length * cw, row(2)]; x.fillStyle = PAPER; x.fillRect(cx + 3, cy - 30, 5, 60); }
      if (stage === 1) {   // the hint beside the suggestion
        const a = x0 + code[2].length * cw + 30, b = row(2) - 27; x.fillStyle = HOT; roundRect(x, a, b, 104, 54, 12); x.fill();
        x.fillStyle = PAPER; x.font = font(700, 34); x.textAlign = 'center'; x.fillText('tab', a + 52, row(2) + 2);
      }
    }), 0, 1.3, .06);
    scr.add(ed);
    g.add(at(box(3.9, .12, 2.1, PALE), 0, .06, .5));
    const keys = at(sheet(3.5, 1.2, (x, W, H) => {
      x.fillStyle = INK;
      for (let r = 0; r < 4; r++) { const skip = r === 1 ? 95 : 0, n = r === 1 ? 11 : 12, kw = (W - 8 - skip) / n - 8; for (let k = 0; k < n; k++) { roundRect(x, 8 + skip + k * (kw + 8), 8 + r * 64, kw, 56, 9); x.fill(); } }
    }), 0, .125, .3);
    keys.rotation.x = -Math.PI / 2; keys.userData.draw(); g.add(keys);
    const tab = at(box(.4, .07, .255, HOT), -1.516, .165, .155), orb = at(ball(.17, c), 1.72, 3.1, -.75); g.add(tab, orb);
    let last = '';
    return { g, tick(t) {
      const f = frac((t + .7) / 9), n = Math.min(code[0].length, Math.floor(f / .3 * code[0].length)), stage = f < .4 ? 0 : f < .64 ? 1 : 2;
      const blink = stage === 1 || Math.floor(t * 2.5) % 2 === 0, key = n + ' ' + stage + ' ' + blink;
      if (key !== last) { last = key; ed.userData.draw(n, stage, blink); }
      tab.position.y = f > .6 && f < .68 ? .135 : .165; glow(tab, stage === 1 ? .5 + .5 * Math.sin(t * 6) : 0);
      orb.position.y = 3.1 + Math.sin(t * 1.7) * .05; orb.scale.setScalar(stage === 1 ? 1.15 + .12 * Math.sin(t * 6) : 1); glow(orb, stage === 1 ? .9 : .15);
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
    const g = new T.Group(), root = V(0, .6), edges = [], leaves = [], tmp = V(0, 0);
    const grow = (p, lvl, spread) => { const k = lvl === 1 ? 3 : 2; for (let i = 0; i < k; i++) { const q = V(p.x + (i - (k - 1) / 2) * spread, p.y + 1), e = { a: p, b: q, lvl }; edges.push(e); if (lvl < 3) grow(q, lvl + 1, spread * .46); else leaves.push(e); } };
    grow(root, 1, 1.75);
    // the line of thought that works out: middle branch, then left, then right
    const win = []; let cur = root; [1, 0, 1].forEach(ch => { const e = edges.filter(e => e.a === cur)[ch]; win.push(e); cur = e.b; });
    g.add(at(box(.6, .6, .3, INK), 0, .3), at(label('?', { w: .5, h: .5, fg: PAPER, size: .8 }), 0, .3, .16));
    edges.forEach(e => { e.m = rod(e.a, e.b, .04, INK, { transparent: true }); e.dot = at(ball(.085, INK, { transparent: true }), e.b.x, e.b.y); g.add(e.m, e.dot); });
    const dead = leaves.filter(e => !win.includes(e)).map(e => { const m = at(label('×', { w: .36, h: .36, fg: '#6f8a95', size: 1 }), e.b.x, e.b.y + .3); g.add(m); return m; });
    const hot = win.map((e, i) => { const m = rod(e.a, e.b, .075, c), n = at(label(String(i + 1), { w: .4, h: .4, fg: c, size: .85, weight: 800 }), (e.a.x + e.b.x) / 2 + .36, (e.a.y + e.b.y) / 2, .1); g.add(m, n); return { m, n, e }; });
    const yes = at(label('✓', { w: .7, h: .7, fg: PAPER, bg: c, size: .75 }), cur.x, cur.y + .55, .1); g.add(yes);
    return { g, tick(t) {
      const f = frac((t + 3.2) / 9) * 9;   // branch out, cross off the dead ends, then trace the answer
      edges.forEach(e => { const k = ease(f - (e.lvl - 1)); e.m.visible = k > 0; e.dot.visible = k >= 1; if (k > 0) place(e.m, e.a, tmp.lerpVectors(e.a, e.b, k)); e.m.material.opacity = e.dot.material.opacity = f > 5 && !win.includes(e) ? .22 : 1; });
      dead.forEach((m, i) => m.material.opacity = f > 3 + i * .17 ? (f > 5 ? .55 : 1) : 0);
      hot.forEach((h, i) => { const k = ease((f - 5 - i * .35) / .35); h.m.visible = k > 0; if (k > 0) place(h.m, h.e.a, tmp.lerpVectors(h.e.a, h.e.b, k)); h.n.material.opacity = k >= 1 ? 1 : 0; });
      yes.material.opacity = f > 6.1 ? 1 : 0; yes.scale.setScalar(1 + (f > 6.1 ? .1 * Math.sin(t * 3) : 0));
    } };
  };

  B.agent = c => {
    const g = new T.Group(), st = [V(-1.85, 1.45, .25), V(0, 1.45, -.75), V(1.85, 1.45, .25)], lines = [], ticks = [];
    // three tools on stands: a terminal, a web page and a document; their contents fill in as the agent works
    const bar = (s, w, h, col, left, y) => { const m = at(box(w, h, .02, col), left + w / 2, y, .06); m.userData = { w, left }; s.add(m); return m; };
    const fill = (m, k) => { m.visible = k > 0; m.scale.x = Math.max(k, .001); m.position.x = m.userData.left + m.userData.w * k / 2; };
    const tool = (i, col, build) => { const p = st[i], s = at(box(1.5, 1.1, .1, col), p.x, p.y, p.z); s.rotation.y = -.35 * Math.sign(p.x); lines.push(build(s)); g.add(s, at(cyl(.05, .9, INK), p.x, .45, p.z), at(cyl(.32, .06, INK), p.x, .03, p.z)); };
    tool(0, INK, s => [.9, .6, 1, .45].map((w, k) => bar(s, w, .08, '#7fe0a8', -.58, .32 - k * .2)));
    tool(1, PAPER, s => { s.add(at(box(1.5, .2, .11, PALE), 0, .45, 0)); return [bar(s, .55, .5, c, -.62, -.08), bar(s, .5, .08, '#9fb6bf', .08, .1), bar(s, .5, .08, '#9fb6bf', .08, -.08), bar(s, .35, .08, '#9fb6bf', .08, -.26)]; });
    tool(2, PAPER, s => [1.1, 1.1, 1.1, 1.1, .6].map((w, k) => bar(s, w, .07, k ? '#9fb6bf' : INK, -.55, .36 - k * .18)));
    // the job it was given: three steps, ticked off one by one
    const list = at(box(2, 1.3, .08, PAPER), 0, 3.45, -.75); g.add(list);
    [1, .8, .9].forEach((w, k) => { const y = .38 - k * .38, m = at(label('✓', { w: .36, h: .36, fg: c, size: .95 }), -.7, y, .07); list.add(at(box(.26, .26, .02, PALE), -.7, y, .05), at(box(w, .09, .02, INK), -.4 + w / 2, y, .05), m); ticks.push(m); });
    const bot = new T.Group(); bot.add(ball(.27, c), at(ball(.065, PAPER), .1, .05, .23), at(ball(.065, PAPER), -.1, .05, .23), at(cyl(.015, .22, INK), 0, .36, 0), at(ball(.05, INK), 0, .48, 0)); g.add(bot);
    const beam = rod(V(0, 0), V(0, 1), .018, HOT, { transparent: true, opacity: .8 }); g.add(beam);
    const home = st.map(p => V(p.x * .62, 2.3, p.z + .95));
    return { g, tick(t) {
      const f = frac((t + 4.4) / 9) * 3, k = Math.floor(f), u = f - k;
      bot.position.lerpVectors(home[(k + 2) % 3], home[k], ease(u / .3)); bot.position.y += Math.sin(t * 4) * .06;
      beam.visible = u > .3 && u < .85; if (beam.visible) place(beam, bot.position, st[k]);
      lines.forEach((ls, i) => { const done = i < k ? 1 : i > k ? 0 : (u - .3) / .5; ls.forEach((m, n) => fill(m, ease(done * ls.length - n))); });
      ticks.forEach((m, i) => m.material.opacity = i < k || (i === k && u > .85) ? 1 : 0);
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
    const g = new T.Group(), glass = { transparent: true, opacity: .4, roughness: .1 }, liquid = ['#4fb3d9', AMBER, HOT];
    g.add(at(box(3.7, .12, 1.1, PAPER), 0, .95), at(box(.1, .9, .9, INK), -1.65, .45), at(box(.1, .9, .9, INK), 1.65, .45));
    // a scientist and an AI partner, either side of the bench
    g.add(at(cyl(.22, 1.1, INK), -2.2, .55, .75), at(ball(.2, INK), -2.2, 1.35, .75));
    const orb = new T.Group(), ring = new T.Mesh(new T.TorusGeometry(.4, .02, 8, 40), mat(c));
    orb.add(ball(.26, c), at(ball(.06, PAPER), .1, .05, .22), at(ball(.06, PAPER), -.1, .05, .22), ring); g.add(orb);
    const fl = [-.9, 0, .9].map((x, i) => { const l = at(cyl(.2, 1, liquid[i]), x, 1.05); g.add(l, at(cyl(.24, .7, '#bfe3ee', glass), x, 1.36), at(cyl(.1, .22, '#bfe3ee', glass), x, 1.82)); return l; });
    g.add(at(box(2.9, 1.75, .08, PAPER), 0, 3.35, -.6), at(label('results', { w: 1.4, h: .4, fg: INK, align: 'left' }), -.62, 3.95, -.54));
    const bars = [0, 1, 2, 3, 4].map(i => { const b = at(box(.36, 1, .06, i < 2 ? PALE : HOT), -1.05 + i * .52, 2.6, -.53); g.add(b); return b; });
    const pulse = ball(.09, HOT); g.add(pulse);
    const H = V(-2.2, 1.45, .75), O = V(2.1, 2.05, .6), F = V(0, 0), C = V(0, 0);
    return { g, tick(t) {
      // three rounds of: a question, an idea, an experiment, a result
      const f = ((t + 3.2) % 10) / 3, k = Math.min(2, Math.floor(f)), u = f >= 3 ? 1 : f - k;
      orb.position.copy(O); orb.position.y += Math.sin(t * 2) * .1; ring.rotation.x = t * 1.3; ring.rotation.y = t * .8;
      F.set(fl[k].position.x, 1.95, 0); C.set(bars[k + 2].position.x, 2.75, -.5);
      const leg = u < .2 ? [H, O, u / .2] : u < .45 ? [O, F, (u - .2) / .25] : u >= .7 && u < .9 ? [F, C, (u - .7) / .2] : null;
      pulse.visible = !!leg; if (leg) { pulse.position.lerpVectors(leg[0], leg[1], ease(leg[2])); pulse.position.y += Math.sin(leg[2] * Math.PI) * .45; }
      fl.forEach((l, i) => { const h = .06 + .5 * (i < k ? 1 : i > k ? 0 : ease((u - .45) / .25)); l.scale.y = h; l.position.y = 1.03 + h / 2; });
      bars.forEach((b, i) => { const full = .35 + i * .3, h = (i < 2 ? full : full * (i - 2 < k ? 1 : i - 2 > k ? 0 : ease((u - .9) / .1))) + .02; b.scale.y = h; b.position.y = 2.6 + h / 2; });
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
    v.g.traverse(o => { if (o.isMesh) o.castShadow = !!o.material.isMeshStandardMaterial && !o.material.transparent; });   // text cards and glass cast none
    plinth.receiveShadow = true; v.g.add(plinth);
    if (future) v.g.traverse(o => { if (o.material && o.material !== plinth.material) { o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity ?? 1, .7); } });
    return v;
  };
})();
