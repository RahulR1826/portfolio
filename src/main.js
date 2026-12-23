import Lenis from 'lenis';
import { createStage, S } from './stage.js';
import { createHero } from './hero.js';
import { createIso } from './iso.js';
import { createVoice } from './voice.js';
import { createSight, createEar, fingers, why } from './senses.js';
import { createGuess } from './guess.js';
import { createSound } from './sound.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const root = document.documentElement, fine = matchMedia('(hover:hover)').matches; let still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt)), pc = v => (v * 100).toFixed(2) + '%';
const COL = { night: '#0c0c0e', name: '#f4f1ea', warm: '#ffb02e' };
let paused = false; const small = () => innerWidth < 820 || innerWidth < innerHeight; if (still) root.classList.add('still');
const ptr = { x: innerWidth * .45, y: innerHeight * .45, sx: 0, sy: 0, px: 0, py: 0, pow: 0, on: false, vx: 0, vy: 0 }, tilt = { x: 0, y: 0 }, flow = { y: scrollY, v: 0 };
const sound = createSound(), sight = createSight(), ear = createEar();

/* Where a tall section is: 0 when its pinned screen starts, 1 when it lets go. */
const track = el => { const r = el.getBoundingClientRect(), pin = $('.pin', el).offsetHeight; return { r, past: -r.top, run: r.height - pin, p: clamp(-r.top / (r.height - pin)), seen: r.bottom > 0 && r.top < innerHeight }; };

/* ---- Project titles: letters near your attention take more of the line ---- */
const elastics = $$('.elastic').map(el => { const t = el.textContent; el.textContent = ''; const ls = [...t].map(c => { const s = document.createElement('span'); s.ariaHidden = 'true'; if (c === ' ') { s.className = 'sp'; s.innerHTML = '&nbsp;'; } else s.textContent = c; el.append(s); return s; }).filter(s => !s.className); return { el, ls, w: ls.map(() => 50), name: el.classList.contains('name') }; });
function fitName() { const e = elastics.find(q => q.name), room = e.el.clientWidth; e.ls.forEach(l => { l.o = 0; l.style.setProperty('--w', 95); }); e.el.style.setProperty('--name', '100px'); const need = e.ls.reduce((a, l) => a + l.offsetWidth, 0) + 26; e.el.style.setProperty('--name', Math.min(room / need * 98, innerHeight * .4) + 'px');
  for (const t of elastics) if (!t.name) { t.el.style.fontSize = ''; t.ls.forEach(l => { l.o = 0; l.style.setProperty('--w', 96); }); const need = t.ls.reduce((a, l) => a + l.offsetWidth, 0) * 1.09, has = innerWidth - 2 * parseFloat(getComputedStyle($('.nav')).paddingLeft); if (need > has) t.el.style.fontSize = parseFloat(getComputedStyle(t.el).fontSize) * has / need + 'px'; } }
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
  const s = track(hero); if (!s.seen) return; const go = still ? 0 : s.p; inn = still ? 1 : Math.min(1, inn + Math.min(real, .05) / 1.8); hero.pow = still ? 0 : damp(hero.pow || 0, ptr.on && fine ? 1 : 0, 3, dt);
  if (!still) { const o = 1 - ease(clamp(go * 2.4)); copyEl.style.opacity = o; copyEl.style.visibility = o < .02 ? 'hidden' : ''; nameEl.style.transform = `translateY(${(ease(clamp(go * 1.5)) * 130).toFixed(1)}%)`; nameEl.style.visibility = go > .7 ? 'hidden' : ''; }
  if (photo && !(photo.done && (still || go >= 1))) { photo.draw({ t: still ? 2 : t, form: inn, go, x: ptr.sx, y: ptr.sy, pow: hero.pow, tx: still ? 0 : tilt.x, ty: still ? 0 : tilt.y }); photo.done = still || go >= 1; }
}

/* ---- About: words light up as you read ---- */
const about = $('.about'), say = $('.say'); say.innerHTML = say.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' '); const words = $$('span', say);
const rest = (x, n, hold = .55) => { const i = Math.min(n - 1, Math.floor(x)), f = x - i; return i >= n - 1 ? n - 1 : i + ease(clamp((f - hold) / (1 - hold))); };
function drawAbout() { if (still) return; const r = say.getBoundingClientRect(); if (r.bottom < -50 || r.top > innerHeight) return; const p = clamp((innerHeight * .86 - r.top) / (r.height + innerHeight * .1)) * (words.length + 5); about.lit = Math.max(0, Math.floor(p - 1.5)); words.forEach((w, i) => w.style.setProperty('--o', clamp((p - i) / 4, .14, 1).toFixed(2))); }

