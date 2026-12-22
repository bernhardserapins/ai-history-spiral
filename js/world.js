// The world: a ribbon that climbs in a spiral, one stage per milestone standing on it, and the grains
// that carry one scene into the next. WORLD.go(i) travels; WORLD.frame(dt) draws.
// Positions along the ribbon are counted in milestones (s). -1 is the opening view, N the ending view.
(function () {
const { V3, L, clamp, lerp, smooth, rng } = K;
const ST = .52, RI = 2.53, R0 = 12.8, WD = 5.3;       // turn per milestone (radians), climb, radius and width of the ribbon
const WORLD = window.WORLD = { ST, RI, R0 };
let N, NOW, E, M, S, cam, reduce, lite, W = 1, H = 1, narrow = false, free = { x: 0, y: 0, w: 1, h: 1 };
const stages = [];

const frameAt = (s, m = new THREE.Matrix4()) => { const a = -s * ST, c = Math.cos(a), n = Math.sin(a); return m.set(n, 0, c, c * R0, 0, 1, 0, s * RI, -c, 0, n, n * R0, 0, 0, 0, 1); };

// ---------- stages, built when first needed ----------
const NG = () => lite ? 22000 : 90000;   // grains per scene
const count = i => Math.round(NG() * .055 * Math.pow(1 / .055, clamp(i / Math.max(1, NOW))));   // a handful in 1943, a storm today
function build(i) {
  if (stages[i]) return stages[i];
  const def = STAGES[M[i].v], g = new THREE.Group(), st = { i, def, g, mats: {}, t: 0, u: { dis: { value: new THREE.Vector4() }, box: { value: new THREE.Vector4(-3, 6, 3, 0) }, inv: { value: new THREE.Matrix4() }, fade: { value: 1 }, time: { value: 0 } } };
  K.begin(st); st.tick = def.build(K, g, st) || (() => {}); K.begin(null);
  frameAt(i, g.matrix); g.matrixAutoUpdate = false; g.updateMatrixWorld(true); st.u.inv.value.copy(g.matrix).invert(); st.frame = g.matrix.clone();
  st.tick(0); g.updateMatrixWorld(true); sample(st, NG()); g.visible = false; S.add(g); stages[i] = st; return st;
}
// The solid parts of a scene as they stand now: [mesh, instance or -1]
const solid = st => { const a = []; st.g.traverse(o => { if (!o.isMesh || !o.material || o.userData.nograin || o.material.userData.soft) return; for (let p = o; p && p !== st.g; p = p.parent) if (!p.visible) return; if (o.isInstancedMesh) for (let k = 0; k < o.count; k++) a.push([o, k]); else a.push([o, -1]); }); return a; };
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), tint = new THREE.Color();
const pixels = new WeakMap(), look = tex => { let p = pixels.get(tex); if (!p) { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d'); try { x.drawImage(tex.image, 0, 0, 48, 48); p = x.getImageData(0, 0, 48, 48).data; } catch (e) { p = new Uint8ClampedArray(48 * 48 * 4).fill(200); } pixels.set(tex, p); } return p; };
const lin = v => { v /= 255; return v < .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
// Scatter n grains over the surfaces of a scene. Each remembers its part, so it can be placed again after the part has moved.
function sample(st, n) {
  const list = solid(st), tri = new Map(), parts = [], rnd = rng(17 + st.i), a = V3(), b = V3(), c = V3(), bb = new THREE.Box3(); let total = 0;
  for (const [o, k] of list) {
    let T = tri.get(o.geometry);
    if (!T) { const p = o.geometry.attributes.position, ix = o.geometry.index, f = ix ? ix.count / 3 : p.count / 3, cum = new Float32Array(f); let s = 0; for (let j = 0; j < f; j++) { const q = j * 3, i0 = ix ? ix.getX(q) : q, i1 = ix ? ix.getX(q + 1) : q + 1, i2 = ix ? ix.getX(q + 2) : q + 2; a.fromBufferAttribute(p, i0); b.fromBufferAttribute(p, i1).sub(a); c.fromBufferAttribute(p, i2).sub(a); s += b.cross(c).length() / 2; cum[j] = s; } tri.set(o.geometry, T = { cum, s }); }
    m1.multiplyMatrices(st.u.inv.value, o.matrixWorld); if (k >= 0) { o.getMatrixAt(k, m2); m1.multiply(m2); }
    const e = m1.elements, sc = Math.cbrt(Math.abs(m1.determinant())); let area = T.s;
    { const sx = Math.hypot(e[0], e[1], e[2]), sy = Math.hypot(e[4], e[5], e[6]), sz = Math.hypot(e[8], e[9], e[10]); area *= (sx * sy + sy * sz + sx * sz) / 3; if (area < 1e-5) continue; }
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bb.union(o.geometry.boundingBox.clone().applyMatrix4(m1));
    area = Math.pow(area, .85) * (o.userData.grain ?? 1); total += area; parts.push({ o, k, T, area });
  }
  const g = st.grain = { n, parts, part: new Uint16Array(n), l: new Float32Array(n * 3), ln: new Float32Array(n * 3), pos: new THREE.BufferAttribute(new Float32Array(n * 3), 3), nor: new THREE.BufferAttribute(new Int8Array(n * 3), 3, true), col: new THREE.BufferAttribute(new Uint8Array(n * 3), 3, true), area: total };
  const slots = new Uint32Array(n); for (let i = 0; i < n; i++) slots[i] = i; for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), q = slots[i]; slots[i] = slots[j]; slots[j] = q; }
  let at = 0, acc = 0; const uv = new THREE.Vector2();
  parts.forEach((P, pi) => { acc += P.area; const end = pi === parts.length - 1 ? n : Math.min(n, Math.round(acc / total * n)), { o, k, T } = P, p = o.geometry.attributes.position, q = o.geometry.attributes.normal, ix = o.geometry.index, vc = o.material.vertexColors && o.geometry.attributes.color, mt = Array.isArray(o.material) ? o.material[0] : o.material;
    tint.copy(mt.color || tint.set(1, 1, 1)); if (mt.emissive && mt.emissiveIntensity && !mt.emissiveMap) tint.add(mt.emissive.clone().multiplyScalar(mt.emissiveIntensity)); if (k >= 0 && o.instanceColor) { const ic = o.instanceColor; tint.r *= ic.getX(k); tint.g *= ic.getY(k); tint.b *= ic.getZ(k); }
    const px = mt.map && o.geometry.attributes.uv && look(mt.map), dark = mt.opacity < .5 ? .5 : 1;
    for (; at < end; at++) { const x = rnd() * T.s; let lo = 0, hi = T.cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (T.cum[m] < x) lo = m + 1; else hi = m; }
      const j = lo * 3, i0 = ix ? ix.getX(j) : j, i1 = ix ? ix.getX(j + 1) : j + 1, i2 = ix ? ix.getX(j + 2) : j + 2; let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; } const w = 1 - u - v, s = slots[at], s3 = s * 3;
      g.part[s] = pi; for (let d = 0; d < 3; d++) { g.l[s3 + d] = p.array[i0 * p.itemSize + d] * w + p.array[i1 * p.itemSize + d] * u + p.array[i2 * p.itemSize + d] * v; g.ln[s3 + d] = q.array[i0 * 3 + d]; }
      let r = tint.r, gg = tint.g, bl = tint.b; if (vc) { r *= vc.array[i0 * vc.itemSize]; gg *= vc.array[i0 * vc.itemSize + 1]; bl *= vc.array[i0 * vc.itemSize + 2]; }
      if (px) { const uvs = o.geometry.attributes.uv; uv.set(uvs.getX(i0) * w + uvs.getX(i1) * u + uvs.getX(i2) * v, uvs.getY(i0) * w + uvs.getY(i1) * u + uvs.getY(i2) * v); if (mt.map.repeat) { uv.x *= mt.map.repeat.x; uv.y *= mt.map.repeat.y; } const xx = Math.floor((uv.x - Math.floor(uv.x)) * 47.99), yy = Math.floor((1 - (uv.y - Math.floor(uv.y))) * 47.99), z = (clamp(yy, 0, 47) * 48 + xx) * 4; r *= lin(px[z]); gg *= lin(px[z + 1]); bl *= lin(px[z + 2]); }
      g.col.array[s3] = 255 * Math.sqrt(clamp(r * dark)); g.col.array[s3 + 1] = 255 * Math.sqrt(clamp(gg * dark)); g.col.array[s3 + 2] = 255 * Math.sqrt(clamp(bl * dark)); } });
  g.byX = g.byY = null; st.box = bb; const sz = bb.getSize(V3()); st.u.box.value.set(bb.min.x, Math.max(.1, sz.x), Math.max(.1, bb.max.y), 0); settle(st);
}
// Put the grains where their parts are at this moment (local to the stage).
function settle(st) {
  const g = st.grain, e = [], q = []; st.g.updateMatrixWorld(true);
  g.parts.forEach(({ o, k }) => { m1.multiplyMatrices(st.u.inv.value, o.matrixWorld); if (k >= 0) { o.getMatrixAt(k, m2); m1.multiply(m2); } e.push(m1.elements.slice()); q.push(new THREE.Matrix3().getNormalMatrix(m1).elements.slice()); });
  const P = g.pos.array, Q = g.nor.array;
  for (let i = 0, j = 0; i < g.n; i++, j += 3) { const m = e[g.part[i]], r = q[g.part[i]], x = g.l[j], y = g.l[j + 1], z = g.l[j + 2]; P[j] = m[0] * x + m[4] * y + m[8] * z + m[12]; P[j + 1] = m[1] * x + m[5] * y + m[9] * z + m[13]; P[j + 2] = m[2] * x + m[6] * y + m[10] * z + m[14];
    const a = g.ln[j], b = g.ln[j + 1], c = g.ln[j + 2]; let nx = r[0] * a + r[3] * b + r[6] * c, ny = r[1] * a + r[4] * b + r[7] * c, nz = r[2] * a + r[5] * b + r[8] * c; const l = 127 / (Math.hypot(nx, ny, nz) || 1); Q[j] = nx * l; Q[j + 1] = ny * l; Q[j + 2] = nz * l; }
  g.pos.needsUpdate = g.nor.needsUpdate = true;
}

