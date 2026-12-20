{
const { eras: E, milestones: M } = window.AI_DATA;
const N = M.length, NOW = M.findIndex(m => m.e === 6) - 1;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = id => document.getElementById(id);

// ---------- scene ----------
const canvas = $('scene');
const R = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
R.setPixelRatio(Math.min(devicePixelRatio, 2));
R.outputEncoding = THREE.sRGBEncoding;
const S = new THREE.Scene();
const cam = new THREE.PerspectiveCamera(50, 1, .1, 500);
S.add(new THREE.HemisphereLight(0xffffff, 0x9fb6bf, .85));
const sun = new THREE.DirectionalLight(0xffffff, .75); sun.position.set(8, 20, 12); S.add(sun);

// The spiral: milestone i sits at angle i*STEP, height i*RISE.
const STEP = .62, RISE = 1.9, RH = 8, RV = 15;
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

// milestones: marker on the spiral, a spoke out to the plinth, and the scene
const vis = [], pins = [];
M.forEach((m, i) => {
  const a = ang(i), y = hgt(i), c = E[m.e].c, fut = m.e === 6;
  const p = new THREE.Vector3(Math.cos(a) * RH, y, Math.sin(a) * RH);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(.42, 24, 16), new THREE.MeshStandardMaterial({ color: c, roughness: .35 }));
  dot.position.copy(p); S.add(dot);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(.85, .07, 10, 48), new THREE.MeshStandardMaterial({ color: c, transparent: fut, opacity: fut ? .5 : 1 }));
  ring.position.copy(p); ring.lookAt(0, y, 0); S.add(ring);
  const v = buildVisual(m.v, c, fut);
  v.g.position.set(Math.cos(a) * RV, y - 1.4, Math.sin(a) * RV);
  v.g.rotation.y = Math.PI / 2 - a;
  v.g.scale.setScalar(.95);
  S.add(v.g); vis.push(v);
  const spoke = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, RV - RH - 2.7, 6), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .5 }));
  spoke.position.set(Math.cos(a) * (RH + (RV - RH - 2.7) / 2), y - 1.4, Math.sin(a) * (RH + (RV - RH - 2.7) / 2));
  spoke.rotation.z = Math.PI / 2; spoke.rotation.y = -a; S.add(spoke);
  pins.push({ p: v.g.position.clone().add(new THREE.Vector3(0, 5.2, 0)), dot, ring });
});
// dust
{
  const n = 1400, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * 7, r = 4 + Math.random() * 30; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = -6 + Math.random() * (hgt(N) + 12); pos[i * 3 + 2] = Math.sin(a) * r; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  S.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x7f9ea9, size: .08, transparent: true, opacity: .55 })));
}
// a slim central axis
{ const ax = new THREE.Mesh(new THREE.CylinderGeometry(.05, .05, hgt(N) + 6, 6), new THREE.MeshBasicMaterial({ color: 0x9fb6bf })); ax.position.y = hgt(N) / 2 - 2; S.add(ax); }

function fog() {
  const bg = new THREE.Color(getComputedStyle(document.body).backgroundColor), dark = bg.r + bg.g + bg.b < 1.2;
  S.fog = new THREE.Fog(bg, 24, 66);
  vis.forEach(v => v.plinth.material.color.set(dark ? '#29434d' : '#ffffff'));
}