/* ---- Project particles ---- */
const C = { bg: [.039, .039, .043], warm: [[.13, .09, .04], [.78, .5, .16], [1, .94, .84]], metal: [[.09, .088, .085], [.55, .53, .5], [1, .97, .92]] };
const scenes = {
  dust: { s: S.dust, c: C.metal, dim: .6, z: .6, pose: () => ({}) }, hush: { s: S.dust, c: C.metal, dim: .4, z: .6, pose: () => ({}) },
  saathi: { s: S.saathi, c: C.warm, z: .92, dim: 1, pose: (p, v) => small() ? { s: v.hh * .9, y: v.hh * .53, ry: tilt.x * .3 } : { s: v.hh * 1.62, x: v.hw * .42, y: v.hh * .3, ry: tilt.x * .4 - .12, rx: tilt.y * .1 } },
  hand: { s: S.hand, c: C.warm, z: .92, dim: 1, pose: (p, v) => small() ? { s: v.hw * .86, y: v.hh * .34 } : { s: v.hh * .8, x: v.hw * .42, y: v.hh * .12 } },
  engine: { s: S.engine, c: C.metal, dim: 1, pose: (p, v) => life.k > 0 ? enginePose(p, v) : small() ? { s: v.hw * .24, y: v.hh * .32, x: v.hw * .02, rx: .3, ry: .62 + p * .5 + tilt.x * .2 } : { s: v.hh * lerp(.4, .225, ease(clamp(p * 5.5 - .1))), x: v.hw * lerp(-.1, -.4, ease(clamp(p * 5.5 - .1))), y: v.hh * lerp(.2, .02, p), rx: .28 + tilt.y * .15, ry: .55 + p * .9 + tilt.x * .3 } },
  india: { s: S.india, c: C.metal, dim: 1, pose: (p, v) => small() ? { s: v.hw * .98, y: v.hh * .34, rx: -.7, rz: .1 + p * .1 } : { s: v.hh * 1.02, x: v.hw * .44, y: v.hh * .04, rx: -.82 + p * .3 + tilt.y * .12, ry: tilt.x * .15, rz: .22 - p * .25 } },
  face: { s: S.face, c: C.metal, z: .85, dim: 1, pose: (p, v) => small() ? { s: v.hw * .72, y: v.hh * .36, ry: tilt.x * .5, rx: tilt.y * .3 } : { s: v.hh * .64, x: -v.hw * .47, y: v.hh * .06, ry: tilt.x * .62 + .12, rx: tilt.y * .36 } },
};
/* ---- Engine 34: a real forecast, one flight at a time ---- */
const life = { el: $('.life'), k: 0, wear: 0, out: 0, d: null, i: -1 };
function enginePose(p, v) { const e = ease(clamp(life.k * 5)), sh = life.wear ** 3 * .012 * (paused ? 0 : 1), a = small() ? { s: v.hw * .24, y: v.hh * .32, x: v.hw * .02, rx: .3, ry: .62 + p * .5 } : { s: v.hh * .225, x: v.hw * -.4, y: v.hh * .02, rx: .28 + tilt.y * .15, ry: .55 + p * .9 + tilt.x * .3 }, b = small() ? { s: Math.min(v.hw * .235, v.hh * .13), y: v.hh * .44, x: 0, rx: .3, ry: .8 } : { s: v.hh * .26, x: v.hw * .45, y: v.hh * .36, rx: .28 + tilt.y * .15, ry: .55 + tilt.x * .3 }, r = {}; for (const k in b) r[k] = lerp(a[k], b[k], e); r.x += (Math.random() - .5) * sh; r.y += (Math.random() - .5) * sh; r.ry += life.k * .45; return r; }
fetch('/data/engine34.json').then(r => r.json()).then(d => { const cut = Math.max(0, d.end + d.mean.length - 1 - 125); for (const k of ['mean', 'lo', 'hi']) d[k] = d[k].slice(cut); d.from += cut; life.d = d; const n = d.mean.length, X = i => (i / (n - 1) * 1000).toFixed(1), Y = v => (292 - v / 140 * 284).toFixed(1), path = a => a.map((v, i) => (i ? 'L' : 'M') + X(i) + ' ' + Y(v)).join(''), real = d.mean.map((_, i) => Math.min(125, d.end + n - 1 - i)); life.real = d.mean.map((_, i) => d.end + n - 1 - i); $('#lifeline').innerHTML = `<path class="band" d="${path(d.hi)}${d.lo.map((v, i) => [v, i]).reverse().map(([v, i]) => 'L' + X(i) + ' ' + Y(v)).join('')}Z"/><path class="real" d="${path(real)}"/><path class="said" d="${path(d.mean)}"/>`; });
function drawLife() {
  if (still || !life.d) return; const s = track(life.el); if (s.past < -innerHeight * 1.2) { life.k = life.wear = life.out = 0; return; } life.k = clamp((s.past + innerHeight * .8) / (s.run + innerHeight * .8)); life.out = clamp((s.past - s.run) / innerHeight, 0, 1.4); if (!s.seen) return;
  const n = life.d.mean.length, f = clamp((s.past + innerHeight * .1) / (s.run * .9)) * (n - 1), i = Math.round(f); life.wear = f / (n - 1); life.el.style.setProperty('--p', pc(life.wear)); life.el.style.setProperty('--v', (100 - (292 - life.d.mean[i] / 140 * 284) / 3).toFixed(2) + '%'); if (i !== life.i) { life.i = i; $('#cycle').textContent = life.d.from + i; $('#left').textContent = life.d.mean[i].toFixed(i > n - 12 ? 1 : 0); $('#truth').textContent = life.real[i]; }
}
const marks = $$('[data-scene]').map(el => ({ el, k: el.dataset.scene, top: 0, h: 1 })), work = $('#work');
const measure = () => { for (const m of marks) { m.top = m.el.getBoundingClientRect().top + scrollY; const s = $('.life', m.el) || $('.show', m.el); m.h = s ? s.offsetTop + innerHeight * .7 : m.el.offsetHeight; } };
let stage; const ready = m => stage.loaded.has(scenes[m].s);
const LOOP = [['hello', 'Hello'], ['how_are_you', 'How are you'], ['friend', 'Friend'], ['family', 'Family'], ['happy', 'Happy']]; let li = 0, st = 0; const signEl = $('#sign');
function signing(dt) { const an = stage.info.anim; if (!an) return; const c = an.clips[LOOP[li][0]]; if (!paused) st += dt; if (st > c.dur + .55) { st = 0; li = (li + 1) % LOOP.length; signEl.textContent = LOOP[li][1]; } const f = still ? (c.f - 1) * .5 : clamp(st / c.dur) * (c.f - 1), a = Math.floor(f); stage.U.uFrame.value.set(c.at + Math.min(c.f - 1, a), c.at + Math.min(c.f - 1, a + 1), f - a, 1); }
const PART = [['Fan', -2.05, 1.5, -1.75], ['Low-pressure compressor', -1.1, .78, -1.05], ['High-pressure compressor', .15, .66, -.35], ['Combustor', 1.25, .68, .3], ['High-pressure turbine', 1.82, .7, .85], ['Low-pressure turbine', 2.5, .95, 1.45]];
const FED = [['Shared model', 0, 0], ['Each operator’s data stays home', 0, 1], ['Only the learning travels', 0, -1]].map(([n, x, y]) => { const s = document.createElement('span'); s.className = 'fed'; s.textContent = n; $('#parts').append(s); return { s, x, y }; });
const partEls = PART.map(([n]) => { const s = document.createElement('span'); s.textContent = n; if (n === 'High-pressure turbine') s.className = 'up'; $('#parts').append(s); return s; }), lock = $('#lock'), lockText = $('#lockText'), gaze = $('#gaze'), hud = $('.hud'); let gz = '';
const box = b => { lock.classList.toggle('on', !!b); if (!b) return; lock.style.transform = `translate(${b[0]}px,${b[1]}px)`; lock.style.width = b[2] - b[0] + 'px'; lock.style.height = b[3] - b[1] + 'px'; };
const shows = $$('.show').map(el => ({ el, fx: el.dataset.fx, frame: $('.frame', el), figs: $$('figure', el), caps: $$('.caps p', el), ticks: $$('.ticks i', el) }));
/* ---- The visitor's own hand or face, from their camera ---- */
const seeing = { hand: 0, face: 0, hands: 0, faces: 0, from: null, to: null, cur: null, c: [0, 0, 0], h: 1, away: 0, off: 0, look: '', idle: 9, fingers: -1 }, sees = $$('.see'), SAY = {};
sees.forEach(b => { const k = b.dataset.see, note = b.closest('.act').querySelector('.see-note'); SAY[k] = note; note.first = note.textContent; b.addEventListener('click', async () => {
  if (sight.kind === k || sight.busy) return sight.stop(), look(); const say = t => { note.textContent = t; }; b.textContent = 'Cancel'; say('Waiting for your camera, then loading the model.'); Object.assign(seeing, { met: 0, flag: 0, away: 0, off: 0, hands: 0, faces: 0, look: '', fingers: -1 });
  try { if (k === 'hand' && !stage.loaded.has(S.hand)) await stage.load.hand(); const ok = await sight.start(k); look(); if (ok) say(k === 'hand' ? 'Hold a hand up to the camera.' : 'Look at the screen, then look away.'); } catch (e) { look(); say(why(e)); }
}); });
function look() { for (const b of sees) { const k = b.dataset.see, on = sight.kind === k; b.textContent = on ? 'Stop camera' : b.dataset.label; b.classList.toggle('live', on); if (!on && !sight.busy) SAY[k].textContent = SAY[k].first; } if (!sight.kind) { seeing.hands = seeing.faces = 0; seeing.to = null; lockText.textContent = 'Face 1'; } }
const flip = (l, A) => [(.5 - l.x) * A * 2, (.5 - l.y) * 2, -l.z * A * 2];
function drawSight(now, dt) {
  const w = sight.kind && $(sight.kind === 'hand' ? '#signsense' : '#proctorai').getBoundingClientRect(); if (sight.kind && (paused || document.hidden || w.top > innerHeight * .6 || seeing.over > .6 || w.bottom < innerHeight * .4)) { sight.stop(); look(); }
  let r = null; try { r = sight.read(now); } catch (e) { const k = sight.kind; sight.stop(); look(); SAY[k].textContent = why(e); }
  if (r && sight.kind === 'hand') {
    let H = r.list.slice(0, 2).map(h => h.map(l => flip(l, r.aspect))); if (H.length > 1 && seeing.lh && Math.abs(H[0][0][0] - seeing.lh[0][0]) > Math.abs(H[1][0][0] - seeing.lh[0][0])) H = [H[1], H[0]]; const n = seeing.hands; seeing.hands = H.length; seeing.th = H.flat(); if (!n || n !== H.length || !seeing.lh) seeing.lh = seeing.th.map(p => [...p]);
    const f = r.list.length ? r.list.reduce((a, h) => a + fingers(h), 0) : -1; if (f !== seeing.fingers) { seeing.fingers = f; SAY.hand.textContent = f < 0 ? 'Hold a hand up to the camera.' : (H.length > 1 ? 'Those are your hands, drawn from 42 points.' : 'That is your hand, drawn from 21 points.') + ' The full app reads 39 signs.'; lockText.textContent = f < 0 ? '' : f === 1 ? '1 finger' : f + ' fingers'; if (f >= 0) sound.play('finger', { n: f }); }
  }
  if (seeing.hands && seeing.lh && seeing.th?.length === seeing.lh.length) { const k = 1 - Math.exp(-24 * dt); seeing.lh.forEach((p, i) => { for (let c = 0; c < 3; c++) p[c] += (seeing.th[i][c] - p[c]) * k; }); stage.land(1, seeing.lh); stage.U.uHands.value = seeing.hands; }
  seeing.hand = clamp(seeing.hand + (seeing.hands ? dt / 1.1 : -dt / .9));
  if (r && sight.kind === 'face') {
    seeing.faces = r.list.length; if (r.list.length) {
      const P = r.list[0].map(l => flip(l, r.aspect)), a = P[10], b = P[152], h = Math.max(.05, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])), c = [0, 1, 2].map(k => (a[k] + b[k]) / 2), first = !seeing.to; seeing.h = first ? h : lerp(seeing.h, h, .05); seeing.c = first ? c : seeing.c.map((v, k) => lerp(v, c[k], .06)); const z = 1.94 / seeing.h; seeing.to = P.map(p => p.map((v, k) => (v - seeing.c[k]) * z));
      const rel = (i, a, b) => (P[i][0] - P[a][0]) / ((P[b][0] - P[a][0]) || 1), eye = (rel(468, 33, 133) + rel(473, 362, 263)) / 2 - .5, yaw = rel(1, 234, 454) - .5, dir = Math.sign(P[454][0] - P[234][0]) || 1, g = (eye * 1.6 + yaw * 1.7) * dir; seeing.look = Math.abs(g) < .3 ? 'centre' : g > 0 ? 'right' : 'left';
    } else seeing.look = 'gone';
    if (seeing.faces) seeing.met = 1; const off = !!seeing.met && seeing.look !== 'centre'; seeing.off = off ? seeing.off + 1 / 30 : 0; if (off && seeing.off > .7 && !seeing.flag) { seeing.flag = 1; seeing.away++; sound.play('away'); SAY.face.textContent = seeing.away === 1 ? 'You looked away once. ProctorAI would have saved that with the time.' : 'You looked away ' + seeing.away + ' times.'; } if (!off) seeing.flag = 0; lockText.textContent = seeing.faces > 1 ? 'Second person' : seeing.faces ? 'You' : 'Nobody here';
  }
  const me = stage.info.me; if (me) { const live = sight.kind === 'face' && seeing.to; seeing.face = clamp(seeing.face + (live ? dt / .8 : -dt / .8)); seeing.idle = live ? 0 : seeing.idle + dt; if (seeing.idle < 2.5) { seeing.cur ||= me.map(p => [...p]); const T = live ? seeing.to : me, k = 1 - Math.exp(-(live ? lerp(5, 22, seeing.face) : 5) * dt); seeing.cur.forEach((p, i) => { const q = T[i] || p; for (let c = 0; c < 3; c++) p[c] += (q[c] - p[c]) * k; }); stage.land(0, seeing.cur); } }
}
function drawStage(time, dt) {
  const w = work.getBoundingClientRect(), y = scrollY, vh = innerHeight, on = about.getBoundingClientRect().top < vh * 1.2 && w.bottom > 0 && $('.also').getBoundingClientRect().top > 0; stage.on = on; hud.style.visibility = $('#stage').style.visibility = on ? '' : 'hidden'; if (!on) return;
  const U = stage.U, V = stage.view; let i = 0; for (let k = 1; k < marks.length; k++) if (y + vh * .92 > marks[k].top) i = k; const cur = marks[i], prev = marks[Math.max(0, i - 1)]; let mix = i ? clamp((y + vh * .92 - cur.top) / (vh * .72)) : 1, A = i ? prev.k : 'dust', B = cur.k;
  if (!ready(A)) A = 'dust'; if (!ready(B)) { B = A; mix = 1; } if (still) mix = mix > .5 ? 1 : 0;
  drawSight(performance.now(), dt); const saw = seeing.hand > .001 && ready('hand') === true; if (saw && B === 'saathi' && mix >= .999) { A = 'saathi'; B = 'hand'; mix = seeing.hand; } else if (saw && seeing.hand > .5) { if (A === 'saathi') A = 'hand'; if (B === 'saathi') B = 'hand'; }
  const prog = k => { if (k === 'hand') k = 'saathi'; const m = marks.find(q => q.k === k); return clamp((y - m.top + vh * .1) / (m.h - vh * .6)); }, a = scenes[A], b = scenes[B]; U.uA.value = a.s; U.uB.value = b.s; U.uMix.value = mix; stage.col('A', a.c); stage.col('B', b.c); const pose = (k, q) => { const o = q.pose(prog(k), V), m = marks.find(e => e.k === (k === 'hand' ? 'saathi' : k)); if (small() && k !== 'dust' && k !== 'hush') { const e = k === 'engine' ? 1 - ease(clamp(life.k * 5)) : 1; o.y = (o.y || 0) + (clamp((y - m.top) / vh, 0, 1.4) * e + (k === 'engine' ? life.out : 0)) * 2 * V.hh; } return o; }; stage.mat(U.uMA.value, pose(A, a)); stage.mat(U.uMB.value, pose(B, b));
  let over = 0; for (const f of shows) { const r = f.el.getBoundingClientRect(); over = Math.max(over, clamp((Math.min(vh, r.bottom) - Math.max(0, r.top)) / (vh * .7))); } U.uDim.value = lerp(a.dim, b.dim, ease(mix)) * (1 - (small() ? .92 : .85) * over); seeing.over = over; stage.mix = mix; stage.now = life.k > .2 && B === 'engine' ? 'life' : B; stage.size(lerp(a.z || 1, b.z || 1, ease(mix))); U.uBg.value.setRGB(...C.bg);
  const ep = prog('engine'); const top = marks.find(m => m.k === 'engine').top, fed = still || B !== 'engine' ? 0 : ease(small() ? clamp(((y - top) / vh + .03) / .12) : clamp((ep - .34) / .1)) * (1 - ease(clamp(life.k * 6))); U.uFed.value = fed; U.uYard.value.set(...(small() ? [V.hw * .55, V.hh * .25] : [Math.min(V.hh * .55, V.hw * .31), V.hh * .46])); if (fed) U.uSize.value *= 1 - .36 * fed; U.uExplode.value = still || small() ? 0 : ease(clamp((ep - .08) / .1)) * (1 - ease(clamp((ep - .32) / .06))); U.uHeat.value = life.k > 0 ? lerp(1.15, .25 + life.wear ** 2 * 2.2, clamp(life.k * 5)) : .25 + ep * .9; U.uPtr.value.set((ptr.sx / V.w * 2 - 1) * V.hw, (1 - ptr.sy / V.h * 2) * V.hh, still ? 0 : ptr.pow * (U.uSim.value ? .95 : .6)); if (!paused && !still) stage.step(dt, clamp(flow.v / vh * 5, -16, 16), ptr.vx / V.w * 2 * V.hw, -ptr.vy / V.h * 2 * V.hh); U.uTime.value = still ? 4 : time; U.uGaze.value.set(tilt.x * (1 - seeing.face), -tilt.y * (1 - seeing.face));
  if (A === 'saathi' || B === 'saathi') signing(dt);
  if (B === 'hand' && mix > .8 && seeing.hands && over < .25) { const q = seeing.lh.map(o => stage.project(U.uMB.value, ...o)), xs = q.map(o => o[0]), ys = q.map(o => o[1]); box([Math.min(...xs) - 34, Math.min(...ys) - 34, Math.max(...xs) + 34, Math.max(...ys) + 34]); }
  else if (B === 'face' && mix > .9 && over < .25) { const L = seeing.idle < 2.5 && seeing.cur || stage.info.me, q = stage.info.oval.map(o => stage.project(U.uMB.value, ...L[o])), xs = q.map(o => o[0]), ys = q.map(o => o[1]); box([Math.min(...xs) - 18, Math.min(...ys) - 18, Math.max(...xs) + 18, Math.max(...ys) + 18]); } else box(null);
  const g = seeing.look && sight.kind === 'face' ? seeing.look : Math.abs(tilt.x) < .22 && Math.abs(tilt.y) < .3 ? 'centre' : Math.abs(tilt.x) * 1.2 > Math.abs(tilt.y) ? tilt.x > 0 ? 'right' : 'left' : tilt.y > 0 ? 'down' : 'up'; if (g !== gz) gaze.textContent = gz = g;
  const lab = B === 'engine' && mix > .9 ? clamp((U.uExplode.value - .75) * 5) * clamp((ep - .215) * 30) * (1 - clamp(over * 3)) : 0, tell = clamp((fed - .8) * 5); for (const f of FED) { f.s.style.opacity = tell; if (tell) { const c = stage.project(U.uMB.value, 0, 0, 0), Y = U.uYard.value; f.s.style.transform = `translate(${c[0] + f.x * Y.x / V.hw * V.w / 2}px,${c[1] - f.y * Y.y / V.hh * V.h / 2 + V.h * (f.y ? 0 : .085)}px) translate(-50%,0)`; } } partEls.forEach((el, k) => { el.style.opacity = lab; if (lab) { const [, x, r, o] = PART[k], up = k === 4, p = stage.project(U.uMB.value, x + o * U.uExplode.value, up ? r + .12 : -r - .12 - (k % 3) * .5, 0); el.style.transform = `translate(${p[0]}px,${p[1]}px) translate(${k === 1 ? '0' : '-50%'},${up ? '-100%' : '0'})`; } });
  stage.render(1 - over * .6);
}

