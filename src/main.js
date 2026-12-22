import Lenis from 'lenis';
import { createStage, S } from './stage.js';
import { createHero } from './hero.js';
import { createIso } from './iso.js';
import { createVoice } from './voice.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, fine = matchMedia('(hover:hover)').matches; let still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), pc = v => (v * 100).toFixed(2) + '%';
const COL = { night: '#0c0c0e', name: '#f4f1ea', warm: '#ffb02e' };
let paused = false; const small = () => innerWidth < 820 || innerWidth < innerHeight; if (still) root.classList.add('still');
const ptr = { x: innerWidth * .45, y: innerHeight * .45, sx: 0, sy: 0, px: 0, py: 0, pow: 0, on: false }, tilt = { x: 0, y: 0 };

/* Where a tall section is: 0 when its pinned screen starts, 1 when it lets go. */
const track = el => { const r = el.getBoundingClientRect(), pin = $('.pin', el).offsetHeight; return { r, past: -r.top, run: r.height - pin, p: clamp(-r.top / (r.height - pin)), seen: r.bottom > 0 && r.top < innerHeight }; };

/* ---- Project titles: letters near your attention take more of the line ---- */
const elastics = $$('.elastic').map(el => { const t = el.textContent; el.textContent = ''; const ls = [...t].map(c => { const s = document.createElement('span'); s.ariaHidden = 'true'; if (c === ' ') { s.className = 'sp'; s.innerHTML = '&nbsp;'; } else s.textContent = c; el.append(s); return s; }).filter(s => !s.className); return { el, ls, w: ls.map(() => 50), name: el.classList.contains('name') }; });
function fitName() { const e = elastics.find(q => q.name), room = e.el.clientWidth; e.ls.forEach(l => { l.o = 0; l.style.setProperty('--w', 95); }); e.el.style.setProperty('--name', '100px'); const need = e.ls.reduce((a, l) => a + l.offsetWidth, 0) + 26; e.el.style.setProperty('--name', Math.min(room / need * 98, innerHeight * .4) + 'px'); }
function elastic(dt, time) {
  for (const e of elastics) {
    const r = e.el.getBoundingClientRect(); if (r.bottom < -80 || r.top > innerHeight + 80) continue; const enter = e.name ? ease(clamp(time / 1.4)) : ease(clamp((innerHeight * 1.02 - r.top) / (innerHeight * .5))), near = ptr.on && fine ? clamp(1 - Math.abs(ptr.y - (r.top + r.height / 2)) / 420) : 0;
    const k = e.ls.map((l, i) => { const b = l.getBoundingClientRect(), d = (ptr.x - (b.left + b.width / 2)) / 210; return Math.exp(-d * d) * near * 1.5 + (still || paused ? 0 : Math.cos(time * .9 - i * .75) * .5 + .5) * .38 * (1 - near * .8); }), m = k.reduce((a, b) => a + b, 0) / k.length;
    e.ls.forEach((l, i) => { e.w[i] = still ? 95 : damp(e.w[i], clamp(lerp(50, 96, enter) + (k[i] - m) * 46 * enter, 50, 150), 9, dt); const o = Math.round(e.w[i] * 2) / 2; if (l.o !== o) { l.o = o; l.style.setProperty('--w', o); } });
  }
}

/* ---- Hero photo ---- */
const hero = $('.hero'), heroIn = $('.hero-in'), copyEl = $('.hero-copy'), nameEl = $('.name'); let photo, inn = 0;
function drawHero(t, dt) {
  const s = track(hero); if (!s.seen) return; const go = still ? 0 : s.p; inn = still ? 1 : Math.min(1, inn + real / 2.6); hero.pow = still ? 0 : damp(hero.pow || 0, ptr.on && fine ? 1 : 0, 3, dt);
  if (!still) { const o = 1 - ease(clamp(go * 2.4)); copyEl.style.opacity = o; copyEl.style.visibility = o < .02 ? 'hidden' : ''; nameEl.style.transform = `translateY(${(ease(clamp(go * 1.5)) * 130).toFixed(1)}%)`; nameEl.style.visibility = go > .7 ? 'hidden' : ''; }
  if (photo && !(photo.done && (still || go >= 1))) { photo.draw({ t: still ? 2 : t, form: inn, go, x: ptr.sx, y: ptr.sy, pow: hero.pow }); photo.done = still || go >= 1; }
}

