{
const { eras: E, milestones: M } = window.AI_DATA;
const N = M.length, NOW = M.findIndex(m => m.e === E.length - 1) - 1;   // NOW: the last milestone before the predictions
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement, $ = id => document.getElementById(id);
const lerp = (a, b, k) => a + (b - a) * k;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const title = m => { const s = m.t.replace(/^Prediction: /, ''); return s[0].toUpperCase() + s.slice(1); };

// The text version always reflects the current data (index.html also carries a copy for search engines).
$('timeline').innerHTML = AI_TEXT.timelineHTML(window.AI_DATA);

// Scene labels are painted on canvases, so wait for the font first (briefly: a slow font must not block the page).
const FONT = '700 16px Archivo';
const fonts = document.fonts && document.fonts.load
  ? Promise.race([Promise.all([document.fonts.load(FONT), document.fonts.load('800 16px Archivo')]), new Promise(r => setTimeout(r, 2500))]).catch(() => {})
  : Promise.resolve();
fonts.then(start);

function start() {
// ---------- scene ----------
const canvas = $('scene');
let R;
try { R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); }
catch (e) {   // no WebGL: fall back to the text version
  root.classList.remove('gl'); $('noGL').hidden = false; $('mode').hidden = true; return;
}
R.setPixelRatio(Math.min(devicePixelRatio, 2));
// The renderer leaves colours untouched (no output encoding), so a hex used in 3D is the same colour
// as that hex in the stylesheet. Keep the total light near 1, or lit faces drift off the palette.
const S = new THREE.Scene();
S.fog = new THREE.Fog(new THREE.Color('#e3eef1'), 20, 60);   // same colour as --bg
const FOV = 36, FOV_ALL = 52;   // a flat, poster-like lens for one scene; a wider one for the whole spiral
const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 900);
S.add(new THREE.HemisphereLight(0xffffff, 0xdfe9ec, .82));
const key = new THREE.DirectionalLight(0xffffff, .4); S.add(key, key.target);   // follows the camera
// Soft shadows, on the plinth of the scene in focus only: the shadow camera is a box around that scene.
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
R.shadowMap.autoUpdate = false; R.shadowMap.needsUpdate = true;   // drawn once, then only while a scene is close enough to show its shadow (see frame())
key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -.0008; key.shadow.normalBias = .02;
Object.assign(key.shadow.camera, { left: -4.8, right: 4.8, top: 4.8, bottom: -4.8, near: 1, far: 40 }); key.shadow.camera.updateProjectionMatrix();

// The spiral: milestone i sits on the track at angle i*STEP, height i*RISE. Its scene stands on a
// plinth further out (radius RV) and LIFT above the track, so the track passes below the scene
// instead of behind it.
const STEP = .62, RISE = 1.9, RH = 8, RV = 15, LIFT = 4;
const ang = s => s * STEP, hgt = s => s * RISE;
class Helix extends THREE.Curve {
  constructor(a, b) { super(); this.a = a; this.b = b; }
  getPoint(u, o = new THREE.Vector3()) { const s = this.a + (this.b - this.a) * u; return o.set(Math.cos(ang(s)) * RH, hgt(s), Math.sin(ang(s)) * RH); }
}
const eraCol = i => new THREE.Color(E[M[i].e].c);
function tube(a, b, r, opacity) {
  const seg = Math.ceil((b - a) * 40), rs = 10, geo = new THREE.TubeGeometry(new Helix(a, b), seg, r, rs, false);
  const cs = new Float32Array(geo.attributes.position.count * 3);
  for (let i = 0; i <= seg; i++) { const s = a + (b - a) * i / seg, c = eraCol(Math.min(N - 1, Math.max(0, Math.round(s)))); for (let j = 0; j <= rs; j++) { const v = (i * (rs + 1) + j) * 3; cs[v] = c.r; cs[v + 1] = c.g; cs[v + 2] = c.b; } }
  geo.setAttribute('color', new THREE.BufferAttribute(cs, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: opacity < 1, opacity, depthWrite: opacity >= .5 }));
}
const cut = NOW + .5;
S.add(tube(-.6, cut, .16, 1), tube(-.6, cut, .5, .2), tube(-.6, cut, 1.2, .07));
for (let s = cut; s < N - 1 + .6; s += .5) S.add(tube(s, Math.min(s + .3, N - .4), .12, .55));