// ---------- the grains in flight ----------
let grains, loose;   // loose: grains lying on the ribbon, used when a scene is entered from the opening view
function makeGrains() {
  const vs = `attribute vec3 aP, aN, aC, bP, bN, bC, r; uniform float f, sA, sB, px, sizeA, sizeB, dir, sp, look; uniform vec4 boxA, boxB; varying vec3 c, nn; varying float vz;
  ${K.DIS}
  const float ST = ${ST}, RI = ${RI}, R0 = ${R0.toFixed(2)};
  vec3 turn(float s, vec3 l){ float a = -s*ST; return vec3(sin(a),0.,-cos(a))*l.x + vec3(0.,l.y,0.) + vec3(cos(a),0.,sin(a))*l.z; }
  void main(){
    float td = leaves(aP, boxA, dir, r.x) - .012, ta = max(td + .2, lands(bP, boxB, r.y) + .012), u = clamp((f-td)/(ta-td), 0., 1.), w = sin(u*3.14159), e = u*u*(3.-2.*u);
    float s = mix(sA, sB, e), k = pow(w, .8);
    vec3 l = mix(aP, bP, e), way = vec3(0., 2.1 + 1.2*w, .4);
    float lane = floor(r.z*4.), tw = u*7. + lane*1.571 + (r.x-.5)*1.3, rr = (.55 + r.y*r.y*1.5)*(.8+.2*sin(lane*2.+u*5.));
    vec3 st = way + vec3((r.z-.5)*2.6, sin(tw)*rr, cos(tw)*rr*1.1);
    l = mix(l, st, k*sp);
    vec3 p = turn(s, l) + vec3(cos(-s*ST)*R0, s*RI, sin(-s*ST)*R0);
    nn = normalize(normalMatrix*turn(s, normalize(mix(aN, bN, e) + vec3(0.,.001,0.))*(1.-.8*w))); 
    c = mix(aC*aC, bC*bC, smoothstep(.3,.7,u + (r.x-.5)*.3)); c = mix(c, c*(.85+.3*r.z), .8);
    float sz = mix(sizeA, sizeB, u)*(.75+.5*r.y)*(1.+.35*w);
    if (f < td || f > ta + .02) sz = 0.;
    vec4 q = viewMatrix*vec4(p,1.); q.z += sz; vz = -q.z; gl_Position = sz > 0. ? projectionMatrix*q : vec4(2.,2.,2.,1.); gl_PointSize = 2.*sz*px/max(.1,-q.z);
  }`;
  const fs = `varying vec3 c, nn; varying float vz; uniform vec3 ld, sc, sk;
  void main(){ vec2 q = gl_PointCoord*2.-1.; q.y = -q.y; float d = dot(q,q); if (d>1.) discard; vec3 g = vec3(q, sqrt(1.-d)), n = normalize(nn*1.25+g*.75); float s = max(dot(n,ld),0.), k = .5+.5*n.y; vec3 h = normalize(ld+vec3(0.,0.,1.));
    gl_FragColor = vec4(c*(s*sc*.8 + sk*(.45 + .35*k)) + pow(max(dot(normalize(nn+g*.5),h),0.),40.)*.16, 1.);
    #include <tonemapping_fragment>
    #include <encodings_fragment>
  }`;
  const n = NG(), r = new Float32Array(n * 3), rnd = rng(29); for (let i = 0; i < n * 3; i++) r[i] = rnd();
  const u = {}; for (const k of ['f', 'sA', 'sB', 'px', 'sizeA', 'sizeB', 'dir', 'sp', 'look']) u[k] = { value: 1 }; u.boxA = { value: new THREE.Vector4() }; u.boxB = { value: new THREE.Vector4() }; u.ld = { value: V3() }; u.sc = { value: new THREE.Color() }; u.sk = { value: new THREE.Color() };
  grains = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: fs })); grains.frustumCulled = false; grains.visible = false; grains.r = new THREE.BufferAttribute(r, 3); S.add(grains);
  const l = { pos: new THREE.BufferAttribute(new Float32Array(n * 3), 3), nor: new THREE.BufferAttribute(new Int8Array(n * 3), 3, true), col: new THREE.BufferAttribute(new Uint8Array(n * 3), 3, true), area: 60 };
  for (let i = 0; i < n; i++) { l.pos.array.set([(rnd() - .5) * 13, .14, (rnd() - .5) * WD], i * 3); l.nor.array.set([0, 127, 0], i * 3); } loose = { grain: l, u: { box: { value: new THREE.Vector4(-6.5, 13, 2, 0) } } };
}
// The order in which grains leave (along x) or land (from the ground up). Pairing the two orders makes the
// first to lift off the first to arrive, so the grains travel as a stream and not as a cloud.
const order = (X, key, d, sign) => { const g = X.grain; if (!g[key + sign]) { const n = NG(), v = new Float32Array(n), ix = new Uint32Array(n), P = g.pos.array; for (let i = 0; i < n; i++) { ix[i] = i; v[i] = sign * P[i * 3 + d] + (grains.r.array[i * 3] - .5) * .12; } g[key + sign] = ix.sort((a, b) => v[a] - v[b]); } return g[key + sign]; };
let buf = null, slot = null;
function weave(A, B, dir) {
  const n = NG(), oa = order(A, 'byX', 0, -dir), ob = order(B, 'byY', 1, 1);
  if (!buf) { buf = {}; for (const k of 'ab') { buf[k + 'P'] = new THREE.BufferAttribute(new Float32Array(n * 3), 3); buf[k + 'N'] = new THREE.BufferAttribute(new Int8Array(n * 3), 3, true); buf[k + 'C'] = new THREE.BufferAttribute(new Uint8Array(n * 3), 3, true); } slot = new Uint32Array(n); const r = rng(41); for (let i = 0; i < n; i++) slot[i] = i; for (let i = n - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), q = slot[i]; slot[i] = slot[j]; slot[j] = q; } }
  for (const [k, X, o] of [['a', A, oa], ['b', B, ob]]) for (const [q, src] of [['P', X.grain.pos], ['N', X.grain.nor], ['C', X.grain.col]]) { const d = buf[k + q].array, s = src.array; for (let i = 0; i < n; i++) { const x = slot[i] * 3, y = o[i] * 3; d[x] = s[y]; d[x + 1] = s[y + 1]; d[x + 2] = s[y + 2]; } buf[k + q].needsUpdate = true; }
}
function link(A, B, a, b, dir) {   // grains from scene A to scene B, standing at a and b on the ribbon
  const g = new THREE.BufferGeometry(), u = grains.material.uniforms, i = clamp(Math.max(A.i ?? 0, B.i ?? 0), 0, N - 1), j = clamp(Math.min(A.i ?? i, B.i ?? i), 0, N - 1), n = Math.round(Math.sqrt(count(i) * count(j)));
  const paint = (X, s) => { if (X !== loose) return; const c = L(E[M[clamp(Math.round(s), 0, N - 1)].e].c), k = X.grain.col.array; for (let q = 0; q < k.length; q += 3) { k[q] = 255 * Math.sqrt(c.r); k[q + 1] = 255 * Math.sqrt(c.g); k[q + 2] = 255 * Math.sqrt(c.b); } X.grain.col.needsUpdate = true; }; paint(A, a); paint(B, b);
  weave(A, B, dir); for (const k in buf) g.setAttribute(k, buf[k]); g.setAttribute('r', grains.r); g.setAttribute('position', buf.aP); g.setDrawRange(0, n);
  grains.geometry = g; u.sA.value = a; u.sB.value = b; u.dir.value = dir; u.sp.value = .86; const size = X => clamp(1.15 * Math.sqrt(X.grain.area / n / Math.PI), .014, .085); u.sizeA.value = size(A); u.sizeB.value = size(B); u.boxA.value.copy(A.u.box.value); u.boxB.value.copy(B.u.box.value);
}