/* ---- About: words light up as you read ---- */
const about = $('.about'), say = $('.say'); say.innerHTML = say.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' '); const words = $$('span', say);
const rest = (x, n, hold = .55) => { const i = Math.min(n - 1, Math.floor(x)), f = x - i; return i >= n - 1 ? n - 1 : i + ease(clamp((f - hold) / (1 - hold))); };
function drawAbout() { if (still) return; const r = say.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight) return; const p = clamp((innerHeight * .86 - r.top) / (r.height + innerHeight * .1)) * (words.length + 5); words.forEach((w, i) => w.style.setProperty('--o', clamp((p - i) / 4, .14, 1).toFixed(2))); }

/* ---- Project particles ---- */
const C = { bg: [.039, .039, .043], warm: [[.13, .09, .04], [.78, .5, .16], [1, .94, .84]], metal: [[.09, .088, .085], [.55, .53, .5], [1, .97, .92]] };
const scenes = {
  dust: { s: S.dust, c: C.metal, dim: .6, z: .6, pose: () => ({}) }, hush: { s: S.dust, c: C.metal, dim: .4, z: .6, pose: () => ({}) },
  saathi: { s: S.saathi, c: C.warm, z: .92, dim: 1, pose: (p, v) => small() ? { s: v.hh * 1.12, y: v.hh * .4, ry: tilt.x * .3 } : { s: v.hh * 1.62, x: v.hw * .42, y: v.hh * .3, ry: tilt.x * .4 - .12, rx: tilt.y * .1 } },
  engine: { s: S.engine, c: C.metal, dim: 1, pose: (p, v) => small() ? { s: v.hw * .24, y: v.hh * .32, x: v.hw * .02, rx: .3, ry: .62 + p * .5 + tilt.x * .2 } : { s: v.hh * lerp(.4, .225, ease(clamp(p * 3))), x: v.hw * lerp(-.1, -.4, ease(clamp(p * 2.4 - .25))), y: v.hh * lerp(.2, .02, p), rx: .28 + tilt.y * .15, ry: .55 + p * .9 + tilt.x * .3 } },
  india: { s: S.india, c: C.metal, dim: 1, pose: (p, v) => small() ? { s: v.hw * .98, y: v.hh * .34, rx: -.7, rz: .1 + p * .1 } : { s: v.hh * 1.02, x: v.hw * .44, y: v.hh * .04, rx: -.82 + p * .3 + tilt.y * .12, ry: tilt.x * .15, rz: .22 - p * .25 } },
  face: { s: S.face, c: C.metal, z: .85, dim: 1, pose: (p, v) => small() ? { s: v.hw * .72, y: v.hh * .36, ry: tilt.x * .5, rx: tilt.y * .3 } : { s: v.hh * .64, x: -v.hw * .47, y: v.hh * .06, ry: tilt.x * .62 + .12, rx: tilt.y * .36 } },
};
const marks = $$('[data-scene]').map(el => ({ el, k: el.dataset.scene, top: 0, h: 1 })), work = $('#work');
const measure = () => { for (const m of marks) { m.top = m.el.getBoundingClientRect().top + scrollY; const s = $('.show', m.el); m.h = s ? s.offsetTop + innerHeight * .7 : m.el.offsetHeight; } };
let stage; const ready = m => stage.loaded.has(scenes[m].s);
const LOOP = [['hello', 'Hello'], ['how_are_you', 'How are you'], ['friend', 'Friend'], ['family', 'Family'], ['happy', 'Happy']]; let li = 0, st = 0; const signEl = $('#sign');
function signing(dt) { const an = stage.info.anim; if (!an) return; const c = an.clips[LOOP[li][0]]; if (!paused) st += dt; if (st > c.dur + .55) { st = 0; li = (li + 1) % LOOP.length; signEl.textContent = LOOP[li][1]; } const f = still ? (c.f - 1) * .5 : clamp(st / c.dur) * (c.f - 1), a = Math.floor(f); stage.U.uFrame.value.set(c.at + Math.min(c.f - 1, a), c.at + Math.min(c.f - 1, a + 1), f - a, 1); }
const PART = [['Fan', -2.05, 1.5, -1.75], ['Low-pressure compressor', -1.1, .78, -1.05], ['High-pressure compressor', .15, .66, -.35], ['Combustor', 1.25, .68, .3], ['High-pressure turbine', 1.82, .7, .85], ['Low-pressure turbine', 2.5, .95, 1.45]];
const partEls = PART.map(([n]) => { const s = document.createElement('span'); s.textContent = n; $('#parts').append(s); return s; }), lock = $('#lock'), gaze = $('#gaze'), hud = $('.hud'); let gz = '';
const box = b => { lock.classList.toggle('on', !!b); if (!b) return; lock.style.transform = `translate(${b[0]}px,${b[1]}px)`; lock.style.width = b[2] - b[0] + 'px'; lock.style.height = b[3] - b[1] + 'px'; };
const shows = $$('.show').map(el => ({ el, fx: el.dataset.fx, frame: $('.frame', el), figs: $$('figure', el), caps: $$('.caps p', el), ticks: $$('.ticks i', el) }));
function drawStage(time, dt) {
  const w = work.getBoundingClientRect(), y = scrollY, vh = innerHeight, on = about.getBoundingClientRect().top < vh * 1.2 && w.bottom > 0 && $('.also').getBoundingClientRect().top > 0; hud.style.visibility = $('#stage').style.visibility = on ? '' : 'hidden'; if (!on) return;
  const U = stage.U, V = stage.view; let i = 0; for (let k = 1; k < marks.length; k++) if (y + vh * .92 > marks[k].top) i = k; const cur = marks[i], prev = marks[Math.max(0, i - 1)]; let mix = i ? clamp((y + vh * .92 - cur.top) / (vh * .72)) : 1, A = i ? prev.k : 'dust', B = cur.k;
  if (!ready(A)) A = 'dust'; if (!ready(B)) { B = A; mix = 1; } if (still) mix = mix > .5 ? 1 : 0;
  const prog = k => { const m = marks.find(q => q.k === k); return clamp((y - m.top + vh * .1) / (m.h - vh * .6)); }, a = scenes[A], b = scenes[B]; U.uA.value = a.s; U.uB.value = b.s; U.uMix.value = mix; stage.col('A', a.c); stage.col('B', b.c); stage.mat(U.uMA.value, a.pose(prog(A), V)); stage.mat(U.uMB.value, b.pose(prog(B), V));
  let over = 0; for (const f of shows) { const r = f.el.getBoundingClientRect(); over = Math.max(over, clamp((Math.min(vh, r.bottom) - Math.max(0, r.top)) / (vh * .7))); } U.uDim.value = lerp(a.dim, b.dim, ease(mix)) * (1 - (small() ? .92 : .85) * over); stage.size(lerp(a.z || 1, b.z || 1, ease(mix))); U.uBg.value.setRGB(...C.bg);
  const ep = prog('engine'); U.uExplode.value = still ? 0 : ease(clamp((ep - .1) / .3)) * (1 - .35 * ease(clamp((ep - .7) / .3))); U.uHeat.value = .25 + ep * .9; U.uPtr.value.set((ptr.sx / V.w * 2 - 1) * V.hw, (1 - ptr.sy / V.h * 2) * V.hh, still ? 0 : ptr.pow * .6); U.uTime.value = still ? 4 : time; U.uGaze.value.set(tilt.x, -tilt.y);
  if (A === 'saathi' || B === 'saathi') signing(dt);
  if (B === 'face' && mix > .9 && over < .25) { const q = stage.info.oval.map(o => stage.project(U.uMB.value, ...o)), xs = q.map(o => o[0]), ys = q.map(o => o[1]); box(small() && y > cur.top + vh * .25 ? null : [Math.min(...xs) - 18, Math.min(...ys) - 18, Math.max(...xs) + 18, Math.max(...ys) + 18]); } else box(null);
  const g = Math.abs(tilt.x) < .22 && Math.abs(tilt.y) < .3 ? 'centre' : Math.abs(tilt.x) * 1.2 > Math.abs(tilt.y) ? tilt.x > 0 ? 'right' : 'left' : tilt.y > 0 ? 'down' : 'up'; if (g !== gz) gaze.textContent = gz = g;
  const lab = B === 'engine' && mix > .9 ? clamp((U.uExplode.value - .75) * 5) * (1 - clamp(over * 3)) : 0; partEls.forEach((el, k) => { el.style.opacity = lab; if (lab) { const [, x, r, o] = PART[k], p = stage.project(U.uMB.value, x + o * U.uExplode.value, -r - .1 - (k % 2) * .5, 0); el.style.transform = `translate(${p[0]}px,${p[1]}px) translateX(-50%)`; } });
  stage.render();
}