const UP = new THREE.Vector3(0, 1, 0);
function rod(a, b, r, material) {
  const d = new THREE.Vector3().subVectors(b, a), m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 6), material);
  m.scale.y = d.length(); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(UP, d.normalize());
  return m;
}
// milestones: a marker on the track, a stem up to the plinth, and the scene itself
const vis = [], rings = [], bb = new THREE.Box3(), mid = (v, a, b) => Math.max(a, Math.min(b, v));
M.forEach((m, i) => {
  const a = ang(i), y = hgt(i), c = E[m.e].c, fut = m.e === E.length - 1, ca = Math.cos(a), sa = Math.sin(a);
  const p = new THREE.Vector3(ca * RH, y, sa * RH);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), new THREE.MeshStandardMaterial({ color: c, roughness: .35 }));
  dot.position.copy(p); S.add(dot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.85, .07, 10, 48), new THREE.MeshStandardMaterial({ color: c, transparent: fut, opacity: fut ? .5 : 1 }));
  ring.position.copy(p); ring.lookAt(0, y, 0); S.add(ring); rings.push(ring);
  const v = buildVisual(m.v, c, fut);
  // Measure the scene over a stretch of its animation, so the camera can frame each one to its own
  // height: a flat chessboard is shown closer than a tall tree. The box runs from just under the
  // plinth's front edge to just above the tallest part.
  { let top = 0, wide = 0;
    for (let s = 0; s < 24; s++) { v.tick(s); bb.setFromObject(v.g); top = Math.max(top, bb.max.y); wide = Math.max(wide, -bb.min.x, bb.max.x); }
    top = mid(top, 2.5, 4.8); v.box = { w: mid(2 * wide + .6, 6.2, 7.4), h: top + 1.5, cy: (top - .5) / 2 }; }
  v.tick(4); bake(v, fut);
  v.g.position.set(ca * RV, y + LIFT, sa * RV);
  v.g.rotation.y = Math.PI / 2 - a;
  S.add(v.g); vis.push(v);
  S.add(rod(p, new THREE.Vector3(ca * (RV - 1.8), y + LIFT - .1, sa * (RV - 1.8)), .035, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: fut ? .35 : .6 })));
});
// dust
{
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = 4 + Math.random() * 30; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = -6 + Math.random() * (hgt(N) + 16); pos[i * 3 + 2] = Math.sin(a) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  S.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x7f9ea9, size: .08, transparent: true, opacity: .55 })));
}
// a slim central axis
{ const ax = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, hgt(N) + 6, 6), new THREE.MeshBasicMaterial({ color: 0x9fb6bf })); ax.position.y = hgt(N) / 2 - 2; S.add(ax); }

// ---------- framing ----------
// The camera fits its subject into the part of the screen the interface leaves free ("free"),
// whatever the screen size: left of the story card on wide screens, above it on narrow ones.
const BOX = { w: 6.2, h: 5.5, cy: 2.05 };   // room the scene in view needs, in world units (cy: its centre above the plinth); blended from the two nearest scenes each frame
const ALL = { w: 2 * RV + 10, h: hgt(N - 1) * .9, cy: hgt(N - 1) * .39 };   // the opening view: the spiral from 1943 upwards, running off the top
const EL = .2;                               // camera elevation above the scene, radians
const free = { x: 0, y: 0, w: 1, h: 1 }, eye = { x: 0, y: 0, w: 0, h: 0 };
let t = -1, target = -1, open = false, zoom = 0, active = -2, narrow = false, textMode = false;
const pos = new THREE.Vector3(), look = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
const right = new THREE.Vector3(), upv = new THREE.Vector3();
function pose(s, d, sway, P, Lk) {
  const a = ang(s), y = hgt(s) + LIFT + BOX.cy, c = Math.cos(EL) * d;
  Lk.set(Math.cos(a) * RV, y, Math.sin(a) * RV);
  P.set(Lk.x + Math.cos(a + sway) * c, y + Math.sin(EL) * d, Lk.z + Math.sin(a + sway) * c);
}
function overview(d, P, Lk) { Lk.set(0, ALL.cy, 0); P.set(-.16 * d, ALL.cy + .2 * d, .97 * d); }