// ---------- the ribbon, the years printed on it, and a small copy of every scene ----------
let ribbon, years, minis = [], RU;
function makeRibbon() {
  const seg = 1500, a0 = -2.6, a1 = N + 1.4, pos = [], col = [], idx = [], sv = [], c = new THREE.Color(), c2 = new THREE.Color();
  for (let i = 0; i <= seg; i++) { const s = a0 + (a1 - a0) * i / seg, k = clamp(s, 0, N - 1.001), q = Math.floor(k), f = smooth(.35, .65, k - q); c.copy(L(E[M[q].e].c)).lerp(c2.copy(L(E[M[Math.min(N - 1, q + 1)].e].c)), f);
    const w = WD * Math.min(1, (s - a0) / 2.4 + .02) * Math.min(1, (a1 - s) / 1.6 + .02), th = .15, a = -s * ST;
    for (const [r, y] of [[-w / 2, 0], [w / 2, 0], [w / 2, 0], [w / 2, -th], [w / 2, -th], [-w / 2, -th], [-w / 2, -th], [-w / 2, 0]]) { pos.push(Math.cos(a) * (R0 + r), s * RI + y, Math.sin(a) * (R0 + r)); col.push(c.r, c.g, c.b); sv.push(s); }
    if (i < seg) for (let e = 0; e < 4; e++) { const p = i * 8 + e * 2, b = p + 8; idx.push(p, p + 1, b, b, p + 1, b + 1); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('sv', new THREE.Float32BufferAttribute(sv, 1)); g.setIndex(idx); g.computeVertexNormals();
  RU = { grow: { value: 99 }, gone: { value: 0 }, far: { value: new THREE.Vector2(60, 110) }, cut: { value: NOW + .5 } };
  const patch = m => { m.onBeforeCompile = sh => { Object.assign(sh.uniforms, { grow: RU.grow, gone: RU.gone, far: RU.far, cut: RU.cut });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float sv; varying float vs; varying vec3 vw;').replace('#include <project_vertex>', '#include <project_vertex>\n vs = sv; vw = (modelMatrix*vec4(transformed,1.)).xyz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vs; varying vec3 vw; uniform float grow, gone, cut; uniform vec2 far;\n' + K.DIS).replace('#include <clipping_planes_fragment>', 'if (vs > grow || (vs > cut && fract((vs-cut)*2.6) > .66)) discard; if (gone > 0. && dh(floor(vw*9.)) < gone*1.02) discard;').replace('#include <encodings_fragment>', 'gl_FragColor.a *= 1. - smoothstep(far.x, far.y, length(vViewPosition));\n#include <encodings_fragment>'); }; return m; };
  const mat = patch(new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: .36, clearcoat: .7, clearcoatRoughness: .25, side: THREE.DoubleSide, transparent: true }));
  ribbon = new THREE.Mesh(g, mat); ribbon.receiveShadow = true; ribbon.castShadow = true; ribbon.frustumCulled = false; S.add(ribbon);
  // the years, lying flat along the outer edge
  const cw = 256, ch = 104, cols = 6, rows = Math.ceil(N / cols), map = K.canvas(cw * cols, ch * rows, x => { x.clearRect(0, 0, cw * cols, ch * rows); x.font = K.font(88, 800, 125); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; M.forEach((m, i) => x.fillText(m.y, (i % cols + .5) * cw, (Math.floor(i / cols) + .55) * ch, cw - 6)); });
  const P = [], T = [], Vv = [], I = [], NN = []; M.forEach((m, i) => { const w = 2.1, h = .86, q = 8, u0 = (i % cols) / cols, v1 = 1 - Math.floor(i / cols) / rows; for (let k = 0; k <= q; k++) { const s = i + (k / q - .5) * w / (R0 * ST), a = -s * ST; for (const e of [0, 1]) { const r = R0 + WD / 2 - .18 - (1 - e) * h; P.push(Math.cos(a) * r, s * RI + .02, Math.sin(a) * r); NN.push(0, 1, 0); T.push(u0 + k / q / cols, v1 - (e ? 1 : 0) / rows); Vv.push(i); } if (k < q) { const b = Vv.length - 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } } });
  const yg = new THREE.BufferGeometry(); yg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); yg.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); yg.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); yg.setAttribute('sv', new THREE.Float32BufferAttribute(Vv, 1)); yg.setIndex(I);
  years = new THREE.Mesh(yg, patch(new THREE.MeshStandardMaterial({ map, transparent: true, roughness: .5, side: THREE.DoubleSide, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))); years.frustumCulled = false; years.renderOrder = 2; S.add(years);
  // small copies of the scenes, made by tools/build-minis.js
  const B = window.AI_MINIS || {}, un = (s, T) => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return new T(a.buffer); };
  const mm = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .34, side: THREE.DoubleSide });
  M.forEach((m, i) => { const d = B[m.v]; if (!d) return; const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.BufferAttribute(un(d.p, Int16Array), 3, true)); q.setAttribute('color', new THREE.BufferAttribute(un(d.c, Uint8Array), 3, true)); q.setIndex(new THREE.BufferAttribute(un(d.i, Uint16Array), 1)); q.computeVertexNormals();
    const o = new THREE.Mesh(q, mm); o.castShadow = o.receiveShadow = true; frameAt(i, m1); o.position.setFromMatrixPosition(m1); o.rotation.y = Math.PI / 2 + i * ST; o.k = d.s; o.i = i; S.add(o); minis.push(o); });
}
// One light mesh of a scene for the opening view: solid parts merged, then simplified by snapping points to a grid.
WORLD.mini = i => {
  const st = build(i); st.g.visible = true; st.tick(st.def.still ?? 4); st.g.updateMatrixWorld(true);
  const list = st.def.mini ? st.def.mini(K, st).map(o => { o.updateMatrixWorld(true); o.matrixWorld.premultiply(st.g.matrixWorld); return [o, -1]; }) : solid(st), p = [], q = [], c = [], a = V3(), b = V3(), n3 = new THREE.Matrix3(), bb = new THREE.Box3();
  const skip = st.def.miniSkip || (() => false);
  for (const [o, k] of list) { if (o.userData.nomini || skip(o)) continue; m1.multiplyMatrices(st.u.inv.value, o.matrixWorld); if (k >= 0) { if (o.count > 900 && k % 3) continue; o.getMatrixAt(k, m2); m1.multiply(m2); if (Math.abs(m1.determinant()) < 1e-9) continue; } n3.getNormalMatrix(m1);
    const P = o.geometry.attributes.position, Q = o.geometry.attributes.normal, ix = o.geometry.index, vc = o.material.vertexColors && o.geometry.attributes.color, uv = o.geometry.attributes.uv, px = o.material.map && uv && look(o.material.map), rp = o.material.map && o.material.map.repeat;
    tint.copy(o.material.color); if (k >= 0 && o.instanceColor) { tint.r *= o.instanceColor.getX(k); tint.g *= o.instanceColor.getY(k); tint.b *= o.instanceColor.getZ(k); } if (o.material.emissive && !o.material.emissiveMap) tint.add(o.material.emissive.clone().multiplyScalar(o.material.emissiveIntensity));
    const n = ix ? ix.count : P.count; for (let j = 0; j < n; j++) { const v = ix ? ix.getX(j) : j; a.fromBufferAttribute(P, v).applyMatrix4(m1); b.fromBufferAttribute(Q, v).applyMatrix3(n3).normalize(); bb.expandByPoint(a); p.push(a.x, a.y, a.z); q.push(b.x, b.y, b.z);
      let r = tint.r, g = tint.g, l = tint.b; if (vc) { r *= vc.getX(v); g *= vc.getY(v); l *= vc.getZ(v); } if (px) { const x = Math.floor((((uv.getX(v) * rp.x) % 1 + 1) % 1) * 46) , y = Math.floor((1 - (((uv.getY(v) * rp.y) % 1 + 1) % 1)) * 46), z = (clamp(y, 1, 46) * 48 + clamp(x, 1, 46)) * 4; r *= lin(px[z]); g *= lin(px[z + 1]); l *= lin(px[z + 2]); } c.push(clamp(r), clamp(g), clamp(l)); } }
  { const dx = -(bb.min.x + bb.max.x) / 2, dz = -(bb.min.z + bb.max.z) / 2, dy = bb.min.y < -.25 || bb.min.y > .6 ? -bb.min.y : 0; for (let j = 0; j < p.length; j += 3) { p[j] += dx; p[j + 1] += dy; p[j + 2] += dz; } bb.translate(V3(dx, dy, dz)); }
  const sz = bb.getSize(V3()), R = Math.max(-bb.min.x, bb.max.x, bb.max.y, -bb.min.z, bb.max.z), LIM = st.def.miniMax || 1500, id = new Int32Array(p.length / 3); let map, op, oc, oi, cell = Math.max(sz.x, sz.y * .8, sz.z * .7) / (st.def.miniGrid || 46) * .87;
  do { cell *= 1.15; map = new Map(); op = []; oc = []; oi = [];
  for (let v = 0; v < id.length; v++) { const j = v * 3, key = [Math.round(p[j] / cell), Math.round(p[j + 1] / cell), Math.round(p[j + 2] / cell), Math.round(q[j] * 1.3), Math.round(q[j + 1] * 1.3), Math.round(q[j + 2] * 1.3), Math.round(c[j] * 6), Math.round(c[j + 1] * 6), Math.round(c[j + 2] * 6)].join(); let k = map.get(key); if (k === undefined) { k = op.length; map.set(key, k); op.push([0, 0, 0, 0]); oc.push([0, 0, 0]); } id[v] = k; for (let d = 0; d < 3; d++) { op[k][d] += p[j + d]; oc[k][d] += c[j + d]; } op[k][3]++; } } while (op.length > LIM && !st.def.mini);
  const seen = new Set(); for (let j = 0; j < id.length; j += 3) { const x = id[j], y = id[j + 1], z = id[j + 2]; if (x === y || y === z || x === z) continue; const k = [x, y, z].sort((s, t) => s - t).join(); if (seen.has(k)) continue; seen.add(k); oi.push(x, y, z); }
  const b64 = t => { const u = new Uint8Array(t.buffer); let s = ''; for (let i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s); };
  const pp = new Int16Array(op.length * 3), cc = new Uint8Array(op.length * 3); op.forEach((o, k) => { for (let d = 0; d < 3; d++) { pp[k * 3 + d] = Math.round(o[d] / o[3] / R * 32767); cc[k * 3 + d] = Math.round(oc[k][d] / o[3] * 255); } });
  return { verts: op.length, tris: oi.length / 3, p: b64(pp), c: b64(cc), i: b64(new Uint16Array(oi)), s: +(R * Math.min(4.9 / Math.max(2, 2 * Math.max(-bb.min.x, bb.max.x)), 3.6 / Math.max(1, bb.max.y))).toFixed(3) };
};