/* ---- Screenshots: each project's screen tips up to face you, then changes in its own way ---- */
const fx = {
  deck: (f, d) => { const e = clamp(d), b = Math.max(0, -d); f.style.transform = d > 0 ? `translate3d(0,${-e * 128}%,${e * 60}px) rotateX(${e * 34}deg)` : `translate3d(0,${b * 5.5}%,${-b * 110}px)`; f.style.filter = b > .01 ? `brightness(${1 - Math.min(b, 1.6) * .38})` : ''; f.style.zIndex = 5 - f.i; return d < 1; },
  scan: (f, d) => { f.style.clipPath = d < 0 ? `inset(-12% ${pc(clamp(-d))} -30% -12%)` : 'none'; f.style.zIndex = f.i; return d > -1 && d < 1; },
  drum: (f, d) => { const w = f.offsetWidth * .72; f.style.transform = `translateZ(${-w}px) rotateY(${-d * 78}deg) translateZ(${w}px)`; f.style.opacity = clamp(1.5 - Math.abs(d) * 1.1); return Math.abs(d) < 1.3; },
  lid: (f, d) => { const o = clamp(1 - Math.abs(d) * 2); f.style.clipPath = o > .995 ? 'none' : `ellipse(${lerp(56, 78, o)}% ${o * 78}% at 50% 50%)`; return Math.abs(d) < .5; },
  slats: (f, d) => { const o = d < 0 ? 1 + d : 1; f.style.maskImage = f.style.webkitMaskImage = o > .99 ? 'none' : `repeating-linear-gradient(0deg,#000 0 ${o * 10}%,#0000 ${o * 10}% 10%)`; f.style.zIndex = f.i; return d > -1 && d < 1; },
};
for (const s of shows) { s.figs.forEach((f, i) => { f.i = i; }); if (s.fx === 'scan') { s.beam = document.createElement('div'); s.beam.className = 'beam'; s.frame.append(s.beam); } }
function drawShows() {
  if (still) return; for (const s of shows) {
    const t = track(s.el); if (!t.seen) continue; const vh = innerHeight, n = s.figs.length, up = ease(clamp((t.past + vh * .85) / (vh * 1.05))), out = clamp((t.past - t.run) / vh); s.frame.style.setProperty('--tilt', ((1 - up) * 58).toFixed(2) + 'deg'); s.frame.style.setProperty('--s', (lerp(.72, 1, up) - out * .06).toFixed(4)); s.frame.style.setProperty('--ty', ((1 - up) * -8).toFixed(2) + 'vh'); $('.pin', s.el).style.setProperty('--co', clamp((up - .8) * 5));
    const q = clamp((t.past - vh * .2) / (t.run - vh * .25)) * n, x = rest(Math.min(q, n - .001), n, .5), act = Math.round(x); s.figs.forEach((f, i) => { f.style.visibility = fx[s.fx](f, x - i) ? 'visible' : 'hidden'; }); if (s.beam) { const f = x % 1; s.beam.style.left = pc(f); s.beam.style.opacity = f > .01 && f < .99 ? 1 : 0; }
    s.caps.forEach((e, i) => e.classList.toggle('on', i === act)); s.ticks.forEach((e, i) => e.style.setProperty('--f', clamp(q - i).toFixed(3)));
  }
}