/* ---- Screenshots: each project's screen tips up to face you, then changes in its own way ---- */
const fx = {
  deck: (f, d) => { const e = clamp(d), b = Math.max(0, -d); f.style.transform = d > 0 ? `translate3d(0,${-e * 128}%,${e * 60}px) rotateX(${e * 34}deg)` : `translate3d(0,${b * 5.5}%,${-b * 110}px)`; f.style.opacity = small() ? clamp(1 - e * 2.6) : 1; f.style.filter = b > .01 ? `brightness(${1 - Math.min(b, 1.6) * .38})` : ''; f.style.zIndex = 5 - f.i; return d < 1; },
  scan: (f, d) => { f.style.clipPath = d < 0 ? `inset(-12% ${pc(clamp(-d))} -30% -12%)` : 'none'; f.style.zIndex = f.i; return d > -1 && d < 1; },
  drum: (f, d) => { const w = f.offsetWidth * .72; f.style.transform = `translateZ(${-w}px) rotateY(${-d * 78}deg) translateZ(${w}px)`; f.style.opacity = clamp(1.5 - Math.abs(d) * 1.1); return Math.abs(d) < 1.3; },
  lid: (f, d) => { const o = clamp(1 - Math.abs(d) * 2); f.style.clipPath = o > .995 ? 'none' : `ellipse(${lerp(56, 78, o)}% ${o * 78}% at 50% 50%)`; return Math.abs(d) < .5; },
  slats: (f, d) => { const o = d < 0 ? 1 + d : 1; f.style.maskImage = f.style.webkitMaskImage = o > .99 ? 'none' : `repeating-linear-gradient(0deg,#000 0 ${o * 10}%,#0000 ${o * 10}% 10%)`; f.style.zIndex = f.i; return d > -1 && d < 1; },
};
for (const s of shows) { s.figs.forEach((f, i) => { f.i = i; }); if (s.fx === 'scan') { s.beam = document.createElement('div'); s.beam.className = 'beam'; s.frame.append(s.beam); } }
function drawShows() {
  if (still) return; for (const s of shows) {
    const t = track(s.el); if (!t.seen) continue; const vh = innerHeight, n = s.figs.length, up = ease(clamp((t.past + vh * .85) / (vh * 1.05))), out = clamp((t.past - t.run) / vh); s.frame.style.setProperty('--tilt', ((1 - up) * 58).toFixed(2) + 'deg'); s.frame.style.setProperty('--s', (lerp(.72, 1, up) - out * .06).toFixed(4)); s.frame.style.setProperty('--ty', ((1 - up) * -8).toFixed(2) + 'vh'); $('.pin', s.el).style.setProperty('--co', clamp((up - .8) * 5));
    const q = clamp((t.past - vh * .06) / (t.run - vh * .12)) * n, x = rest(Math.min(q, n - .001), n, .5), act = Math.round(x); s.figs.forEach((f, i) => { f.style.visibility = fx[s.fx](f, x - i) ? 'visible' : 'hidden'; }); if (s.beam) { const f = x % 1; s.beam.style.left = pc(f); s.beam.style.opacity = f > .01 && f < .99 ? 1 : 0; }
    s.act = act; s.up = up; s.caps.forEach((e, i) => e.classList.toggle('on', i === act)); s.ticks.forEach((e, i) => e.style.setProperty('--f', clamp(q - i).toFixed(3)));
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
  const t = track(tools); if (t.seen) { slide += (paused ? 0 : dt * (26 + Math.min(420, Math.abs(flow.v) * .12))); for (const r of runs) { r.w ||= r.one.offsetWidth; const x = (slide + t.past * .42 + 4000) % r.w; r.el.style.transform = `translate3d(${(r.dir < 0 ? -x : x - r.w).toFixed(1)}px,0,0) skewX(${(clamp(flow.v / 260, -14, 14) * r.dir).toFixed(2)}deg)`; } }
}

/* ---- Experience opens along the horizon and closes back to a line; Contact speaks from that line ---- */
const exp = $('.exp'), expPin = $('.pin', exp), stops = $$('.exp li'), contact = $('.contact'), tag = $('.tag'), pip = $('.pip'); let road, voice, sq = 0, shut = 0, fall = 0, up = 0;
function drawExp(t, dt) {
  if (still) return; const s = track(exp), vh = expPin.offsetHeight; if (s.r.top > innerHeight || s.past > s.run + vh) { shut = s.past > 0 ? 1 : 0; fall = up = shut; return; } const open = ease(clamp(s.past / (vh * .7))); shut = clamp((s.past - s.run + vh * .8) / (vh * .78)); const k = open * (1 - ease(shut)); expPin.style.clipPath = `inset(${((1 - k) * 50).toFixed(3)}% 0)`; expPin.style.setProperty('--c', ((1 - k) * 50).toFixed(3) + '%'); expPin.style.setProperty('--e', clamp((1 - k) * 12).toFixed(2)); expPin.style.visibility = k > .0005 ? 'visible' : 'hidden'; exp.k = k;
  const drop = clamp((s.past / vh - .28) / .8); if (paused) fall = up = 1; else { fall = clamp(fall + clamp(drop - fall, -dt / .45, dt / .75)); up = clamp(up + (fall >= 1 ? dt / .9 : -dt / .3)); } // the rover falls as the page opens, then the first stop rises
  const n = stops.length, q = rest(clamp((s.past - vh * 1.3) / (s.run - vh * 2.15)) * (n - .001), n, .55); sq = damp(sq, q, 9, dt); if (k > 0) { const eye = fall >= 1 && !small() && k > .9; pip.classList.toggle('on', eye); const was = exp.q || 0; exp.v = damp(exp.v || 0, Math.abs(sq - was) / Math.max(dt, .008), 6, dt); exp.q = sq; const g = road?.draw({ q: sq, t, dt, x: tilt.x, y: tilt.y, fall, up, pip: eye ? pip.getBoundingClientRect() : null }); if (g) { if (g.hit && !exp.hit) sound.play('land'); exp.hit = g.hit; if (g.near > .5 && exp.at !== g.i) { exp.at = g.i; sound.play('stop' + g.i); } if (g.near < .1) exp.at = -1; } if (g) { if (tag.i !== g.i) tag.textContent = stops[tag.i = g.i].dataset.tag; tag.style.opacity = g.o; tag.style.transform = `translate(${g.x.toFixed(1)}px,${g.y.toFixed(1)}px) skewY(21.8deg) translateY(-100%)`; } stops.forEach((e, i) => { const d = i - q, o = clamp(1 - Math.abs(d) * 2.6) * ease(clamp(up * 2 - .5)); e.style.opacity = o; e.style.visibility = o > .01 ? 'visible' : 'hidden'; e.style.setProperty('--y', (d * 70).toFixed(1) + 'px'); }); }
}
function drawVoice(t, dt) { const s = contact.getBoundingClientRect(); if (!voice || s.top > innerHeight || (!still && shut <= 0)) return; if (still && voice.done === innerWidth) return; voice.done = innerWidth; const r = $('.pin', contact).getBoundingClientRect(); voice.draw({ t: still ? 1 : t, dt: paused ? 0 : dt, open: still ? 1 : clamp((shut - .35) / .65), px: ptr.x, py: ptr.y - r.top, on: ptr.on, still: still || paused, wave: ear.on && !paused ? ear.read() : null }); }
hero.addEventListener('focusin', () => { if (!still && track(hero).p > .15) lenis ? lenis.scrollTo(0, { immediate: true }) : scrollTo(0, 0); });
contact.addEventListener('focusin', () => { if (!still && shut < 1) { const y = $('#contact').getBoundingClientRect().top + scrollY; lenis ? lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); } });