// ---------- cameras ----------
const tan = f => Math.tan(f * Math.PI / 360);
const P0 = V3(), A0 = V3(), P1 = V3(), A1 = V3(), va = {}, vb = {}, vv = {};
// The camera of a scene, moved back if the window is too narrow for it, and centred in the free part of the screen.
function shot(st, t, out) {
  const c = typeof st.def.cam === 'function' ? st.def.cam(t) : st.def.cam; P0.set(...c.p); A0.set(...c.at); const d = P0.distanceTo(A0), hh = 2 * d * tan(c.fov), asp = W / H; let s, ox, oy;
  if (narrow) { const nw = c.w || hh * 1.1, nh = c.h || hh * .62; s = Math.max(nw / (hh * free.w / H), nh / (hh * free.h / H)); ox = .5 - (free.x + free.w / 2) / W; oy = .5 - (free.y + free.h / 2) / H; ox += (c.nx || 0); oy += (c.ny || 0); }
  else { s = Math.max(1, (c.asp || 1.5) / asp); ox = (c.ox || 0) + .1 * WORLD.open * (c.open ?? 1); oy = c.oy || 0; }
  out.p = (out.p || V3()).copy(P0).sub(A0).multiplyScalar(s).add(A0); out.at = (out.at || V3()).copy(A0); out.fov = c.fov; out.ox = ox; out.oy = oy; out.focus = (c.focus || d) + d * (s - 1); out.ap = (st.def.lens ?? .04) * (c.lens ?? 1); out.exp = st.def.exposure || 1; return out;
}
// Views of the whole spiral. ang turns slowly by itself.
WORLD.turn = 0;
function wide(end, out) {
  const asp = W / H, fov = narrow ? 46 : 40; let a, d, y, ly;
  if (end) { a = -(N - 1) * ST - .5 + WORLD.turn; d = narrow ? 112 : Math.max(88, 120 / asp); y = N * RI * .5 + 34; ly = N * RI * (narrow ? .56 : .635); } else { a = .62 + WORLD.turn; d = narrow ? 70 : 58; y = narrow ? 22 : 14; ly = narrow ? 34 : 23.5; }
  out.p = (out.p || V3()).set(Math.cos(a) * d, y, Math.sin(a) * d); out.at = (out.at || V3()).set(0, ly, 0); out.fov = fov; out.ox = narrow ? (end ? 0 : -.2) : end ? -.17 : -.215; out.oy = narrow ? (end ? .1 : .02) : 0; out.focus = d - R0; out.ap = .012; out.exp = 1.1; return out;
}
const WIDE = { sky: ['#cfe2ec', '#e2edf2', '#eeeff0', '#f6f3ee'], env: ['#ffffff', '#d8e8f0', '#f1e4d6', '#ffe3cf', .2], hemi: ['#eaf5fb', '#f3e4d6', .62], sun: ['#fff0dc', 1.3, [6, 30, 34], 26, 7], year: '#ffffff' };
const FINAL = Object.assign({}, WIDE, { sky: ['#bcd9e8', '#dcebf2', '#f4ece4', '#fbdcc4'] });