/* ---- iTantra: 4,053 dots become one ---- */
const by = $('#bytes'), bx = by.getContext('2d'), itrack = $('.track'), DOTS = 4053; let dots = [];
function layoutBytes() { const d = Math.min(devicePixelRatio, 2), w = by.clientWidth, h = by.clientHeight; by.width = w * d; by.height = h * d; bx.setTransform(d, 0, 0, d, 0, 0); const gut = parseFloat(getComputedStyle($('.nav')).paddingLeft), aw = w - gut * 2, ah = h * (small() ? .4 : .42), g = Math.sqrt(aw * ah / DOTS), cols = Math.floor(aw / g); dots = Array.from({ length: DOTS }, (_, i) => ({ x: gut + (i % cols) * aw / (cols - 1), y: h * .1 + (i / cols | 0) * g, d: Math.random(), v: Math.random() })); by._s = g; by._one = Math.floor(cols * .72) + cols * Math.floor(DOTS / cols * .5); by._k = -1; }
function bytes() {
  const s = track(itrack); if (!s.seen) return; const p = still ? 0 : clamp((s.past / innerHeight - .12) / 1.04), h = by.clientHeight, w = by.clientWidth; itrack.classList.toggle('sent', p > .55); if (p === by._k) return; by._k = p; bx.clearRect(0, 0, w, h); const z0 = by._s; bx.fillStyle = '#aca79d'; bx.beginPath();
  dots.forEach((q, i) => { if (i === by._one) return; const t = clamp((p * 1.5 - q.d * .8) / .7), f = t * t; if (t >= 1) return; const y = q.y + f * (h * .55), x = q.x + Math.sin(q.v * 20 + f * 5) * f * 60, z = z0 * .25 * (1 - t) ** .7; bx.moveTo(x + z, y); bx.arc(x, y, z, 0, 6.3); }); bx.fill(); const o = dots[by._one]; bx.fillStyle = COL.warm; bx.beginPath(); bx.arc(o.x, o.y, lerp(z0 * .3, Math.min(w, h) * .075, ease(clamp((p - .45) / .45))), 0, 6.3); bx.fill();
}

