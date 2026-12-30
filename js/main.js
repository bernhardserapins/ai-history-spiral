// The page around the world: the year behind the scene, the story card, the era bar, input, film mode.
{
const { eras: E, milestones: M } = window.AI_DATA;
const N = M.length, NEXT = E.length - 1, NOW = M.findIndex(m => m.e === NEXT) - 1;   // NOW: the last milestone before the predictions
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement, body = document.body, $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const name = m => { const s = m.t.replace(/^Prediction: /, ''); return s[0].toUpperCase() + s.slice(1); };

// The text version always reflects the current data (index.html also carries a copy for search engines).
$('timeline').innerHTML = AI_TEXT.timelineHTML(window.AI_DATA);

// Text inside the scenes is painted on canvases, so wait for the font first (briefly: a slow font must not block the page).
const faces = ['700 16px Archivo', '800 16px Archivo', '800 expanded 16px Archivo', '400 16px Archivo'];
const fonts = document.fonts && document.fonts.load ? Promise.race([Promise.all(faces.map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]).catch(() => {}) : Promise.resolve();
fonts.then(start);

function start() {
const canvas = $('scene');
try { if (!ENG.start(canvas)) throw 0; }
catch (e) { root.classList.remove('gl'); $('noGL').hidden = false; $('mode').hidden = true; if (e && e.stack) console.error(e); return; }   // no WebGL: the text version
let open = false, textMode = false, narrow = false, film = false, filmAt = 0, cine = 0, shown = -2;
WORLD.setup({ N, NOW, E, M, reduce });

// ---------- era bar ----------
const spans = E.map((e, k) => { const idx = M.map((m, i) => m.e === k ? i : -1).filter(i => i >= 0); return { k, a: idx[0], n: idx.length, y0: idx.length && M[idx[0]].y, y1: idx.length && M[idx[idx.length - 1]].y }; }).filter(s => s.n);
$('bar').insertAdjacentHTML('afterbegin', spans.map(s => `<button class="${s.k === NEXT ? 'dash' : ''}" style="--c:${E[s.k].c};flex:${s.n}" data-i="${s.a}" data-k="${s.k}" aria-label="Jump to ${esc(E[s.k].n)}, ${s.y0} to ${s.y1}"></button>`).join(''));
const segs = [...$('bar').querySelectorAll('button')], tip = $('tip');
$('today').style.left = ((NOW + 1) / N * 100) + '%';
function label(k, x) { const s = spans.find(q => q.k === k); if (!s) { tip.textContent = ''; return; } tip.innerHTML = `${esc(E[k].n)} <em>${s.y0}–${s.y1}</em>`; const W = $('bar').clientWidth, w = tip.offsetWidth / 2; tip.style.left = Math.max(w, Math.min(W - w, x * W)) + 'px'; }
const home = () => { const i = WORLD.trip ? shown : WORLD.at; if (i >= 0 && i < N) label(M[i].e, (i + .5) / N); else label(-1); };
segs.forEach(b => { const s = spans.find(q => q.k === +b.dataset.k), over = () => label(s.k, (s.a + s.n / 2) / N); b.onclick = () => go(s.a); b.onpointerenter = over; b.onfocus = over; b.onpointerleave = b.onblur = home; });

// ---------- the year and the sky ----------
const yBox = $('year'), yNum = yBox.firstElementChild, sky = $('sky'); let ySeen = '', sSeen = '';
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, k) => { const p = hex(a), q = hex(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };
WORLD.sky = (A, B, k, T) => {
  const s = `linear-gradient(${A.sky.map((c, i) => mix(c, B.sky[i], k) + ' ' + [0, 42, 72, 100][i] + '%').join()})`; if (s !== sSeen) sky.style.background = sSeen = s;
  // the year counts up through the ones in between
  let y = '', op = 0, front = false, guess = false, col = '#fff';
  if (T) { const a = M[T.a], b = M[T.b], half = k < .5; if (a && b) { y = Math.round(a.y + (b.y - a.y) * K.smooth(.1, .9, k)); op = 1; } else { y = (a || b).y; op = a ? 1 - K.smooth(0, .5, k) : K.smooth(.5, 1, k); } front = a && b ? !!(half ? A : B).front : !!(a ? A : B).front; guess = (half ? a || b : b || a).e === NEXT; if (front !== !!(half ? B : A).front) op *= Math.abs(k - .5) * 2; col = mix(A.year, B.year, k); }
  else if (WORLD.at >= 0 && WORLD.at < N) { y = M[WORLD.at].y; op = 1; front = !!A.front; guess = M[WORLD.at].e === NEXT; col = A.year; }
  const st = [y, op.toFixed(2), front, guess, col].join(); if (st === ySeen) return; ySeen = st;
  if (yNum.textContent !== String(y) && y) yNum.textContent = y; yBox.style.opacity = op; yBox.style.color = col; yBox.style.setProperty('--y', col); yBox.classList.toggle('front', front); yBox.classList.toggle('guess', guess);
};

// ---------- the story card ----------
function setOpen(v) { open = v && WORLD.at >= 0 && WORLD.at < N; body.classList.toggle('open', open); $('more').hidden = !open; $('openBtn').textContent = open ? 'Close the story' : 'Read the story'; $('openBtn').setAttribute('aria-expanded', open); $('card').scrollTop = 0; layout(); }
function lead(id, k, way) { const b = $(id), m = M[k]; b.querySelector('span').textContent = m ? m.y : k < 0 ? 'Start' : 'End'; b.title = m ? `${m.y}: ${name(m)}` : k < 0 ? 'The whole spiral' : 'The end of the climb'; b.setAttribute('aria-label', `${way}: ${b.title}`); }
function show(i) {
  if (i === shown) return; shown = i; const on = i >= 0 && i < N;
  body.classList.toggle('intro', i < 0); body.classList.toggle('outro', i >= N);
  const c = on ? M[i].e : -1; segs.forEach(b => { const q = +b.dataset.k === c; b.classList.toggle('cur', q); if (q) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  if (on) {
    const m = M[i]; $('card').style.setProperty('--c', E[m.e].c);
    $('cEra').innerHTML = m.e === NEXT ? `<b>${m.y}, a prediction</b> · ${esc(name(m))}` : `<b>${m.y}</b> · ${esc(name(m))}`;
    $('cTitle').textContent = m.h; $('cText').textContent = m.d; $('cMore').textContent = m.more; $('cSee').textContent = m.see; $('cHuman').textContent = m.hu || ''; $('cHuman').hidden = !m.hu;
    const src = AI_TEXT.sources(m), s = $('cSrc'); s.hidden = !src.length; s.innerHTML = 'Read more: ' + src.map(([l, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(l)}</a>`).join(' · ');
    lead('prev', i - 1, 'Earlier'); lead('next', i + 1, 'Later'); $('card').scrollTop = 0; $('knob').style.left = ((i + .5) / N * 100) + '%';
  }
  home();
  try { history.replaceState(null, '', on ? '#y' + M[i].y : location.pathname + location.search); } catch (_) {}
}
$('openBtn').onclick = () => setOpen(!open);
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
$('start').onclick = () => go(0); $('home').onclick = () => go(-1); $('again').onclick = () => go(-1);
$('share').onclick = async () => { const d = { title: 'A history of AI', text: 'Climb eighty years of AI on one spiral.', url: location.href.split('#')[0] }, b = $('share'); try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); b.textContent = 'Link copied'; setTimeout(() => { b.textContent = 'Share this climb'; }, 2500); } } catch (e) { if (e && e.name !== 'AbortError') { b.textContent = 'Copy the address above'; setTimeout(() => { b.textContent = 'Share this climb'; }, 3500); } } };

// ---------- travel ----------
function go(i, byFilm) { if (!byFilm) setFilm(false); if (i !== WORLD.want) { setOpen(false); WORLD.go(i); } else if (i < 0) setOpen(false); }
const step = d => go(Math.max(-1, Math.min(N, WORLD.want + d)));
WORLD.on.leave = (a, b) => { body.classList.add('away'); body.classList.remove('cine'); cine = 0; if (a < 0 && b >= 0) body.classList.remove('intro'); body.classList.remove('outro'); if (window.SND) SND.travel(a, b); };
WORLD.on.pass = (T, f) => { if (f > .62) { show(T.b); layout(); if (f > .8 && T.b >= 0 && T.b < N && !(STAGES[M[T.b].v].cine && !reduce)) body.classList.remove('away'); } };
WORLD.on.back = i => { shown = -2; show(i); body.classList.remove('away'); };
WORLD.on.arrive = i => { show(i); const d = i >= 0 && i < N && STAGES[M[i].v]; cine = d && d.cine && !reduce ? d.cine : 0; body.classList.toggle('cine', !!cine); body.classList.remove('away'); filmAt = 0; if (window.SND) SND.stage(i, d); layout(); };

// ---------- film: the climb plays by itself ----------
function setFilm(v) { if (v === film) return; film = v; filmAt = 0; body.classList.toggle('film', v); $('play').setAttribute('aria-pressed', v); $('play').textContent = v ? 'Stop' : 'Play'; if (v) { setOpen(false); if (WORLD.at >= N) WORLD.go(-1); else if (WORLD.at < 0) WORLD.go(0); } }
$('play').onclick = () => setFilm(!film); $('film').onclick = () => setFilm(true);
$('sound').onclick = () => { const on = SND.toggle(); $('sound').setAttribute('aria-pressed', on); $('sound').textContent = on ? 'Sound on' : 'Sound off'; if (on) SND.stage(WORLD.at, WORLD.at >= 0 && WORLD.at < N && STAGES[M[WORLD.at].v]); };
function reel(dt) { if (!film || WORLD.trip) return; filmAt += dt; const i = WORLD.at, d = i >= 0 && i < N && STAGES[M[i].v]; if (i >= N) { if (filmAt > 3) setFilm(false); return; } if (filmAt > (d ? d.stay || 6.6 : 2)) WORLD.go(i + 1); }

function setMode(text) { textMode = text; if (text) setFilm(false); root.classList.toggle('gl', !text); $('mode').textContent = text ? '3D spiral' : 'Text version'; if (text) scrollTo(0, 0); else size(); }
$('mode').onclick = () => setMode(!textMode);

// ---------- input ----------
addEventListener('keydown', e => {
  if (textMode || e.metaKey || e.ctrlKey || e.altKey || (e.target.closest && e.target.closest('input,textarea'))) return;
  const k = e.key, onPage = e.target === body || e.target === canvas;   // not on a button or link
  // up and down follow the spiral, which climbs with the years: up is later, down is earlier
  if (['ArrowRight', 'ArrowUp', 'PageUp', 'k'].includes(k)) { step(1); e.preventDefault(); }
  else if (['ArrowLeft', 'ArrowDown', 'PageDown', 'j'].includes(k)) { step(-1); e.preventDefault(); }
  else if (k === 'Home') go(-1); else if (k === 'End') go(N);
  else if (k === 'Escape') { if (film) setFilm(false); else setOpen(false); }
  else if ((k === 'Enter' || k === ' ') && onPage) { if (film) setFilm(false); else if (WORLD.want < 0) go(0); else if (WORLD.want >= N) go(-1); else setOpen(!open); e.preventDefault(); }
});
// Wheel and trackpad: scrolling up climbs the spiral (later), scrolling down goes back down (earlier);
// sideways, right is later. One push moves one milestone. A trackpad keeps sending ever smaller events
// after the fingers lift (momentum); those never start another step, so a flick cannot skip
// several milestones. A new step needs a pause, a stream that clearly picks up again from its
// lowest point, or a change of direction, and never within 0.42s of the last step.
// A mouse wheel moves one milestone per notch. What tells the two apart: a wheel sends whole
// notches from its first event on, a trackpad starts with a few pixels and its sizes vary.
let wAcc = 0, wLow = 1e9, wLast = 0, wLock = 0, wDir = 0, armed = true, mouse = false;
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  // the event's own time, not the time we get to handle it: a slow frame must not look like a pause
  const now = e.timeStamp || performance.now(), d = (-e.deltaY || e.deltaX) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1), a = Math.abs(d);
  const notch = e.deltaMode !== 0 || (a >= 50 && e.wheelDeltaY !== undefined && Math.abs(e.wheelDeltaY) % 120 === 0);
  if (now - wLast > 160) { wAcc = 0; wLow = 1e9; armed = true; mouse = notch; }                     // a pause starts a new gesture
  else if (now >= wLock && !armed && (a > wLow * 2 + 8 || (a > 6 && Math.sign(d) === -wDir))) { armed = true; wAcc = 0; }   // so does a new push, or turning round
  if (!notch) mouse = false;
  wLow = Math.min(wLow, a); wLast = now;
  if (now < wLock || !(armed || mouse)) return;
  wAcc += d;
  if (Math.abs(wAcc) >= 30) { wDir = Math.sign(wAcc); step(wDir); wAcc = 0; armed = false; wLow = a; wLock = now + (mouse ? 160 : 420); }
}, { passive: false });
// Dragging holds the spiral like a page on a phone: pull it down and you climb (later), push it up and you go down (earlier);
// sideways, pulling left is later. It pulls one scene apart and the next one together under your hand; let go past a fifth of the way and it finishes by itself.
let drag = null;
canvas.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, y: e.clientY, d: 0, dir: 0, flat: false, at: performance.now() }; try { canvas.setPointerCapture(e.pointerId); } catch (_) {} });
canvas.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { WORLD.px = e.clientX / innerWidth * 2 - 1; WORLD.py = e.clientY / innerHeight * 2 - 1; }
  if (!drag) return; const dx = drag.x - e.clientX, dy = e.clientY - drag.y; if (!drag.dir) drag.flat = Math.abs(dx) > Math.abs(dy); const d = drag.flat ? dx : dy; drag.d = d;   // the axis is fixed once the pull begins
  if (!drag.dir) { if (Math.abs(d) < 12 || WORLD.trip) return; const b = WORLD.at + Math.sign(d); if (b < -1 || b > N) return; setFilm(false); setOpen(false); drag.dir = Math.sign(d); WORLD.begin(b); }
  WORLD.scrub(d * drag.dir / Math.max(320, Math.min(innerWidth, 900)) * .95);
});
const drop = tap => { if (!drag) return; const g = drag; drag = null; if (g.dir) { const quick = performance.now() - g.at < 350 && g.d * g.dir > 30; WORLD.release(quick || g.d * g.dir / Math.max(320, Math.min(innerWidth, 900)) > .2); } else if (tap && Math.abs(g.d) < 6 && !WORLD.trip) { if (film) setFilm(false); else if (WORLD.at < 0) go(0); else if (WORLD.at < N) { if (cine) { cine = 0; body.classList.remove('cine'); } else setOpen(!open); } } };
canvas.addEventListener('pointerup', () => drop(true)); canvas.addEventListener('pointercancel', () => drop()); canvas.addEventListener('lostpointercapture', () => drop());

const byYear = () => { const y = +(location.hash.match(/^#y(\d{4})$/) || [])[1]; return M.findIndex(m => m.y === y); };
addEventListener('hashchange', () => { const i = byYear(); if (i >= 0 && i !== WORLD.want) go(i); });

// ---------- sizes: the part of the screen the interface leaves free ----------
const free = { x: 0, y: 0, w: 1, h: 1 };
function layout() {
  const W = innerWidth, H = innerHeight; narrow = W / H < 1 || (W <= 760 && H > 500);   // the same rule as in style.css; a phone held sideways is wide
 
  const c = (WORLD.at < 0 ? $('intro') : WORLD.at >= N ? $('ending') : $('card')).getBoundingClientRect(), top = narrow ? Math.min(W * .26, H * .19) + 58 : 60, foot = cine || film ? H - 40 : Math.min(H - 60, c.top || H);
  free.x = 0; free.w = W; free.y = narrow ? top * .8 : 0; free.h = narrow ? Math.max(120, foot - free.y) : H; WORLD.layout(W, H, narrow, free);
}
function size() { if (textMode) return; layout(); ENG.size(innerWidth, innerHeight); home(); }
new ResizeObserver(size).observe(body); new ResizeObserver(layout).observe($('card'));
const hadFont = !document.fonts || !document.fonts.check || document.fonts.check(faces[1]);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (!hadFont) K.paints.forEach(f => f()); });   // the font came late: paint every card again

const first = byYear(); WORLD.jump(first >= 0 ? first : -1); if (first >= 0 || reduce) WORLD.introDone(); size();
const clock = new THREE.Clock(); let oy = 0, manual = false;
function tick(dt) { oy += ((open && !narrow ? 1 : 0) - oy) * Math.min(1, dt * 4); WORLD.open = oy; if (cine && !WORLD.trip) { cine -= dt; if (cine <= 0) { cine = 0; body.classList.remove('cine'); layout(); } } reel(dt); if (ENG.pace(dt)) ENG.size(innerWidth, innerHeight); WORLD.frame(dt); }
function frame() { if (manual) return; requestAnimationFrame(frame); const dt = Math.min(clock.getDelta(), .1); if (!textMode) tick(dt); }
// For tests and pictures: spiral.manual() stops the clock, spiral.run(seconds, step) moves it on.
window.spiral = { stats: () => ({ ...ENG.info, quality: ENG.q }), go, manual() { manual = true; }, run(s, dt = 1 / 30) { for (let x = 0; x < s - 1e-6; x += dt) { const last = x + dt >= s - 1e-6, d = ENG.draw; if (!last) ENG.draw = () => {}; tick(dt); ENG.draw = d; } }, tick };
$('loading').classList.add('done'); setTimeout(() => $('loading').remove(), 700);
frame();
}
}
