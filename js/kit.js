// The workshop: materials, shapes and small helpers that every scene is built from.
// A scene is registered with STAGE(key, {...}) (see the header of stages-1.js for the fields).
(function () {
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), L = h => new THREE.Color(h).convertSRGBToLinear();
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };       // 0 before a, 1 after b, eased between
const back = k => { k = clamp(k); const c = 1.6; return 1 + (c + 1) * (k - 1) ** 3 + c * (k - 1) ** 2; };  // overshoots a little, then settles
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STAGES = window.STAGES = {}; window.STAGE = (key, def) => { STAGES[key] = def; };
const K = window.K = { V3, L, clamp, lerp, smooth, back, rng, paints: [], D: 1 };
let cur = null;   // the scene being built: its uniforms are tied to every material made meanwhile
K.begin = st => { cur = st; K.g = st && st.g; }; K.now = () => cur;
const ZERO = { value: new THREE.Vector4() }, ONE = { value: 1 }, BOX = { value: new THREE.Vector4(0, 1, 1, 0) }, IDENT = { value: new THREE.Matrix4() };

// Every material can come apart into grains. dis = (mode, travel 0-1, direction, -): mode 1 the scene is
// leaving, -1 it is arriving. The same timing is used by the grains in world.js, so a piece of an object
// disappears at the moment its grain lifts off. Soft parts (ground, mist, cards) simply fade.
K.DIS = `float dh(vec3 p){ p = fract(p*vec3(.1031,.11369,.13787)); p += dot(p, p.yxz+19.19); return fract((p.x+p.y)*p.z); }
  float leaves(vec3 l, vec4 box, float dir, float n){ float k = clamp((l.x-box.x)/box.y,0.,1.); return .04 + .30*(dir > 0. ? 1.-k : k) + .10*n; }
  float lands(vec3 l, vec4 box, float n){ return .56 + .30*clamp(l.y/box.z,0.,1.) + .10*n; }`;
const vary = '\nvarying vec3 vDis;', V_IN = '#include <common>' + vary + '\nuniform mat4 uInv;';
const V_AT = '#include <project_vertex>\n{ vec4 dq = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\n dq = instanceMatrix*dq;\n#endif\n vDis = (uInv*modelMatrix*dq).xyz; }';
const F_IN = '#include <common>' + vary + '\nuniform vec4 uDis, uBox; uniform float uFade;\n' + K.DIS;
const F_AT = '#include <clipping_planes_fragment>\n if (uDis.x != 0.) { float dn = dh(floor(vDis*15.)); if (uDis.x > 0. ? uDis.y > leaves(vDis,uBox,uDis.z,dn) : uDis.y < lands(vDis,uBox,dn)) discard; }';
const F_OUT = `
#ifdef GLASS
  { vec3 sp = reflectedLight.directSpecular + reflectedLight.indirectSpecular; float rim = pow(1. - clamp(dot(normalize(vViewPosition), normal),0.,1.), 2.5), ba = mix(diffuseColor.a, min(.9, diffuseColor.a*2. + .22), rim), al = clamp(ba + max(sp.r, max(sp.g, sp.b)), 0., 1.);
    gl_FragColor = vec4((max(outgoingLight - sp, vec3(0.))*ba + sp)/max(al,.001), al); }
#endif
  gl_FragColor.a *= uFade;
#include <encodings_fragment>`;
function hook(m, st, soft) {
  const u = st ? st.u : null;
  m.onBeforeCompile = sh => {
    sh.uniforms.uDis = u && !soft ? u.dis : ZERO; sh.uniforms.uBox = u ? u.box : BOX; sh.uniforms.uInv = u ? u.inv : IDENT; sh.uniforms.uFade = u && soft ? u.fade : ONE;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', V_IN).replace('#include <project_vertex>', V_AT);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', F_IN).replace('#include <clipping_planes_fragment>', F_AT).replace('#include <encodings_fragment>', F_OUT);
  };
  return m;
}
K.hook = hook;
// Material by colour. r roughness, m metal, coat lacquer 0-1, glass opacity, op opacity, map, em glow colour, soft fades with the ground, own not shared
K.mat = (c, o = {}) => {
  const key = !o.map && !o.own && !o.alphaMap && !o.normalMap && !o.bumpMap ? c + JSON.stringify(o) : null; if (key && cur && cur.mats[key]) return cur.mats[key];
  const p = { color: L(c), roughness: o.r ?? .45, metalness: o.m ?? 0 }, phys = o.coat;
  for (const k of ['map', 'alphaMap', 'bumpMap', 'bumpScale', 'side', 'vertexColors', 'envMapIntensity', 'flatShading', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'depthWrite']) if (o[k] !== undefined) p[k] = o[k];
  if (o.glass) { p.transparent = true; p.opacity = o.glass; p.depthWrite = false; p.roughness = o.r ?? .06; }
  if (o.op !== undefined) { p.transparent = true; p.opacity = o.op; } if (o.soft || o.alphaMap) p.transparent = true;
  if (o.em) { p.emissive = L(o.em); p.emissiveIntensity = o.ei ?? 1; if (o.map && o.emMap !== false) p.emissiveMap = o.map; }
  if (phys) { p.clearcoat = o.coat; p.clearcoatRoughness = o.cr ?? .08; }
  const m = phys ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
  if (o.glass) m.defines = Object.assign({}, m.defines, { GLASS: 1 });
  hook(m, cur, o.soft); if (o.soft) m.userData.soft = 1; if (key && cur) cur.mats[key] = m; return m;
};
K.flat = (c, o = {}) => { const m = new THREE.MeshBasicMaterial(Object.assign({ color: L(c) }, o.map && { map: o.map }, o.op !== undefined && { transparent: true, opacity: o.op }, o.side !== undefined && { side: o.side }, o.soft && { transparent: true, depthWrite: false })); hook(m, cur, o.soft); if (o.soft) m.userData.soft = 1; return m; };
// a few house materials
K.brass = () => K.mat('#e6b452', { r: .3, m: 1, envMapIntensity: 1.9 }); K.steel = () => K.mat('#dfe6e9', { r: .3, m: 1, envMapIntensity: 1.8 }); K.dark = () => K.mat('#0b2a38', { r: .22, coat: 1 });
K.ivory = () => K.mat('#fbf3e4', { r: .24, coat: .6, cr: .15 }); K.lacq = c => K.mat(c, { r: .24, coat: 1, cr: .06 });