/* ---- Also built, tools ---- */
const also = $('.also'), rows = $$('li', also), tools = $('.tools'), runs = $$('.run').map((el, i) => { const one = el.firstElementChild, k = still ? 0 : 3; for (let j = 0; j < k; j++) { const c = one.cloneNode(true); c.ariaHidden = 'true'; el.append(c); } return { el, one, dir: i % 2 ? 1 : -1, w: 0 }; }); let slide = 0;
const pick = i => { if (still) return; const r = also.getBoundingClientRect(), y = scrollY + r.top + (r.height - $('.pin', also).offsetHeight) * (i + .5) / rows.length; lenis ? lenis.scrollTo(y, { duration: .7 }) : scrollTo({ top: y, behavior: 'smooth' }); };
rows.forEach((li, i) => { $('h3', li).addEventListener('click', () => pick(i)); li.addEventListener('focusin', () => { if (!li.classList.contains('on')) pick(i); }); });
function drawLists(dt) {
  if (still) return; const a = track(also); if (a.seen) { const i = Math.min(rows.length - 1, Math.floor(a.p * rows.length)); if (i !== also.i) { also.i = i; rows.forEach((e, k) => { e.classList.toggle('on', k === i); e.classList.toggle('past', k < i); }); } }
  const t = track(tools); if (t.seen) { slide += (paused ? 0 : dt * 26); for (const r of runs) { r.w ||= r.one.offsetWidth; const x = (slide + t.past * .42 + 4000) % r.w; r.el.style.transform = `translate3d(${(r.dir < 0 ? -x : x - r.w).toFixed(1)}px,0,0)`; } }
}