// ---------- UI ----------
// Era bar: a colour rail with the era names under it, a knob for "you are here" and a Today marker.
const spans = E.map((e, k) => { const idx = M.map((m, i) => m.e === k ? i : -1).filter(i => i >= 0); return { k, a: idx[0], n: idx.length, y0: idx.length && M[idx[0]].y, y1: idx.length && M[idx[idx.length - 1]].y }; }).filter(s => s.n);
$('bar').insertAdjacentHTML('afterbegin', spans.map(s => `<button class="${s.k === E.length - 1 ? 'dash' : ''}" style="--c:${E[s.k].c};flex:${s.n}" data-i="${s.a}" aria-label="Jump to ${esc(E[s.k].n)}, ${s.y0} to ${s.y1}"><i></i><span>${esc(E[s.k].n)}<em> ${s.y0}–${s.y1}</em></span></button>`).join(''));
const barBtns = [...$('bar').querySelectorAll('button')];
$('bar').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });
$('today').style.left = ((NOW + .5) / N * 100) + '%';

const clamp = v => Math.max(-1, Math.min(N - 1, v));
function go(i) { target = clamp(i); if (target < 0) setOpen(false); }
function setOpen(v) { open = v && target >= 0; document.body.classList.toggle('open', open); $('more').hidden = !open; $('openBtn').textContent = open ? 'Close the story' : 'Open the story'; $('openBtn').setAttribute('aria-expanded', open); }
$('openBtn').onclick = () => setOpen(!open);
$('prev').onclick = () => go(Math.round(target) - 1);
$('next').onclick = () => go(Math.round(target) + 1);
$('start').onclick = () => go(0);
$('home').onclick = () => go(-1);
// Text version on request; the 3D view pauses while it is showing.
function setMode(text) {
  textMode = text; root.classList.toggle('gl', !text); $('mode').textContent = text ? '3D spiral' : 'Text version';
  if (text) scrollTo(0, 0); else size();
}
$('mode').onclick = () => setMode(!textMode);