const V = (geo, m, x = 0, y = 0, z = 0, p) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = !(m.transparent && !m.map); o.receiveShadow = !m.isMeshBasicMaterial; (p || K.g).add(o); return o; };
K.add = V; K.group = (x = 0, y = 0, z = 0, p) => { const g = new THREE.Group(); g.position.set(x, y, z); (p || K.g).add(g); return g; };
const N = n => Math.max(6, Math.round(n * K.D));
// ---------- shapes ----------
const geos = {}; const memo = (k, f) => geos[k] || (geos[k] = f());
K.rbox = (w, h, d, r = .05, seg = 2) => memo('rb' + [w, h, d, r, seg], () => {   // a box with rounded edges
  const n = seg * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, q = g.attributes.normal, hs = .5 / n, a = V3(), b = V3(); r = Math.min(r, w / 2, h / 2, d / 2);
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i); b.set(a.x - Math.sign(a.x) * hs, a.y - Math.sign(a.y) * hs, a.z - Math.sign(a.z) * hs).normalize(); p.setXYZ(i, Math.sign(a.x) * (w / 2 - r) + b.x * r, Math.sign(a.y) * (h / 2 - r) + b.y * r, Math.sign(a.z) * (d / 2 - r) + b.z * r); q.setXYZ(i, b.x, b.y, b.z); }
  return g; });
