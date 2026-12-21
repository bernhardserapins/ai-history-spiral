{
const { eras: E, milestones: M } = window.AI_DATA;
const N = M.length, NOW = M.findIndex(m => m.e === 6) - 1;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);
const lerp = (a, b, k) => a + (b - a) * k;

// ---------- scene ----------
const canvas = $('scene');
const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
// The renderer leaves colours untouched (no output encoding), so a hex used in 3D is the same colour
// as that hex in the stylesheet. Keep the total light near 1, or lit faces drift off the palette.
const S = new THREE.Scene();
S.fog = new THREE.Fog(new THREE.Color('#e3eef1'), 20, 60);   // same colour as --bg
const FOV = 36, FOV_ALL = 52;   // a flat, poster-like lens for one scene; a wider one for the whole spiral
const cam = new THREE.PerspectiveCamera(FOV, 1, .1, 900);
S.add(new THREE.HemisphereLight(0xffffff, 0xdfe9ec, .86));
const key = new THREE.DirectionalLight(0xffffff, .36); S.add(key, key.target);   // follows the camera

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
const vis = [], pins = [], bb = new THREE.Box3(), mid = (v, a, b) => Math.max(a, Math.min(b, v));
M.forEach((m, i) => {
  const a = ang(i), y = hgt(i), c = E[m.e].c, fut = m.e === 6, ca = Math.cos(a), sa = Math.sin(a);
  const p = new THREE.Vector3(ca * RH, y, sa * RH);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), new THREE.MeshStandardMaterial({ color: c, roughness: .35 }));
  dot.position.copy(p); S.add(dot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.85, .07, 10, 48), new THREE.MeshStandardMaterial({ color: c, transparent: fut, opacity: fut ? .5 : 1 }));
  ring.position.copy(p); ring.lookAt(0, y, 0); S.add(ring);
  const v = buildVisual(m.v, c, fut);
  // Measure the scene over a stretch of its animation, so the camera can frame each one to its own
  // height: a flat chessboard is shown closer than a tall tree. The box runs from just under the
  // plinth's front edge to just above the tallest part.
  { let top = 0, wide = 0;
    for (let s = 0; s < 24; s++) { v.tick(s); bb.setFromObject(v.g); top = Math.max(top, bb.max.y); wide = Math.max(wide, -bb.min.x, bb.max.x); }
    top = mid(top, 2.5, 4.8); v.top = top; v.box = { w: mid(2 * wide + .6, 6.2, 7.4), h: top + 1.5, cy: (top - .5) / 2 }; }
  v.g.position.set(ca * RV, y + LIFT, sa * RV);
  v.g.rotation.y = Math.PI / 2 - a;
  S.add(v.g); vis.push(v);
  S.add(rod(p, new THREE.Vector3(ca * (RV - 1.8), y + LIFT - .1, sa * (RV - 1.8)), .035, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: fut ? .35 : .6 })));
  pins.push({ p: v.g.position.clone().add(new THREE.Vector3(0, v.top + .3, 0)), ring });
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
const ALL = { w: 2 * RV + 10, h: 46, cy: 20 };   // the opening view: the spiral from 1943 upwards, running off the top
const EL = .2;                               // camera elevation above the scene, radians
const free = { x: 0, y: 0, w: 1, h: 1 }, eye = { x: 0, y: 0, w: 0, h: 0 };
let t = -1, target = -1, open = false, zoom = 0, active = -2, narrow = false, avoid = [], sizes = [];
const pos = new THREE.Vector3(), look = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
const right = new THREE.Vector3(), upv = new THREE.Vector3();
function pose(s, d, sway, P, Lk) {
  const a = ang(s), y = hgt(s) + LIFT + BOX.cy, c = Math.cos(EL) * d;
  Lk.set(Math.cos(a) * RV, y, Math.sin(a) * RV);
  P.set(Lk.x + Math.cos(a + sway) * c, y + Math.sin(EL) * d, Lk.z + Math.sin(a + sway) * c);
}
function overview(d, P, Lk) { Lk.set(0, ALL.cy, 0); P.set(-.16 * d, ALL.cy + .2 * d, .97 * d); }

// ---------- UI ----------
const labels = $('labels');
labels.innerHTML = M.map((m, i) => `<button class="lbl" data-i="${i}" style="--c:${E[m.e].c}" tabindex="-1"><small>${m.y}${i === NOW ? ' · today' : ''}</small>${m.t}</button>`).join('');
const L = [...labels.children];
labels.addEventListener('click', e => { const b = e.target.closest('.lbl'); if (b) go(+b.dataset.i); });