addEventListener('keydown', e => {
  if (textMode || (e.target.closest && e.target.closest('input,textarea'))) return;
  const k = e.key, onPage = e.target === document.body || e.target === canvas;   // not on a button or link
  if (['ArrowRight', 'ArrowDown', 'PageDown', 'j'].includes(k)) { go(Math.round(target) + 1); e.preventDefault(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'k'].includes(k)) { go(Math.round(target) - 1); e.preventDefault(); }
  else if (k === 'Home') go(-1); else if (k === 'End') go(N - 1);
  else if (k === 'Escape') setOpen(false);
  else if ((k === 'Enter' || k === ' ') && onPage) { if (target < 0) go(0); else setOpen(!open); e.preventDefault(); }
});
// Wheel and trackpad: one push moves one milestone. A trackpad keeps sending ever smaller events
// after the fingers lift (momentum); those never start another step, so a flick cannot skip
// several milestones. A new step needs a pause, a stream that clearly picks up again from its
// lowest point, or a change of direction, and never within 0.42s of the last step.
// A mouse wheel moves one milestone per notch. What tells the two apart: a wheel sends whole
// notches from its first event on, a trackpad starts with a few pixels and its sizes vary.
let wAcc = 0, wLow = 1e9, wLast = 0, wLock = 0, wDir = 0, armed = true, mouse = false;
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  // the event's own time, not the time we get to handle it: a slow frame must not look like a pause
  const now = e.timeStamp || performance.now(), d = (e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1), a = Math.abs(d);
  const notch = e.deltaMode !== 0 || (a >= 50 && e.wheelDeltaY !== undefined && Math.abs(e.wheelDeltaY) % 120 === 0);
  if (now - wLast > 160) { wAcc = 0; wLow = 1e9; armed = true; mouse = notch; }                     // a pause starts a new gesture
  else if (now >= wLock && !armed && (a > wLow * 2 + 8 || (a > 6 && Math.sign(d) === -wDir))) { armed = true; wAcc = 0; }   // so does a new push, or turning round
  if (!notch) mouse = false;
  wLow = Math.min(wLow, a); wLast = now;
  if (now < wLock || !(armed || mouse)) return;
  wAcc += d;
  if (Math.abs(wAcc) >= 30) { wDir = Math.sign(wAcc); go(Math.round(target) + wDir); wAcc = 0; armed = false; wLow = a; wLock = now + (mouse ? 160 : 420); }
}, { passive: false });
// Drag scrubs along the spiral and settles on the nearest milestone when released or interrupted.
let drag = null;
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: target, moved: 0 }; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
canvas.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.y - e.clientY) + (drag.x - e.clientX) * .7; drag.moved = Math.max(drag.moved, Math.abs(d)); target = clamp(drag.t + d * .01); });
canvas.addEventListener('pointerup', e => { if (drag && drag.moved < 6) pick(e); drop(); });
const drop = () => { if (!drag) return; drag = null; target = Math.round(target); if (target < 0) setOpen(false); };
canvas.addEventListener('pointercancel', drop); canvas.addEventListener('lostpointercapture', drop);
// click a scene to open its story
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
// The opening view shows all the scenes at once, each only a few dozen pixels wide. Drawing every part of
// every scene there costs hundreds of draw calls, so each scene also gets a stand-in: its solid parts baked
// into one mesh with the colours stored per corner. frame() shows the stand-in from afar and the real,
// animated parts up close. Text cards, pictures and see-through parts are not baked and stay as they are.
function bake(v, future) {
  const pos = [], nor = [], col = [], idx = [], parts = [], n3 = new THREE.Matrix3(), q = new THREE.Vector3();
  v.g.updateMatrixWorld(true);   // the group still sits at the origin, so world space is the scene's own space
  v.g.traverse(o => {
    const m = o.material;
    if (!o.isMesh || !m.isMeshStandardMaterial || m.map || (m.transparent && !future)) return;
    for (let a = o; a !== v.g; a = a.parent) if (!a.visible) return;
    const P = o.geometry.attributes.position, Nn = o.geometry.attributes.normal, ix = o.geometry.index, base = pos.length / 3;
    n3.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < P.count; i++) {
      q.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); pos.push(q.x, q.y, q.z);
      q.fromBufferAttribute(Nn, i).applyMatrix3(n3).normalize(); nor.push(q.x, q.y, q.z);
      col.push(m.color.r, m.color.g, m.color.b);
    }
    if (ix) for (let i = 0; i < ix.count; i++) idx.push(base + ix.getX(i)); else for (let i = 0; i < P.count; i++) idx.push(base + i);
    parts.push(o);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(pos.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
  v.proxy = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .05, transparent: future, opacity: future ? .7 : 1 }));
  v.proxy.visible = false; v.proxy.raycast = () => {}; v.parts = parts; v.g.add(v.proxy);
}

function pick(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
  let best = -1, bd = 1e9;
  vis.forEach((v, i) => { if (!v.g.visible || Math.abs(i - t) > 2.5) return; const h = ray.intersectObject(v.g, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = i; } });
  if (best < 0) return;
  if (best === Math.round(target)) setOpen(!open); else go(best);
}