K.box = (w, h, d) => memo('bx' + [w, h, d], () => new THREE.BoxGeometry(w, h, d));
K.ball = (r, seg = 48) => memo('bl' + [r, seg], () => new THREE.SphereGeometry(r, N(seg), N(seg / 2)));
K.dome = (r, seg = 36) => memo('dm' + [r, seg], () => new THREE.SphereGeometry(r, N(seg), N(seg / 3), 0, Math.PI * 2, 0, Math.PI / 2));
K.cyl = (r1, r2, h, seg = 40, open = false) => memo('cy' + [r1, r2, h, seg, open], () => new THREE.CylinderGeometry(r1, r2, h, N(seg), 1, open));
K.plane = (w, h, a = 1, b = 1) => memo('pl' + [w, h, a, b], () => new THREE.PlaneGeometry(w, h, a, b));
K.flatPlane = (w, h, a = 1, b = 1) => memo('fp' + [w, h, a, b], () => new THREE.PlaneGeometry(w, h, a, b).rotateX(-Math.PI / 2));
K.torus = (r, t, seg = 48, arc = Math.PI * 2) => memo('to' + [r, t, seg, arc], () => new THREE.TorusGeometry(r, t, N(14), N(seg), arc));
K.lathe = (pts, seg = 48, fine = 90) => memo('la' + pts + seg, () => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(p => new THREE.Vector2(p[0], p[1]))).getPoints(N(fine)), N(seg)));
K.turned = (pts, m, x, y, z, p, seg) => { m.side = THREE.DoubleSide; return V(K.lathe(pts, seg), m, x, y, z, p); };
K.tube = (pts, r, seg = 80, rs = 10, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : V3(...p)), closed, 'catmullrom', .5), N(seg), r, rs, closed);
const UP = V3(0, 1, 0);
K.rod = (a, b, r, m, p) => { a = a.isVector3 ? a : V3(...a); b = b.isVector3 ? b : V3(...b); const d = b.clone().sub(a), o = V(memo('rod' + r, () => new THREE.CylinderGeometry(r, r, 1, N(16))), m, 0, 0, 0, p); o.scale.y = d.length(); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); return o; };
K.aim = (o, a, b) => { const d = b.clone().sub(a); o.scale.y = Math.max(1e-4, d.length()); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(UP, d.normalize()); return o; };
K.shape = (pts, depth, bevel = .02) => { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 }).translate(0, 0, -depth / 2); };
K.plate = (w, h, r, d = .06, bevel = .02) => memo('pt' + [w, h, r, d, bevel], () => { const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r, P = Math.PI; s.absarc(a, b, r, 0, P / 2); s.absarc(-a, b, r, P / 2, P); s.absarc(-a, -b, r, P, P * 1.5); s.absarc(a, -b, r, P * 1.5, P * 2); return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -d / 2); });
// many copies of one shape: put(i, x,y,z, rx,ry,rz, sx,sy,sz)
{ const o = new THREE.Object3D();
  K.inst = (geo, m, n, p) => { const q = new THREE.InstancedMesh(geo, m, n); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; (p || K.g).add(q); o.scale.set(0, 0, 0); o.updateMatrix(); for (let i = 0; i < n; i++) q.setMatrixAt(i, o.matrix);
    q.put = (i, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => { o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); o.updateMatrix(); q.setMatrixAt(i, o.matrix); q.instanceMatrix.needsUpdate = true; };
    const c = new THREE.Color(); q.paint = (i, col) => { q.setColorAt(i, col.isColor ? col : c.copy(L(col))); q.instanceColor.needsUpdate = true; }; return q; }; }
// a word in solid letters, h = height of a capital, d = depth; letters stand on y = 0, .w is the width
const letter = ch => memo('ch' + ch, () => { const [w, s] = LETTERS[ch], P = new THREE.ShapePath(); let x = 0, y = 0; for (const c of s.match(/[A-Z][^A-Z]*/g)) { const v = (c.slice(1).match(/-?[\d.]+/g) || []).map(Number); switch (c[0]) { case 'M': [x, y] = v; P.moveTo(x, y); break; case 'L': for (let i = 0; i < v.length; i += 2) { [x, y] = [v[i], v[i + 1]]; P.lineTo(x, y); } break; case 'H': x = v[0]; P.lineTo(x, y); break; case 'V': y = v[0]; P.lineTo(x, y); break; case 'Q': for (let i = 0; i < v.length; i += 4) { P.quadraticCurveTo(v[i], v[i + 1], x = v[i + 2], y = v[i + 3]); } break; case 'C': for (let i = 0; i < v.length; i += 6) { P.bezierCurveTo(v[i], v[i + 1], v[i + 2], v[i + 3], x = v[i + 4], y = v[i + 5]); } } } return { w, shapes: P.toShapes() }; });
K.word = (s, h, d, m, o = {}) => { const g = K.group(...(o.at || [0, 0, 0]), o.p), k = h / 68.7; let x = 0; for (const ch of s) { if (ch === ' ') { x += 24 * k; continue; } const L = letter(ch), geo = memo('wd' + ch + h + d, () => { const e = new THREE.ExtrudeGeometry(L.shapes, { depth: d / k, curveSegments: K.D < 1 ? 3 : 6, bevelEnabled: true, bevelSize: 1.1, bevelThickness: 1.6, bevelSegments: 2 }); e.scale(k, k, k); return e; }); V(geo, m, x, 0, -d, g); x += L.w * k; } g.w = x; return g; };
// ---------- painted surfaces ----------
K.canvas = (w, h, paint, o = {}) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; if (o.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...o.repeat); }
  t.redraw = (...a) => { x.setTransform(1, 0, 0, 1, 0, 0); paint(x, w, h, ...a); t.needsUpdate = true; }; t.redraw(); if (o.type !== false) K.paints.push(t.redraw); return t; };