// ---------- state and travel ----------
let at = -1, trip = null, want = -1, time = 0, still = false, intro = 0; WORLD.open = 0; WORLD.px = 0; WORLD.py = 0; let pxs = 0, pys = 0;
const view = {}, world = s => s < 0 || s >= N;
WORLD.go = i => { want = clamp(i, -1, N); };
WORLD.jump = i => { want = at = clamp(i, -1, N); trip = null; if (!world(at)) { const st = build(at); st.t = 0; } arrive(); };
WORLD.on = { leave() {}, arrive() {}, pass() {} };
function arrive() { stages.forEach((s, k) => { if (s && k !== at) s.g.visible = false; }); if (!world(at)) { const st = stages[at]; st.t = 0; st.lastCue = undefined; } K.live = world(at) ? null : stages[at]; WORLD.on.arrive(at); }
function start(b) {
  const a = at, A = world(a) ? null : stages[a], B = world(b) ? null : build(b), n = Math.abs(b - a);
  if (A) { A.g.updateMatrixWorld(true); settle(A); } if (B) { B.tick(0); B.g.updateMatrixWorld(true); settle(B); }
  trip = { a, b, A, B, f: 0, T: reduce ? .01 : !A || !B ? 3.4 : n === 1 ? 3 : Math.min(4.6, 3 + n * .1), dir: b > a ? 1 : -1 };
  if (A || B) link(A || loose, B || loose, A ? a : clamp(b + (b > a ? -.2 : .2), -.5, N - .5), B ? b : clamp(a, 0, N - 1), trip.dir);
  ENG.rest(); WORLD.on.leave(a, b);
}
WORLD.scrub = f => { if (trip) { trip.hand = clamp(f); } }; WORLD.release = keep => { if (!trip) return; trip.hand = undefined; if (!keep) { trip.undo = true; } };
WORLD.begin = b => { if (!trip) { want = b; if (b !== at) start(b); } return !!trip; };
Object.defineProperties(WORLD, { at: { get: () => at }, want: { get: () => want }, trip: { get: () => trip }, time: { get: () => time } });