// ---------- camera ----------
let t = -1, target = -1, open = false, zoom = 0, active = -2, narrow = false;
const pos = new THREE.Vector3(), look = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpL = new THREE.Vector3();
function pose(s, z, P, L) {
  const a = ang(s), y = hgt(s), d = (narrow ? 16 : 12.5) - z * 4.5;
  const vx = Math.cos(a) * RV, vz = Math.sin(a) * RV;
  const right = [Math.sin(a), -Math.cos(a)];
  P.set(Math.cos(a + .02) * (RV + d), y + 2.8 - z * 1.2, Math.sin(a + .02) * (RV + d));
  const k = narrow ? 0 : 2.8 + z * 1.4;
  L.set(vx + right[0] * k, y + (narrow ? -.9 : .55), vz + right[1] * k);
}
function overview(P, L) { const top = hgt(N - 1); P.set(-10, top * .36, 66); L.set(narrow ? 0 : 13, top * .46, 0); }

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
  if (i < 0) { $('yNum').textContent = '1943'; $('yEra').textContent = 'to today, and beyond'; L.forEach(l => l.classList.remove('on')); return; }
  const m = M[i], e = E[m.e];
  $('yNum').textContent = m.y; $('yEra').textContent = e.n;
  const card = $('card'); card.style.setProperty('--c', e.c);
  $('cEra').textContent = (m.e === 6 ? 'Prediction · ' : '') + e.n + ' · ' + (i + 1) + ' of ' + N;
  { const tt = m.t.replace(/^Prediction: /, ''); $('cTitle').textContent = tt[0].toUpperCase() + tt.slice(1); }
  $('cText').textContent = m.d; $('cMore').textContent = m.more; $('cSee').textContent = m.see;
  const s = $('cSrc'); if (m.src) { s.hidden = false; s.href = m.src[1]; s.textContent = 'Read more: ' + m.src[0]; } else s.hidden = true;
  L.forEach((l, k) => l.classList.toggle('on', k === i));
  $('knob').style.left = (i / (N - 1) * 100) + '%';
  $('bar').querySelectorAll('button').forEach((b, k) => b.classList.toggle('cur', k === m.e));
  try { history.replaceState(null, '', '#y' + m.y); } catch (_) {}
}

function fromHash() { const y = +(location.hash.match(/^#y(\d{4})$/) || [])[1]; const i = M.findIndex(m => m.y === y); if (i >= 0) { target = t = i; } }
addEventListener('hashchange', () => { const y = +(location.hash.match(/^#y(\d{4})$/) || [])[1]; const i = M.findIndex(m => m.y === y); if (i >= 0 && i !== active) go(i); });

const v3 = new THREE.Vector3();
function drawLabels() {
  const hw = innerWidth / 2, hh = innerHeight / 2;
  pins.forEach((p, i) => {
    const el = L[i], d = Math.abs(i - t), show = t > -.4 && i !== Math.round(t) && d < 1.6;
    if (!show) { el.style.opacity = 0; el.style.visibility = 'hidden'; return; }
    v3.copy(p.p).project(cam);
    if (v3.z > 1 || Math.abs(v3.x) > 1.1) { el.style.visibility = 'hidden'; return; }
    el.style.visibility = 'visible'; el.style.opacity = Math.max(0, 1.4 - d / 1.6).toFixed(2);
    el.style.transform = `translate(-50%,-100%) translate(${(v3.x * hw + hw).toFixed(1)}px,${(-v3.y * hh + hh).toFixed(1)}px)`;
  });
}

function size() {
  const w = innerWidth, h = innerHeight; narrow = w < 760;
  R.setSize(w, h, false); cam.aspect = w / h; cam.fov = narrow ? 62 : 50; cam.updateProjectionMatrix();
}
new ResizeObserver(size).observe(document.body); size();
new MutationObserver(fog).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', fog);
fog(); fromHash();

const clock = new THREE.Clock(); let time = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), .1); time += dt;
  t += (target - t) * (reduce ? 1 : 1 - Math.pow(.0015, dt)); if (Math.abs(target - t) < 1e-4) t = target;
  zoom += ((open ? 1 : 0) - zoom) * (reduce ? 1 : 1 - Math.pow(.002, dt));
  const r = Math.round(t); show(r < 0 && t < -.5 ? -1 : Math.max(0, r));
  // camera: overview before the first milestone, then follow the spiral
  const s = Math.max(0, t); pose(s, zoom, pos, look);
  let w = 0; if (t < 0) { overview(tmpP, tmpL); w = 1 - (t + 1) ** 2 * (3 - 2 * (t + 1)); pos.lerp(tmpP, w); look.lerp(tmpL, w); }
  if (S.fog) { S.fog.near = 24 + w * 40; S.fog.far = 66 + w * 70; }
  cam.position.copy(pos); cam.lookAt(look);
  vis.forEach((v, i) => { const near = Math.abs(i - t) < 2.6; if (near) v.tick(reduce ? 4 : time); });
  pins.forEach((p, i) => { const on = i === r; p.ring.scale.setScalar(on ? 1.3 : 1); p.ring.rotation.z += reduce ? 0 : dt * .4; });
  drawLabels();
  R.render(S, cam);
  requestAnimationFrame(frame);
}
$('loading').remove();
frame();
}