/* ---- Microphone, sound, prediction score, a message for the radio ---- */
const speak = $('#speak'), heard = $('#heard'), hush0 = heard.textContent, deaf = () => { ear.stop(); speak.textContent = 'Speak to it'; heard.textContent = hush0; };
speak.addEventListener('click', async () => { if (ear.on) return deaf(); speak.textContent = 'Waiting for your microphone'; try { if (await ear.start()) { speak.textContent = 'Stop listening'; heard.textContent = 'Say your name. The lines are your voice.'; } } catch (e) { deaf(); heard.textContent = why(e); } });
const bell = $('#sound'); bell.addEventListener('click', async () => { const on = await sound.toggle(); bell.setAttribute('aria-pressed', on); bell.setAttribute('aria-label', on ? 'Turn sound off' : 'Turn sound on'); });
document.addEventListener('visibilitychange', () => { sound.hush(document.hidden); if (document.hidden) { if (ear.on) deaf(); if (sight.kind || sight.busy) { sight.stop(); look(); } } });
const guess = fine && !still ? createGuess({ onLock: () => sound.play('aim') }) : null; if (guess) guess.onScore = s => { if (s.total > 2) $('#score').textContent = `This page guessed where your cursor was going ${s.total} times and was right ${s.right} times.`; };
const msg = $('#msg'), cost = $('#cost'), price = () => { const t = msg.value.trim() || msg.placeholder, b = new TextEncoder().encode(t).length; cost.innerHTML = `<b>${b}</b> ${b === 1 ? 'byte' : 'bytes'} as words. About <b>${(Math.round(b * 137816 / 34 / 1000) * 1000).toLocaleString('en-IN')}</b> as speech, at the rate of the clip above.`; }; msg.addEventListener('input', price); price();
const race = { el: $('#race'), age: 0, on: false, hold: 0, dot: $('#wdot'), bar: $('#sbar'), w: $('#wsay'), s: $('#ssay') }, send = () => { race.age = 0; race.on = true; race.hold = 0; race.got = 0; sound.play('key'); };
msg.addEventListener('input', () => { race.hold = .6; sound.play('type'); }); $('#try').addEventListener('submit', e => { e.preventDefault(); send(); });
/* Both go at the same speed, so speech needs 137,816 / 34 times as long as the words. */
function drawRace(dt) { if (still || paused) return; const r = race.el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return; if (race.hold > 0 && (race.hold -= dt) <= 0) send(); if (!race.on) { if (r.bottom < innerHeight * .95) send(); return; } race.age += dt; const p = clamp(race.age / .9), q = race.age / (.9 * 137816 / 34) * 100; race.dot.style.left = pc(p); race.bar.style.width = Math.max(.15, q).toFixed(3) + '%'; if (p >= 1 && !race.got) { race.got = 1; sound.play('roger'); } const a = p < 1 ? 'Sending' : 'Arrived', b = q.toFixed(2) + '% sent'; if (race.w.textContent !== a) race.w.textContent = a; if (race.s.textContent !== b) race.s.textContent = b; }