K.font = (px, wt = 700, wide = 100) => `${wt} ${wide === 100 ? '' : (wide > 112 ? 'expanded ' : 'semi-expanded ')}${px}px Archivo, sans-serif`;
// a card with text or a drawing on it, w x h units. o: res pixels per unit, d thickness, em self-lit, curl
K.card = (w, h, paint, o = {}) => {
  const res = o.res || 160, map = K.canvas(Math.round(w * res), Math.round(h * res), paint, o), m = K.mat('#ffffff', Object.assign({ map, r: .8, own: true, side: o.side ?? THREE.DoubleSide }, o.mat)); if (o.op !== undefined) { m.transparent = true; m.opacity = o.op; }
  const g = o.curl ? new THREE.PlaneGeometry(w, h, 24, 2) : K.plane(w, h), mesh = V(g, m, 0, 0, 0, o.p);
  if (o.curl) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w; p.setZ(i, o.curl * (u * u * 4 - .3)); } g.computeVertexNormals(); }
  mesh.castShadow = true; mesh.redraw = map.redraw; if (o.at) mesh.position.set(...o.at); return mesh; };
// one or more lines of text, transparent ground
K.text = (s, h, color = '#06222e', o = {}) => { const px = 120, f = K.font(px, o.wt || 800, o.wide || 100), c = document.createElement('canvas').getContext('2d'); c.font = f; const w = Math.ceil(c.measureText(s).width * 1.04 + 12);
  const map = K.canvas(w, px * 1.25, (x, W, H) => { x.clearRect(0, 0, W, H); x.font = f; x.fillStyle = color; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillText(s, W / 2, H * .53, W - 4); }), m = K.flat('#ffffff', { map, op: 1, side: THREE.DoubleSide }); m.alphaTest = .02; m.depthWrite = false;
  const mesh = V(new THREE.PlaneGeometry(h * w / (px * 1.25), h), m, 0, 0, 0, o.p); mesh.castShadow = false; if (o.at) mesh.position.set(...o.at); mesh.userData.nograin = 1; mesh.w = h * w / (px * 1.25); return mesh; };