const spans = E.map((e, k) => { const idx = M.map((m, i) => m.e === k ? i : -1).filter(i => i >= 0); return { k, a: idx[0], n: idx.length }; });
$('bar').insertAdjacentHTML('afterbegin', spans.map(s => `<button class="${s.k === 6 ? 'dash' : ''}" style="--c:${E[s.k].c};flex:${s.n}" data-i="${s.a}">${E[s.k].n}</button>`).join(''));
$('bar').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(+b.dataset.i); });

const clamp = v => Math.max(-1, Math.min(N - 1, v));
function go(i) { target = clamp(i); if (target < 0) setOpen(false); }
function setOpen(v) { open = v && target >= 0; document.body.classList.toggle('open', open); $('more').hidden = !open; $('openBtn').textContent = open ? 'Close the story' : 'Open the story'; $('openBtn').setAttribute('aria-expanded', open); }
$('openBtn').onclick = () => setOpen(!open);
$('prev').onclick = () => go(Math.round(target) - 1);
$('next').onclick = () => go(Math.round(target) + 1);
$('start').onclick = () => go(0);
addEventListener('keydown', e => {
  if (e.target.closest && e.target.closest('input,textarea')) return;
  const k = e.key;
  if (['ArrowRight', 'ArrowDown', 'PageDown', 'j'].includes(k)) { go(Math.round(target) + 1); e.preventDefault(); }
  else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'k'].includes(k)) { go(Math.round(target) - 1); e.preventDefault(); }
  else if (k === 'Home') go(-1); else if (k === 'End') go(N - 1);
  else if (k === 'Escape') setOpen(false);
});
canvas.addEventListener('wheel', e => { e.preventDefault(); target = clamp(target + Math.sign(e.deltaY) * Math.min(Math.abs(e.deltaY), 120) * .006); snap(); }, { passive: false });
let drag = null, idle;
function snap() { clearTimeout(idle); idle = setTimeout(() => { target = Math.round(target); }, 220); }
canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, t: target, moved: 0 }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.y - e.clientY) + (drag.x - e.clientX) * .7; drag.moved = Math.max(drag.moved, Math.abs(d)); target = clamp(drag.t + d * .01); });
canvas.addEventListener('pointerup', e => { if (drag && drag.moved < 6) pick(e); drag = null; target = Math.round(target); });
// click a scene to open its story
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
function pick(e) {
  ndc.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ndc, cam);
  let best = -1, bd = 1e9;
  vis.forEach((v, i) => { if (Math.abs(i - t) > 2.5) return; const h = ray.intersectObject(v.g, true)[0]; if (h && h.distance < bd) { bd = h.distance; best = i; } });
  if (best < 0) return;
  if (best === Math.round(target)) setOpen(!open); else go(best);
}

function show(i) {
  if (i === active) return; active = i;
  document.body.classList.toggle('intro', i < 0);
  if (i < 0) {
    $('yNum').textContent = '1943'; $('yEra').textContent = 'to today, and beyond';
    try { history.replaceState(null, '', location.pathname + location.search); } catch (_) {}   // no milestone in the address
    return;
  }
  const m = M[i], e = E[m.e];
  $('yNum').textContent = m.y; $('yEra').textContent = e.n;
  const card = $('card'); card.style.setProperty('--c', e.c);
  $('cEra').textContent = m.y + ' · ' + (m.e === 6 ? 'Prediction' : e.n) + ' · ' + (i + 1) + ' of ' + N;
  { const tt = m.t.replace(/^Prediction: /, ''); $('cTitle').textContent = tt[0].toUpperCase() + tt.slice(1); }
  $('cText').textContent = m.d; $('cMore').textContent = m.more; $('cSee').textContent = m.see;
  const s = $('cSrc'); if (m.src) { s.hidden = false; s.href = m.src[1]; s.textContent = 'Read more: ' + m.src[0]; } else s.hidden = true;
  card.scrollTop = 0;
  // the arrows say where they lead (tooltip and screen-reader name)
  { const name = k => k < 0 ? 'Back to the whole spiral' : M[k].y + ' · ' + M[k].t;
    for (const [id, k] of [['prev', i - 1], ['next', i + 1]]) { const b = $(id), ok = k < N; b.disabled = !ok; b.title = ok ? name(k) : ''; b.setAttribute('aria-label', ok ? (k < i ? 'Earlier: ' : 'Later: ') + name(k) : 'No later milestone'); } }
  $('knob').style.left = (i / (N - 1) * 100) + '%';
  $('bar').querySelectorAll('button').forEach((b, k) => b.classList.toggle('cur', k === m.e));
  try { history.replaceState(null, '', '#y' + m.y); } catch (_) {}
}