/* ---- Sound: watch what each animation is doing, and give it its own voice ---- */
const cue = {};
const was = (k, v) => { const o = cue[k]; cue[k] = v; return o === undefined || o === v ? null : v > o ? 1 : -1; }; // null while nothing changed
function hear(t, dt) {
  const jump = Math.abs(flow.v) > 6500 || performance.now() < (cue.skip || 0), say = (n, o) => { if (!jump) sound.play(n, o); }, on = stage?.on, B = on ? stage.now : '', over = seeing.over || 0, clear = over < .3 && (stage?.mix || 0) > .9, U = stage?.U; let d;
  cue.rest = Math.abs(flow.v) > 30 || ptr.pow > .25 ? 0 : (cue.rest || 0) + dt; const awake = clamp((7 - cue.rest) / 2); // after a few still seconds the page goes quiet
  if (was('lit', about.lit || 0) && track(hero).p > .3) say('word', { i: about.lit });
  if (was('sign', li) && B === 'saathi' && clear && awake > .2 && !paused) say('sign', { i: li });
  if (d = was('hands', seeing.hands ? 1 : 0)) d > 0 && say('found');
  if (U) { if (d = was('parts', on && U.uExplode.value > .12 ? 1 : 0)) on && (d > 0 || flow.v < 0) && say(d > 0 ? 'unbolt' : 'rebolt'); if (was('fed', on && U.uFed.value > .5 ? 1 : 0) > 0) say('share'); if (on && U.uFed.value > .9 && awake > .2 && !paused && over < .3 && was('beat', Math.floor(t / .62))) say('pulse', { i: cue.beat }); }
  const flying = life.k > .15 && life.out < .6; if (was('flight', life.i) && flying) say('cycle', { wear: life.wear }); if (was('worn', life.wear > .985 ? 1 : 0) > 0 && flying) say('worn');
  if (was('map', B === 'india' && clear ? 1 : 0) > 0) say('ring'); else if (cue.map && awake > .2 && !paused && was('dial', Math.floor(t / 1.35))) say('call', { i: cue.dial });
  if (was('face', B === 'face' && clear ? 1 : 0) > 0) say('focus'); if (was('gaze', gz) && cue.face) say('servo', { x: tilt.x });
  shows.forEach((q, i) => { if (was('up' + i, q.up > .3 ? 1 : 0) > 0) say('rise'); if (d = was('act' + i, q.act)) say(q.fx, { d }); });
  const p = by._k > 0 ? by._k : 0, seen = track(itrack).seen; if (was('one', p > .58 ? 1 : 0) > 0 && seen) say('one');
  if (d = was('row', also.i)) say('wipe', { i: also.i }); if (track(tools).seen && !(exp.k > .05) && Math.abs(flow.v) > 60 && was('joint', Math.floor((slide + track(tools).past * .42) / 105))) say('sleeper', { k: clamp(Math.abs(flow.v) / 1500, .35, 1) });
  if (d = was('open', exp.k > .06 && !shut ? 1 : 0)) d > 0 && say('horizon'); if (was('shut', shut > .12 ? 1 : 0) > 0) say('close'); if (was('fall', fall > .04 ? 1 : 0) > 0 && !paused && exp.k > .06) say('drop'); if (was('talk', shut > .62 ? 1 : 0) > 0) sound.play('strum');
  if (shut > .95 && ptr.on && !still) { const n = Math.floor(ptr.y / innerHeight * 28); if (was('line', n) && n < 17) say('string', { i: n, pan: ptr.x / innerWidth * 1.4 - .7 }); }
  // How fast the dots are moving apart (dir 1) or together (dir -1), and which figure they belong to.
  const go = photo && track(hero).seen ? track(hero).p : 0, dg = go - (cue.go || 0), mix = on ? stage.mix || 0 : 0, dm = on && cue.fig === B ? mix - (cue.mix || 0) : 0, dp = p - (cue.fell || 0), rate = v => Math.abs(v) / Math.max(dt, .008); cue.go = go; cue.mix = mix; cue.fig = B; cue.fell = p;
  if (dg) cue.dir = Math.sign(dg); else if (dm) cue.dir = Math.sign(dm) * (mix < .5 ? 1 : -1);
  cue.dust = damp(cue.dust || 0, paused || jump ? 0 : clamp(rate(dg) * 1.6 + rate(dm) * .6), 8, dt); cue.drops = damp(cue.drops || 0, seen && !jump && p < .58 ? clamp(rate(dp) * 1.8) * (1 - p) : 0, 8, dt);
  if (was('deaf', ear.on ? 1 : 0)) sound.duck(ear.on); // never let the microphone hear the page itself
  if (sound.on) sound.frame({ motes: cue.dust, kind: go > 0 && go < 1 ? 'hero' : B || 'hero', dir: cue.dir || 1, drops: cue.drops, jet: on && !paused ? (B === 'engine' && clear || flying ? 1 : 0) * awake * (1 - clamp(over * 2)) : 0, wear: flying ? life.wear : 0, drive: exp.k > .3 && fall >= 1 ? (exp.v || 0) * 1.6 : 0, ground: sq });
}
document.addEventListener('click', e => { const q = e.target.closest?.('a,button,.also h3'); if (!q || q.id === 'sound' || q.id === 'pause' || q.id === 'copy') return; const go = q.matches('a[href^="#"]'); if (go) cue.skip = performance.now() + 1700; sound.play(go ? 'glide' : 'press'); });