const tex = {}; const once = (k, f) => tex[k] || (tex[k] = f());
K.wood = (a = '#d9a866', b = '#b67f3f', rep) => once('w' + a + b + rep, () => K.canvas(512, 512, (x, W, H) => { const r = rng(11); x.fillStyle = a; x.fillRect(0, 0, W, H); for (let i = 0; i < 170; i++) { const y = r() * H, w = 1 + r() * 5; x.strokeStyle = b; x.globalAlpha = .05 + r() * .16; x.lineWidth = w; x.beginPath(); const p = r() * 6, q = 3 + r() * 9; for (let u = 0; u <= W; u += 16) x.lineTo(u, y + Math.sin(u / 90 + p) * q); x.stroke(); } x.globalAlpha = 1; }, { type: false, repeat: rep || [1, 1] }));
K.speck = (a = '#f7f3ea', b = '#000', amt = .05, rep) => once('s' + a + b + amt + rep, () => K.canvas(256, 256, (x, W, H) => { const r = rng(5); x.fillStyle = a; x.fillRect(0, 0, W, H); x.fillStyle = b; for (let i = 0; i < 5200; i++) { x.globalAlpha = r() * amt; x.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2); } x.globalAlpha = 1; }, { type: false, repeat: rep || [1, 1] }));
const fade = (kind, a, b) => once('f' + kind + a + b, () => K.canvas(kind === 'far' ? 4 : 256, 256, (x, W, H) => { const g = kind === 'far' ? x.createLinearGradient(0, 0, 0, H) : x.createRadialGradient(W / 2, H / 2, H * a, W / 2, H / 2, H * b); if (kind === 'far') { g.addColorStop(a, '#000'); g.addColorStop(b, '#fff'); } else { g.addColorStop(0, '#fff'); g.addColorStop(1, '#000'); } x.fillStyle = g; x.fillRect(0, 0, W, H); }, { type: false })); K.fade = fade;
// ---------- grounds ----------
K.floor = (c, o = {}) => {   // a round ground that fades out: solid up to a, gone at b (shares of its radius)
  const R = o.s || 26, a = (o.a ?? .4), b = o.b ?? 1, g = new THREE.RingGeometry(.001, R, 72, 28).rotateX(-Math.PI / 2), P = g.attributes.position, k = new Float32Array(P.count * 4); for (let i = 0; i < P.count; i++) k.set([1, 1, 1, 1 - smooth(a, b, Math.hypot(P.getX(i), P.getZ(i)) / R)], i * 4); g.setAttribute('color', new THREE.BufferAttribute(k, 4));
  const f = V(g, K.mat(c, Object.assign({ r: o.r ?? .85, soft: true, vertexColors: true, map: o.map, own: true }, o.mat)), o.x || 0, o.y || 0, o.z || 0); f.castShadow = false; f.renderOrder = -1; return f; };
// A mirror image under a polished floor: redraws the listed objects upside down.
K.mirror = (list, y = 0, p) => { const w = new THREE.Group(); w.scale.y = -1; w.position.y = 2 * y - .004; (p || K.g).add(w); const pairs = list.map(o => { const c = o.clone(true); c.traverse(q => { q.castShadow = false; q.userData = Object.assign({}, q.userData, { nograin: 1 }); }); w.add(c); return [o, c]; });
  return () => pairs.forEach(([o, c]) => { const a = [], b = []; o.traverse(q => a.push(q)); c.traverse(q => b.push(q)); a.forEach((q, i) => { b[i].position.copy(q.position); b[i].quaternion.copy(q.quaternion); b[i].scale.copy(q.scale); b[i].visible = q.visible; }); }); };
// ---------- people: turned wooden figures, about 1.5 tall ----------
const BODY = [[0, 0], [.33, 0], [.35, .04], [.33, .1], [.3, .3], [.27, .62], [.22, .86], [.13, .98], [.1, 1.02], [0, 1.03]];
K.person = (c = '#0a5cff', o = {}) => { const g = K.group(o.x || 0, o.y || 0, o.z || 0, o.p), s = o.s || 1; g.scale.setScalar(s); g.rotation.y = o.ry || 0; K.turned(BODY, K.mat(c, { r: .32, coat: .7, cr: .2 }), 0, 0, 0, g, 36); const h = V(K.ball(.215, 32), K.mat(o.skin || '#e2b27c', { r: .42, coat: .4, cr: .25 }), 0, 1.2, 0, g); g.head = h; return g; };
// ---------- light effects ----------
K.glow = (c, s, o = {}) => { const m = new THREE.SpriteMaterial({ map: once('glow', () => K.canvas(128, 128, (x, W) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, W); }, { type: false })), color: L(c), transparent: true, opacity: o.op ?? .8, depthWrite: false, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending }), u = cur ? cur.u.fade : ONE;
  m.onBeforeCompile = sh => { sh.uniforms.uFade = u; sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uFade;').replace('#include <encodings_fragment>', 'gl_FragColor.a *= uFade;\n#include <encodings_fragment>'); };
  const q = new THREE.Sprite(m); q.scale.setScalar(s); q.position.set(...(o.at || [0, 0, 0])); (o.p || K.g).add(q); return q; };