// One of the two wide buttons under the story: where it leads, by year and name.
function lead(id, k, way) {
  const b = $(id), ok = k < N, y = ok && k >= 0 ? M[k].y : '', name = k < 0 ? 'Whole spiral' : ok ? title(M[k]) : 'End of the timeline';
  b.disabled = !ok; b.querySelector('span').innerHTML = (y ? `<b>${y}</b> ` : '') + esc(name);
  b.title = ok ? (y ? y + ' · ' : '') + name : ''; b.setAttribute('aria-label', ok ? `${way}: ${y ? y + ', ' : ''}${name}` : name);
}
function show(i) {
  if (i === active) return; active = i;
  document.body.classList.toggle('intro', i < 0); $('home').hidden = i < 0;
  if (i < 0) {
    $('yNum').textContent = M[0].y; $('yEra').textContent = 'to today, and beyond';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}   // no milestone in the address
    return;
  }
  const m = M[i], e = E[m.e];
  $('yNum').textContent = m.y; $('yEra').textContent = e.n;
  const card = $('card'); card.style.setProperty('--c', e.c);
  $('cEra').textContent = m.y + ' · ' + (m.e === E.length - 1 ? 'Prediction' : e.n) + ' · ' + (i + 1) + ' of ' + N;
  $('cTitle').textContent = title(m);
  $('cText').textContent = m.d; $('cMore').textContent = m.more; $('cSee').textContent = m.see;
  const src = AI_TEXT.sources(m), s = $('cSrc'); s.hidden = !src.length;
  s.innerHTML = (src.length > 1 ? 'Sources: ' : 'Source: ') + src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(' · ');
  card.scrollTop = 0;
  lead('prev', i - 1, 'Earlier'); lead('next', i + 1, 'Later');
  $('knob').style.left = ((i + .5) / N * 100) + '%';
  barBtns.forEach(b => { const on = +b.dataset.i === spans.find(s => s.k === m.e).a; b.classList.toggle('cur', on); if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  try { history.replaceState(null, '', '#y' + m.y); } catch (_) {}
}

function fromHash() { const y = +(location.hash.match(/^#y(\d{4})$/) || [])[1]; const i = M.findIndex(m => m.y === y); if (i >= 0) { target = t = i; } }
addEventListener('hashchange', () => { const y = +(location.hash.match(/^#y(\d{4})$/) || [])[1]; const i = M.findIndex(m => m.y === y); if (i >= 0 && i !== active) go(i); });

// Work out the free part of the screen: what the title, the year, the card and the era bar leave over.
function layout() {
  const W = innerWidth;
  const c = (document.body.classList.contains('intro') ? $('intro') : $('card')).getBoundingClientRect();
  const yr = $('year').getBoundingClientRect(), foot = $('foot').getBoundingClientRect();
  if (narrow) { free.x = 8; free.w = W - 16; free.y = yr.height ? yr.bottom + 4 : 56; free.h = c.top - 10 - free.y; }
  else { free.x = 16; free.w = c.left - 40; free.y = 56; free.h = foot.top - 4 - 56; }
  free.w = Math.max(free.w, 120); free.h = Math.max(free.h, 120);
  if (!eye.w) Object.assign(eye, free);
}

function size() {
  if (textMode) return;
  const w = innerWidth, h = innerHeight; narrow = w <= 760;
  R.setSize(w, h, false); layout();
}
new ResizeObserver(size).observe(document.body);
{ const ro = new ResizeObserver(layout); ['card', 'intro', 'year'].forEach(id => ro.observe($(id))); }
// If the font arrived after the scenes were painted, paint their labels again.
const hadFont = !document.fonts || !document.fonts.check || document.fonts.check(FONT);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!hadFont) window.redrawLabels(); layout(); });
fromHash(); show(t < 0 ? -1 : t); size();

const clock = new THREE.Clock(); let time = 0;
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(clock.getDelta(), .1), W = innerWidth, H = innerHeight;
  if (textMode) return;
  time += dt;
  const k = reduce ? 1 : 1 - Math.pow(.0015, dt);
  t += (target - t) * k; if (Math.abs(target - t) < 1e-4) t = target;
  zoom += ((open ? 1 : 0) - zoom) * k;
  for (const a of ['x', 'y', 'w', 'h']) eye[a] = lerp(eye[a], free[a], k);
  const r = Math.round(t); show(r < 0 && t < -.5 ? -1 : Math.max(0, r));

  // camera: the overview before the first milestone (w = 1), then follow the spiral (w = 0)
  const w = t < 0 ? 1 - (t + 1) ** 2 * (3 - 2 * (t + 1)) : 0;
  cam.fov = lerp(FOV, FOV_ALL, w);
  // distance at which one scene, or the whole spiral, fills the free area
  const fit = (box, fill, fov) => H / (2 * Math.tan(fov * Math.PI / 360) * Math.min(eye.w / box.w, eye.h / box.h) * fill);
  { const s = Math.max(0, t), i = Math.min(N - 1, Math.floor(s)), a = vis[i].box, b = vis[Math.min(N - 1, i + 1)].box, f = s - i, e = f * f * (3 - 2 * f);
    for (const q of ['w', 'h', 'cy']) BOX[q] = lerp(a[q], b[q], e); }
  const dS = fit(BOX, .9 + .06 * zoom, FOV), dO = fit(ALL, 1, FOV_ALL);
  pose(Math.max(0, t), dS, reduce ? 0 : zoom * .14 * Math.sin(time * .4), pos, look);   // sways gently while a story is open
  if (w) { overview(dO, tmpP, tmpL); pos.lerp(tmpP, w); look.lerp(tmpL, w); }
  cam.position.copy(pos); cam.lookAt(look);
  cam.setViewOffset(W, H, W / 2 - (eye.x + eye.w / 2), H / 2 - (eye.y + eye.h / 2), W, H);
  // depth haze: the scene in focus stays crisp, the track and the neighbours behind it sink into the background
  S.fog.near = lerp(dS + 1.5, dO - 22, w); S.fog.far = lerp(dS + 14, dO + 80, w);
  // key light from above the viewer's right shoulder, so every scene is lit the same way and shadows fall back and to the left
  cam.updateMatrixWorld(); right.setFromMatrixColumn(cam.matrixWorld, 0); upv.setFromMatrixColumn(cam.matrixWorld, 1);
  key.target.position.copy(look);
  key.position.copy(pos).sub(look).normalize().multiplyScalar(8).addScaledVector(upv, 8).addScaledVector(right, 4.5).add(look);
  if (w < 1) R.shadowMap.needsUpdate = true;   // from the opening view the shadows are too small to see, so they are not redrawn there

  vis.forEach((v, i) => {
    const d = Math.abs(i - t);
    // Only the scene in focus and its neighbours are drawn and animated; the rest of the 30 are skipped
    // (they would be lost in the haze anyway). The opening view shows them all.
    v.g.visible = w > 0 || d < 1.6;
    const far = w > 0 && d >= 1.6;   // seen from the opening view: draw the baked stand-in instead of the parts
    if (far !== v.far) { v.far = far; v.proxy.visible = far; for (const o of v.parts) o.visible = !far; }
    if (d < 1.6) v.tick(reduce ? 4 : time);
    // the scene in focus is full size and its neighbours step back; in the overview all are shown alike
    const f = Math.max(0, 1 - d); v.g.scale.setScalar(lerp(.3 + .7 * f * f * (3 - 2 * f), .9, w));
  });
  rings.forEach((ring, i) => { ring.scale.setScalar(i === r ? 1.3 : 1); ring.rotation.z += reduce ? 0 : dt * .4; });
  R.render(S, cam);
}
window.spiral = { stats: () => ({ calls: R.info.render.calls, triangles: R.info.render.triangles }) };
$('loading').remove();
frame();
}
}