/* ---- Experience opens along the horizon and closes back to a line; Contact speaks from that line ---- */
const exp = $('.exp'), expPin = $('.pin', exp), stops = $$('.exp li'), contact = $('.contact'), tag = $('.tag'); let road, voice, sq = 0, shut = 0, fall = 0, up = 0;
function drawExp(t, dt) {
  if (still) return; const s = track(exp), vh = expPin.offsetHeight; if (s.r.top > innerHeight || s.past > s.run + vh) { shut = s.past > 0 ? 1 : 0; fall = up = shut; return; } const open = ease(clamp(s.past / (vh * .7))); shut = clamp((s.past - s.run + vh * .8) / (vh * .78)); const k = open * (1 - ease(shut)); expPin.style.clipPath = `inset(${((1 - k) * 50).toFixed(3)}% 0)`; expPin.style.setProperty('--c', ((1 - k) * 50).toFixed(3) + '%'); expPin.style.setProperty('--e', clamp((1 - k) * 12).toFixed(2)); expPin.style.visibility = k > .0005 ? 'visible' : 'hidden'; exp.k = k;
  const drop = clamp((s.past / vh - .28) / .8); if (!paused) { fall = clamp(fall + clamp(drop - fall, -dt / .45, dt / .75)); up = clamp(up + (fall >= 1 ? dt / .9 : -dt / .3)); } // the rover falls as the page opens, then the first stop rises
  const n = stops.length, q = rest(clamp((s.past - vh * 1.3) / (s.run - vh * 2.15)) * (n - .001), n, .55); sq = damp(sq, q, 9, dt); if (k > 0) { const g = road?.draw({ q: sq, t, dt, x: tilt.x, y: tilt.y, fall, up }); if (g) { if (tag.i !== g.i) tag.textContent = stops[tag.i = g.i].dataset.tag; tag.style.opacity = g.o; tag.style.transform = `translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px) skewY(21.8deg) translateY(-100%)`; } stops.forEach((e, i) => { const d = i - q, o = clamp(1 - Math.abs(d) * 2.6) * ease(clamp(up * 2 - .5)); e.style.opacity = o; e.style.visibility = o > .01 ? 'visible' : 'hidden'; e.style.setProperty('--y', (d * 70).toFixed(1) + 'px'); }); }
}
function drawVoice(t, dt) { const s = contact.getBoundingClientRect(); if (!voice || s.top > innerHeight || (!still && shut <= 0)) return; if (still && voice.done === innerWidth) return; voice.done = innerWidth; const r = $('.pin', contact).getBoundingClientRect(); voice.draw({ t: still ? 1 : t, dt: paused ? 0 : dt, open: still ? 1 : clamp((shut - .35) / .65), px: ptr.x, py: ptr.y - r.top, on: ptr.on, still: still || paused }); }
hero.addEventListener('focusin', () => { if (!still && track(hero).p > .15) lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0); });
contact.addEventListener('focusin', () => { if (!still && shut < 1) { const y = $('#contact').getBoundingClientRect().top + scrollY; lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); } });