/* ---- Navigation, pointer, pause ---- */
const nav = $('.nav'); let ly = 0;
addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - ly) > 6) { nav.classList.toggle('solid', y > innerHeight * .9); nav.classList.toggle('away', y > ly && y > 200); ly = y; } }, { passive: true });
addEventListener('pointermove', e => { ptr.x = e.clientX; ptr.y = e.clientY; if (!ptr.on) { ptr.sx = ptr.x; ptr.sy = ptr.y; } ptr.on = true; }, { passive: true }); document.addEventListener('pointerleave', () => { ptr.on = false; });
$('#copy').addEventListener('click', async () => { const o = $('#copied'); try { await navigator.clipboard.writeText('rahulramesh18206@gmail.com'); o.textContent = 'Copied'; sound.play('copied'); } catch { o.textContent = 'Could not copy. Select the address below.'; } setTimeout(() => { o.textContent = ''; }, 3000); });
$('#pause').addEventListener('click', e => { paused = !paused; sound.play(paused ? 'halt' : 'resume'); e.currentTarget.textContent = paused ? 'Play' : 'Pause'; e.currentTarget.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion'); });

/* ---- Frame loop. If the machine is slow, each scene gets lighter. ---- */
let lenis = null, last = performance.now(), clock = 0, real = 0, pn = 0, pt = 0, share = 1;
function pace(now) { if (now < 6000 || document.hidden) { pn = 0; pt = now; return; } if (++pn < 60) return; const ms = (now - pt) / pn; pn = 0; pt = now; if (ms < 23 || ms > 400) return; if (track(hero).seen && !stage?.on) photo?.lighten(); else if (exp.k > 0) road?.lighten(); else if (stage && stage.dimmer()) return; else if (stage && share > .3) stage.thin(share *= .7); }
function frame(now) {
  requestAnimationFrame(frame); real = Math.min(.3, (now - last) / 1000); const dt = Math.min(.05, real), t = clock += paused ? 0 : dt; last = now; lenis?.raf(now); ptr.sx = damp(ptr.sx, ptr.x, 9, dt); ptr.sy = damp(ptr.sy, ptr.y, 9, dt); const sv = (scrollY - flow.y) / Math.max(real, .008); flow.y = scrollY; flow.v = damp(flow.v, clamp(sv, -9000, 9000), 10, dt); ptr.vx = damp(ptr.vx, (ptr.x - ptr.px) / Math.max(real, .008), 16, dt); ptr.vy = damp(ptr.vy, (ptr.y - ptr.py) / Math.max(real, .008), 16, dt); const v = Math.hypot(ptr.x - ptr.px, ptr.y - ptr.py) / Math.max(dt, .008) / 1400; ptr.px = ptr.x; ptr.py = ptr.y; ptr.pow = damp(ptr.pow, ptr.on && fine ? clamp(.16 + v * .8, 0, .95) : 0, 4.5, dt);
  const idle = !ptr.on || !fine; tilt.x = damp(tilt.x, still ? 0 : idle ? Math.sin(t * .5) * .55 : clamp(ptr.x / innerWidth * 2 - 1, -1, 1), 4, dt); tilt.y = damp(tilt.y, still ? 0 : idle ? Math.sin(t * .37) * .25 : clamp(ptr.y / innerHeight * 2 - 1, -1, 1), 4, dt);
  drawHero(t, dt); drawAbout(); drawLife(); if (stage) drawStage(t, dt); elastic(dt, t); drawShows(); bytes(); drawRace(dt); drawLists(dt); drawExp(t, dt); drawVoice(t, dt); if (ear.on && (paused || shut <= 0)) deaf(); guess?.frame(now); hear(t, dt); pace(now);
}
const relayout = () => { fitName(); layoutBytes(); photo?.resize(); road?.resize(); voice?.resize(); stage?.resize(); for (const r of runs) r.w = 0; if (photo) photo.done = 0; if (voice) voice.done = 0; measure(); };
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw && !fine) return; rw = innerWidth; relayout(); });