const cyl = (p, q) => { q.a = Math.atan2(p.z, p.x); q.r = Math.hypot(p.x, p.z); q.y = p.y; return q; }, ca = {}, cb = {}, frameNow = new THREE.Matrix4(), tmp = V3(), tmq = V3();
const mixView = (a, b, k, out) => { for (const q of ['fov', 'ox', 'oy', 'focus', 'ap', 'exp']) out[q] = lerp(a[q], b[q], k); return out; };
const toWorld = (v, st) => { v.p.applyMatrix4(st.frame); v.at.applyMatrix4(st.frame); return v; };
function scene(st, on) { st.g.visible = on; return st; }
WORLD.sky = () => {};
let lit = null; const lightFor = (def, frame, shade) => { const key = def; if (lit !== key || shade !== lightFor.s) { ENG.light(def, frame, shade); lit = key; lightFor.s = shade; } };

WORLD.frame = dt => {
  time += dt; const cam = ENG.cam; intro = Math.min(1, intro + dt / 3.6); if (reduce) intro = 1;
  if (!trip && want !== at) start(want);
  let air = 0, focus, v = view, pan = 1;   // air: how much of the ribbon shows (0 on a stage, 1 in between)
  if (trip) {
    const T = trip;
    if (T.hand !== undefined) T.f = lerp(T.f, T.hand, .35); else if (T.undo) { T.f -= dt / .9; } else T.f += dt / T.T * (want !== T.b ? 2.6 : 1);
    if (T.undo && T.f <= 0) { want = at = T.a; trip = null; const st = world(at) ? null : stages[at]; if (st) { st.u.dis.value.x = 0; st.u.fade.value = 1; } if (T.B) T.B.g.visible = false; grains.visible = false; WORLD.on.back(at); return WORLD.frame(0); }
    if (T.f >= 1) { const next = want; at = T.b; trip = null; for (const X of [T.A, T.B]) if (X) { X.u.dis.value.x = 0; X.u.fade.value = 1; } grains.visible = false; want = at; arrive(); want = next; return WORLD.frame(0); }
    const f = clamp(T.f, 0, 1), m = smooth(.06, .94, f); air = smooth(.08, .34, f) * (1 - smooth(.66, .92, f)); if (!T.A) air = Math.max(air, 1 - smooth(.3, .9, f)); if (!T.B) air = Math.max(air, smooth(.1, .5, f));
    if (T.A) { shot(T.A, T.A.t, va); T.A.t += dt; if (f < .5) T.A.tick(still ? T.A.def.still ?? 4 : T.A.t); T.A.u.time.value = time; } else wide(T.a >= N, va);
    if (T.B) { shot(T.B, 0, vb); T.B.u.time.value = time; } else wide(T.b >= N, vb);
    mixView(va, vb, m, v); v.p = v.p || V3(); v.at = v.at || V3();
    const bump = Math.sin(Math.PI * m), far = Math.min(1, Math.abs(T.b - T.a) / 14);
    if (T.A && T.B) { const s = lerp(T.a, T.b, m); frameAt(s, frameNow); v.at.copy(va.at).lerp(vb.at, m); v.at.y = lerp(v.at.y, 2.1, bump * .8); v.p.copy(va.p).lerp(vb.p, m); tmp.copy(v.p).sub(v.at).multiplyScalar(1 + bump * ((narrow ? .75 : .85) + far * 2.4)); tmp.y += bump * (2.6 + far * 7); tmp.x += bump * -T.dir * 2.2; v.p.copy(v.at).add(tmp); v.p.applyMatrix4(frameNow); v.at.applyMatrix4(frameNow); v.focus = v.p.distanceTo(v.at); v.ap = lerp(v.ap, .02, bump); v.ox *= 1 - bump * .6; }
    else { if (T.A) toWorld(va, T.A); if (T.B) toWorld(vb, T.B); cyl(va.p, ca); cyl(vb.p, cb); let da = cb.a - ca.a; da -= Math.round(da / 6.28319) * 6.28319; const e = smooth(0, 1, m), a = ca.a + da * e, r = lerp(ca.r, cb.r, e), y = lerp(ca.y, cb.y, smooth(0, .8, m)); v.p.set(Math.cos(a) * r, y, Math.sin(a) * r); v.at.copy(va.at).lerp(vb.at, smooth(0, .75, m)); if (!T.A) v.at.copy(va.at).lerp(vb.at, smooth(0, .6, m)); v.focus = v.p.distanceTo(v.at); }
    // the scenes: one comes apart, the other takes shape
    if (T.A) { scene(T.A, f < .5); T.A.u.dis.value.set(1, f, T.dir, 0); T.A.u.fade.value = 1 - smooth(.1, .36, f); }
    if (T.B) { scene(T.B, f > .5); T.B.u.dis.value.set(-1, f, T.dir, 0); T.B.u.fade.value = smooth(.66, .95, f); }
    grains.visible = true; const u = grains.material.uniforms; u.f.value = f; u.px.value = K.px.value;
    const near = f < .5 ? T.A : T.B, def = near ? near.def : f < .5 ? (T.a >= N ? FINAL : WIDE) : (T.b >= N ? FINAL : WIDE); frameAt(lerp(clamp(T.a, 0, N - 1), clamp(T.b, 0, N - 1), m), frameNow);
    lightFor(def, near ? near.frame : new THREE.Matrix4(), Math.round(100 * (near ? near.u.fade.value : smooth(0, 1, Math.abs(f - .5) * 2))) / 100);
    WORLD.sky(world(T.a) ? (T.a >= N ? FINAL : WIDE) : T.A.def, world(T.b) ? (T.b >= N ? FINAL : WIDE) : T.B.def, smooth(.2, .8, f), T);
    WORLD.on.pass(T, f);
  } else if (world(at)) {
    air = 1; wide(at >= N, v); const def = at >= N ? FINAL : WIDE; lightFor(def, new THREE.Matrix4(), 1); WORLD.sky(def, def, 0); if (!reduce) WORLD.turn += dt * (at < 0 ? -.045 : -.06);
  } else {
    const st = stages[at]; st.t += dt; scene(st, true); st.tick(still ? st.def.still ?? 4 : st.t); st.lastCue = st.nextCue ?? st.lastCue; st.u.time.value = still ? 5 : time; shot(st, still ? st.def.still ?? 4 : st.t, v); if (typeof st.def.cam !== 'function') { tmp.copy(v.p).sub(v.at).multiplyScalar(1 - .07 * smooth(0, 14, st.t)); v.focus -= (v.p.distanceTo(v.at) - tmp.length()); v.p.copy(v.at).add(tmp); }
    // the head moves a little with the pointer, so depth is felt
    pxs += (WORLD.px - pxs) * Math.min(1, dt * 3); pys += (WORLD.py - pys) * Math.min(1, dt * 3); if (!reduce && !narrow) { tmp.copy(v.p).sub(v.at); const r = tmp.length(); tmp.applyAxisAngle(tmq.set(0, 1, 0), -pxs * .07); tmp.y += pys * r * .035; tmp.setLength(r); v.p.copy(v.at).add(tmp); v.p.y = Math.max(v.p.y, .15); }
    toWorld(v, st); lightFor(st.def, st.frame, 1); if (st.def.sunAt) { const q = st.def.sunAt(still ? st.def.still ?? 4 : st.t), g = st.def.sun[5] || [0, 0, 0]; ENG.sun.position.set(q[0] + g[0], q[1] + g[1], q[2] + g[2]).applyMatrix4(st.frame); lit = null; } WORLD.sky(st.def, st.def, 0);
    // the neighbours are made ready while nothing else is happening
    if (st.t > .8 && !WORLD.idle) { const k = [at + 1, at - 1].find(j => j >= 0 && j < N && !stages[j]); if (k !== undefined) { WORLD.idle = true; const run = () => { const q = build(k); warm(q); ENG.rest(); WORLD.idle = false; }; window.requestIdleCallback ? requestIdleCallback(run, { timeout: 1500 }) : setTimeout(run, 60); } }
  }
  if (st0 !== null) { ENG.lamp.intensity = 0; const st = trip ? (trip.f < .5 ? trip.A : trip.B) : world(at) ? null : stages[at]; if (st && st.lamp) ENG.lampAt(st.frame, st.lamp.p, st.lamp.c, st.lamp.i * st.u.fade.value, st.lamp.d || 12); }
  cam.fov = v.fov; cam.position.copy(v.p); cam.lookAt(v.at); cam.setViewOffset(W, H, v.ox * W, v.oy * H, W, H); cam.updateMatrixWorld();
  K.px.value = H * ENG.dpr / (2 * tan(v.fov));
  { const u = grains.material.uniforms; u.ld.value.copy(ENG.sun.position).sub(ENG.sun.target.position).normalize().transformDirection(cam.matrixWorldInverse); u.sc.value.copy(ENG.sun.color).multiplyScalar(ENG.sun.intensity); u.sk.value.copy(ENG.hemi.color).multiplyScalar(.75); }
  // ribbon and small scenes
  const show = air > .004, over = world(at) && !trip; ribbon.visible = years.visible = show; RU.gone.value = 1 - air; if (over || (trip && (!trip.A || !trip.B))) RU.far.value.set(90, 150); else RU.far.value.set(38, 70);
  const grow = intro < 1 && at < 0 ? -2.6 + (N + 4) * (1 - (1 - intro) ** 2) : 99; RU.grow.value = grow;
  for (const o of minis) { let k = clamp((grow - o.i - .4) / 1.6); k = K.back(k); if (trip) { if ((trip.A && o.i === trip.a) || (trip.B && o.i === trip.b)) k = 0; if (trip.B && !trip.A) k *= 1 - smooth(.3, .75, trip.f); if (trip.A && !trip.B) k *= smooth(.25, .7, trip.f); if (trip.A && trip.B) k *= smooth(.1, .4, air); } o.visible = show && k > .01; if (o.visible) { const b = reduce ? 0 : Math.max(0, Math.sin(time * 1.6 - o.i * .55)) ** 8; o.scale.setScalar(o.k * k * (1 + .05 * b)); o.position.y = o.i * RI + .02 + b * .35; } }
  ENG.draw({ focus: v.focus, aperture: v.ap, exposure: v.exp });
};
const st0 = 1;
function warm(st) { const vis = st.g.visible; st.g.visible = true; ENG.R.compile(S, ENG.cam); st.g.visible = vis; }
WORLD.layout = (w, h, nr, fr) => { W = w; H = h; narrow = nr; free = fr; };
WORLD.setup = o => { ({ N, NOW, E, M, reduce } = o); S = ENG.S; cam = ENG.cam; lite = ENG.lite; still = reduce; K.D = lite ? .6 : 1; makeGrains(); makeRibbon(); ENG.cam.far = 260; };
WORLD.build = build; WORLD.stages = stages; WORLD.freeze = v => { still = v; }; WORLD.introDone = () => { intro = 1; }; WORLD.seek = f => { if (trip) trip.f = f; };
})();