// drifting points: snow, dust, pollen. box [w,h,d] around at; v fall speed; sway; size in units
K.drift = (n, o = {}) => { const r = rng(o.seed || 3), a = new Float32Array(n * 3), b = new Float32Array(n * 3), [w, h, d] = o.box, at = o.at || [0, 0, 0]; n = Math.round(n * (K.D < 1 ? .5 : 1)); for (let i = 0; i < n; i++) { a.set([at[0] + (r() - .5) * w, r() * h, at[2] + (r() - .5) * d], i * 3); b.set([r() * 6.3, .6 + r() * .8, .5 + r()], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a.subarray(0, n * 3), 3)); g.setAttribute('b', new THREE.BufferAttribute(b.subarray(0, n * 3), 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: cur.u.time, fade: cur.u.fade, px: K.px, c: { value: L(o.c || '#ffffff') }, k: { value: new THREE.Vector4(o.v ?? .5, o.sway ?? .3, o.size || .06, o.op ?? .9) }, y0: { value: new THREE.Vector3(at[1], h, o.wind || 0) }, bx: { value: new THREE.Vector2(at[0] - w / 2, w) } },
    vertexShader: 'attribute vec3 b; uniform float t, px; uniform vec4 k; uniform vec3 y0; uniform vec2 bx; varying float al; void main(){ vec3 p = position; p.y = y0.x + mod(p.y - t*k.x*b.y, y0.y); p.x += sin(t*.7*b.y + b.x)*k.y; p.z += cos(t*.5*b.y + b.x*2.)*k.y; p.x = bx.x + mod(p.x - bx.x + y0.z*t*b.y, bx.y); al = smoothstep(0.,.08,(p.y-y0.x)/y0.y)*smoothstep(1.,.9,(p.y-y0.x)/y0.y); vec4 q = modelViewMatrix*vec4(p,1.); gl_Position = projectionMatrix*q; gl_PointSize = k.z*b.z*px/-q.z; }'.replace('smoothstep(1.,.9,(p.y-y0.x)/y0.y)', '(1.-smoothstep(.9,1.,(p.y-y0.x)/y0.y))'),
    fragmentShader: 'uniform vec3 c; uniform vec4 k; uniform float fade; varying float al; void main(){ float d = length(gl_PointCoord*2.-1.); gl_FragColor = vec4(c, k.w*fade*al*(1.-smoothstep(.35,1.,d))); #include <tonemapping_fragment>\n #include <encodings_fragment>\n }'.replace(/ #include/g, '\n#include') });
  const p = new THREE.Points(g, m); p.frustumCulled = false; K.g.add(p); return p; };
// a picture as a board of coloured tiles, nx by ny: used for the small copies of the wall-sized scenes
K.tiles = (data, nx, ny, w, h) => { const p = [], c = [], n = [], q = L('#fff'), a = w / nx, b = h / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const k = (j * nx + i) * 4, x = -w / 2 + i * a, y = h - j * b; q.setRGB(data[k] / 255, data[k + 1] / 255, data[k + 2] / 255).convertSRGBToLinear(); for (const [u, v] of [[0, 1], [1, 1], [1, 0], [0, 1], [1, 0], [0, 0]]) { p.push(x + u * a, y - v * b, 0); n.push(0, 0, 1); c.push(q.r, q.g, q.b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true })), back = new THREE.Mesh(new THREE.BoxGeometry(w + .3, h + .3, .3), new THREE.MeshStandardMaterial({ color: L('#ffffff') })); m.position.set(0, .3, .02); back.position.set(0, h / 2 + .3, -.16); return [m, back]; };
K.shrink = (src, nx, ny) => { const e = document.createElement('canvas'); e.width = nx; e.height = ny; const x = e.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, nx, ny); return x.getImageData(0, 0, nx, ny).data; };
K.px = { value: 1000 };   // pixels per unit at distance 1: set by world.js every frame
// sound cues: cue(t, 6, [[1.2,'key'], ...]) fires each name once as the loop of 6 seconds passes its time
K.cue = (t, period, list) => { const st = K.live; if (!st || !window.SND || !SND.on) return; const c = st.lastCue ?? t; if (t < c || t - c > .5) { st.lastCue = t; return; } const a = c % period, b = a + (t - c); for (const [at, name, vol] of list) if ((at > a && at <= b) || (at + period > a && at + period <= b)) SND.play(name, vol); st.nextCue = t; };
K.snowcap = (w, h, d, x, y, z, p) => { const o = V(K.dome(1, 40), K.mat('#f6fafd', { r: .95 }), x, y, z, p); o.scale.set(w, h, d); return o; };
})();