(async () => {
  await Promise.all([document.fonts.load('900 40px Anybody'), document.fonts.load('400 16px Ronzino')]).catch(() => {});
  try { photo = await createHero($('#photo'), $('.me')); stage = await createStage($('#stage'), { small: innerWidth <= 800, still }); } catch (e) { photo = stage = null; root.classList.remove('gl'); still = true; root.classList.add('no-gl', 'still'); console.warn('3D unavailable:', e.message); }
  voice = createVoice($('#voice'), $('.talk'), { line: COL.name, accent: COL.warm }); if (!still && fine) lenis = new Lenis({ lerp: .11, anchors: true });
  relayout(); if (photo) { photo.draw({ t: 0, form: still ? 1 : 0, go: 0, x: -999, y: -999, pow: 0 }); root.classList.add('gl'); } root.classList.remove('boot'); requestAnimationFrame(frame); addEventListener('load', measure); new ResizeObserver(measure).observe(document.body); const idle = f => new Promise(r => (window.requestIdleCallback || setTimeout)(() => Promise.resolve().then(f).then(r, r), { timeout: 900 }));
  if (stage) { await stage.warm().catch(() => {}); await idle(() => stage.step(.001, 0, 0, 0)); for (const k of ['saathi', 'engine', 'india', 'face']) await idle(stage.load[k]), stage.render(); if (!still) await idle(() => { road = createIso($('#journey'), { accent: COL.warm, screen: '/media/proctor-report.webp' }); road.resize(); return road.warm(); }); if (road) for (let i = 4; i >= 0; i--) await idle(() => road.draw({ q: i, t: 0, dt: 0, x: 0, y: 0, pip: i === 4 && !small() ? { width: 200, height: 125, left: 100, bottom: 300 } : null })); }
  // Let the browser practise its heavier drawing once, almost invisibly, so the first screenshot and the first giant word do not stutter.
  if (!still) {
    const box = document.createElement('div'), next = () => new Promise(requestAnimationFrame); box.className = 'practice'; box.ariaHidden = 'true';
    const looks = ['transform:perspective(900px) rotateX(38deg) scale(.8)', 'transform:perspective(900px) translate3d(0,5%,-110px);filter:brightness(.7)', 'clip-path:ellipse(60% 40% at 50% 50%)', 'transform:perspective(900px) rotateY(50deg);opacity:.7', '-webkit-mask-image:repeating-linear-gradient(0deg,#000 0 5%,#0000 5% 10%);mask-image:repeating-linear-gradient(0deg,#000 0 5%,#0000 5% 10%)', 'clip-path:inset(0 40% 0 -30%)'];
    box.innerHTML = looks.map(css => `<div class="frame" style="${css}"><figure><img src="/media/signsense-call.webp" alt=""></figure></div>`).join('') + '<div class="run" style="transform:skewX(3deg)"><b>Python React</b></div>' + shows.map(q => '<div class="caps" style="--fw:60vw;opacity:.5">' + $('.caps', q.el).innerHTML + '</div>').join('');
    document.body.append(box); await Promise.all($$('img', box).map(i => i.decode().catch(() => {}))); for (let i = 0; i < 24; i++) { if (i === 6) for (const p of $$('.caps p', box)) p.className = 'on'; await next(); } box.replaceWith();
  }
  root.dataset.ready = '1'; for (const i of $$('.frame img,.also img')) { i.loading = 'eager'; await i.decode().catch(() => {}); }
})();