function fromHash() { const y = +(location.hash.match(/^#y(\d{4})$/) || [])[1]; const i = M.findIndex(m => m.y === y); if (i >= 0) { target = t = i; } }
addEventListener('hashchange', () => { const y = +(location.hash.match(/^#y(\d{4})$/) || [])[1]; const i = M.findIndex(m => m.y === y); if (i >= 0 && i !== active) go(i); });

// Work out the free part of the screen, and what the floating labels must keep clear of.
function layout() {
  const W = innerWidth, H = innerHeight;
  const c = (document.body.classList.contains('intro') ? $('intro') : $('card')).getBoundingClientRect();
  const yr = $('year').getBoundingClientRect(), bar = $('bar').getBoundingClientRect();
  if (narrow) { free.x = 8; free.w = W - 16; free.y = yr.height ? yr.bottom + 4 : 52; free.h = c.top - 10 - free.y; }
  else { free.x = 16; free.w = c.left - 40; free.y = 56; free.h = bar.top - 16 - 56; }
  free.w = Math.max(free.w, 120); free.h = Math.max(free.h, 120);
  avoid = [c, yr, bar, $('title').getBoundingClientRect()].filter(r => r.width);
  sizes = L.map(el => [el.offsetWidth, el.offsetHeight]);
  if (!eye.w) Object.assign(eye, free);
}

// Floating name tags for the neighbouring scenes. A tag shows only where it fits completely:
// inside the screen and clear of the title, the year, the card and the era bar.
const v3 = new THREE.Vector3();
function drawLabels() {
  const W = innerWidth, H = innerHeight, hw = W / 2, hh = H / 2, pad = 8;
  pins.forEach((p, i) => {
    const el = L[i], d = Math.abs(i - t);
    let on = t > -.4 && i !== Math.round(t) && d < 1.6;
    if (on) {
      v3.copy(p.p).project(cam);
      const [w, h] = sizes[i], ax = v3.x * hw + hw, x = ax - w / 2, y = -v3.y * hh + hh - h;
      on = v3.z < 1 && ax > free.x && ax < free.x + free.w && x > pad && y > pad && x + w < W - pad && y + h < H - pad &&
        !avoid.some(r => x < r.right + pad && x + w > r.left - pad && y < r.bottom + pad && y + h > r.top - pad);
      if (on) { el.style.opacity = Math.max(0, 1.4 - d / 1.6).toFixed(2); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
    }
    el.style.visibility = on ? 'visible' : 'hidden';
  });
}

function size() {
  const w = innerWidth, h = innerHeight; narrow = w <= 760;
  R.setSize(w, h, false); layout();
}
new ResizeObserver(size).observe(document.body);
{ const ro = new ResizeObserver(layout); ['card', 'intro', 'year'].forEach(id => ro.observe($(id))); }
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
fromHash(); show(t < 0 ? -1 : t); size();

const clock = new THREE.Clock(); let time = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), .1), W = innerWidth, H = innerHeight; time += dt;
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
  // key light from over the viewer's right shoulder, so every scene is lit the same way
  cam.updateMatrixWorld(); right.setFromMatrixColumn(cam.matrixWorld, 0); upv.setFromMatrixColumn(cam.matrixWorld, 1);
  key.target.position.copy(look);
  key.position.copy(pos).sub(look).normalize().multiplyScalar(9).addScaledVector(upv, 7).addScaledVector(right, 4).add(look);

  vis.forEach((v, i) => {
    const d = Math.abs(i - t); if (d < 2.6) v.tick(reduce ? 4 : time);
    // the scene in focus is full size and its neighbours step back; in the overview all are shown alike
    const f = Math.max(0, 1 - d); v.g.scale.setScalar(lerp(.3 + .7 * f * f * (3 - 2 * f), .9, w));
  });
  pins.forEach((p, i) => { p.ring.scale.setScalar(i === r ? 1.3 : 1); p.ring.rotation.z += reduce ? 0 : dt * .4; });
  drawLabels();
  R.render(S, cam);
  requestAnimationFrame(frame);
}
$('loading').remove();
frame();
}