/* ---- Navigation, pointer, pause ---- */
const nav = $('.nav'); let ly = 0;
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - ly) > 6) { nav.classList.toggle('solid', y > innerHeight * .9); nav.classList.toggle('away', y > ly && y > 200); ly = y; } }, { passive: true });
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; if (!ptr.on) { ptr.sx = ptr.x; ptr.sy = ptr.y; } ptr.on = true; }, { passive: true }); document.addEventListener('pointerleave', () => { ptr.on = false; });
$('#copy').addEventListener('click', async () => { const o = $('#copied'); try { await navigator.clipboard.writeText('rahulramesh18206@gmail.com'); o.textContent = 'Copied'; } catch { o.textContent = 'Could not copy. Select the address below.'; } setTimeout(() => { o.textContent = ''; }, 3000); });
$('#pause').addEventListener('click', e => { paused = !paused; e.currentTarget.textContent = paused ? 'Play' : 'Pause'; e.currentTarget.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion'); });

/* ---- Frame loop. If the machine is slow, each scene gets lighter. ---- */
let lenis = null, last = performance.now(), clock = 0, real = 0, pn = 0, pt = 0, share = 1;
function pace(now) { if (now < 6000 || document.hidden) { pn = 0; pt = now; return; } if (++pn < 60) return; const ms = (now - pt) / pn; pn = 0; pt = now; if (ms < 23 || ms > 400) return; if (track(hero).seen) photo?.lighten(); else if (exp.k > 0) road?.lighten(); else if (stage && share > .3) stage.thin(share *= .7); }
function frame(now) {
  requestAnimationFrame(frame); real = Math.min(.3, (now - last) / 1000); const dt = Math.min(.05, real), t = clock += paused ? 0 : dt; last = now; lenis?.raf(now); ptr.sx = damp(ptr.sx, ptr.x, 9, dt); ptr.sy = damp(ptr.sy, ptr.y, 9, dt); const v = Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py) / Math.max(dt, .008) / 1400; ptr.px = ptr.x; ptr.py = ptr.y; ptr.pow = damp(ptr.pow, ptr.on && fine ? clamp(.16 + v * .8, 0, .95) : 0, 4.5, dt);
  const idle = !ptr.on || !fine; tilt.x = damp(tilt.x, still ? 0 : idle ? Math.sin(t * .5) * .55 : clamp(ptr.x / innerWidth * 2 - 1, -1, 1), 4, dt); tilt.y = damp(tilt.y, still ? 0 : idle ? Math.sin(t * .37) * .25 : clamp(ptr.y / innerHeight * 2 - 1, -1, 1), 4, dt);
  drawHero(t, dt); drawAbout(); if (stage) drawStage(t, dt); elastic(dt, t); drawShows(); bytes(); drawLists(dt); drawExp(t, dt); drawVoice(t, dt); pace(now);
}
const relayout = () => { fitName(); layoutBytes(); photo?.resize(); road?.resize(); voice?.resize(); stage?.resize(); for (const r of runs) r.w = 0; if (photo) photo.done = 0; if (voice) voice.done = 0; measure(); };
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw && !fine) return; rw = innerWidth; relayout(); });

(async () => {
  await Promise.all([document.fonts.load('900 40px Anybody'), document.fonts.load('400 16px Ronzino')]).catch(() => {});
  try { photo = await createHero($('#photo'), $('.me')); root.classList.add('gl'); stage = await createStage($('#stage'), { small: innerWidth <= 800, still }); } catch (e) { photo = stage = null; root.classList.remove('gl'); still = true; root.classList.add('no-gl', 'still'); console.warn('3D unavailable:', e.message); }
  voice = createVoice($('#voice'), $('.talk'), { line: COL.name, accent: COL.warm }); if (!still && fine) lenis = new Lenis({ lerp: .11, anchors: true });
  relayout(); requestAnimationFrame(frame); addEventListener('load', measure); new ResizeObserver(measure).observe(document.body); const idle = f => new Promise(r => (window.requestIdleCallback || setTimeout)(() => Promise.resolve().then(f).then(r, r), { timeout: 900 }));
  if (stage) { for (const k of ['saathi', 'engine', 'india', 'face']) await idle(stage.load[k]), stage.render(); if (!still) await idle(() => { road = createIso($('#journey'), { accent: COL.warm, screen: '/media/proctor-report.webp' }); road.resize(); }); if (road) for (let i = 4; i >= 0; i--) await idle(() => road.draw({ q: i, t: 0, dt: 0, x: 0, y: 0 })); }
  root.dataset.ready = '1'; for (const i of $$('.frame img,.also img')) { i.loading = 'eager'; await i.decode().catch(() => {}); }
})();
