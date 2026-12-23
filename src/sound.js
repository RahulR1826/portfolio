// Sound: every effect on the page has its own, all made by code (no audio files). Off until the visitor turns it on.
// Nothing drones: the page is silent when nothing moves. Notes share one scale, so sounds that meet never clash.
const N = m => 440 * 2 ** ((m - 69) / 12), R = (a, b) => a + Math.random() * (b - a), FIVE = [57, 60, 62, 64, 67, 69, 72, 74, 76, 79, 81, 84];
const WOOD = [[1, 1, .3], [3.93, .28, .07], [9.2, .07, .03]], THUMB = [[1, 1, .55], [5.4, .16, .05], [2, .12, .2]], METAL = [[1, 1, .2], [2.32, .6, .14], [3.87, .42, .09], [5.93, .25, .05]], TOWER = [[.5, .45, 1.9], [1, 1, 1.5], [1.19, .42, 1], [1.5, .3, .8], [2, .4, .7], [2.74, .18, .4]], GLASS = [[1, 1, .7], [2.76, .22, .25], [5.4, .07, .1]];
const SIGN = [[64, 69], [62, 64, 67], [60, 64], [57, 60, 64], [67, 69, 72]], GROUND = [[3400, .7, .5], [1500, .6, .8], [620, .9, .8], [2300, 5, 1.6], [380, .8, 1]]; // grass, sand, paving, metal grid, road
const GAP = { word: 60, cycle: 48, servo: 260, string: 38, type: 28, aim: 140, press: 60, sleeper: 90, call: 300, pulse: 200, finger: 120, wipe: 120, deck: 160, scan: 160, drum: 160, lid: 160, slats: 160 };
// The dots: each figure's dots ring in their own material. [bell, octave shift, volume, length]
const DUST = { hero: [GLASS, 12, .03, .8], dust: [THUMB, 0, .034, .8], hush: [THUMB, 0, .026, .8], saathi: [WOOD, 0, .05, 1], hand: [THUMB, 12, .034, .8], engine: [[[1, 1, .4], [2.32, .22, .12]], 0, .04, 1], india: [GLASS, 0, .036, 1], face: [[[1, 1, .3], [2, .25, .2]], 12, .026, 1] };
export function createSound(make = () => new AudioContext()) {
  let c, out, hall, air, live = 0, beds, step = 4, due = 0, fell = 0, clock = 0; const last = {}, strings = {};
  const gain = (v, to) => { const g = c.createGain(); g.gain.value = v; if (to) g.connect(to); return g; }, filt = (type, f, q, to) => { const n = c.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; n.connect(to); return n; };
  const near = (p, v, t = .1) => p.setTargetAtTime(v, c.currentTime, t), fill = (s, f) => { const b = c.createBuffer(1, Math.ceil(c.sampleRate * s), c.sampleRate); f(b.getChannelData(0), c.sampleRate); return b; };
  const loop = (buffer, to) => { const s = c.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(to); s.start(); return s; };
  function build() {
    c = make(); const lim = c.createDynamicsCompressor(); lim.threshold.value = -14; lim.ratio.value = 6; lim.connect(c.destination); out = gain(0, lim);
    const ir = c.createBuffer(2, c.sampleRate * 1.7, c.sampleRate); for (let k = 0; k < 2; k++) { const d = ir.getChannelData(k); let y = 0; for (let i = 0; i < d.length; i++) { const u = i / d.length; y += (Math.random() * 2 - 1 - y) * (.55 - .45 * u); d[i] = y * (1 - u) ** 3; } } hall = c.createConvolver(); hall.buffer = ir; hall.connect(gain(.8, out));
    air = fill(2, d => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
    const sand = fill(4, (d, sr) => { for (let n = 0; n < 1500; n++) { let i = Math.random() * d.length | 0, v = Math.random() ** 3 * (Math.random() < .5 ? -1 : 1); const k = 1 - 1 / (sr * R(.0004, .0022)); for (let j = 0; j < 260 && i + j < d.length; j++) { d[i + j] += v * (Math.random() * .6 + .4); v *= k; } } });
    const bed = (src, type, f, q) => { const g = gain(0, out), F = filt(type, f, q, g); return { g: g.gain, f: F.frequency, q: F.Q, F, s: src && loop(src, F) }; };
    beds = { jet: bed(air, 'bandpass', 700, 1.4), ground: bed(sand, 'bandpass', 900, .8), motor: bed(null, 'lowpass', 520, 1), whine: bed(null, 'lowpass', 2400, .5) };
    const osc = (b, type, f, v) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; o.connect(gain(v, b.F)); o.start(); return o.frequency; };
    beds.gear = [osc(beds.motor, 'triangle', 96, .7), osc(beds.motor, 'triangle', 145, .4), osc(beds.motor, 'sine', 290, .2)]; beds.fan = [osc(beds.whine, 'sine', 620, .6), osc(beds.whine, 'sine', 934, .35)];
  }
  // One voice: its own volume curve, place between left and right, and share of the room's echo.
  function voice(src, { at = 0, a = .004, d = .2, v = .1, pan = 0, to = pan, w = .15 }, through) {
    if (live > 90) return; live++; const t = c.currentTime + .004 + at, g = gain(0), p = c.createStereoPanner(); (through ? through(g, t) : g); src.connect(through ? through.head : g); g.connect(p); p.connect(out); if (w) p.connect(gain(w, hall)); p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), t); if (to !== pan) p.pan.linearRampToValueAtTime(to, t + a + d);
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); src.onended = () => { live--; p.disconnect(); }; return [t, t + a + d + .02];
  }
  const tone = (f, o = {}) => { const s = c.createOscillator(); s.type = o.type || 'sine'; const T = voice(s, o); if (!T) return; s.frequency.setValueAtTime(f, T[0]); if (o.f2) s.frequency.exponentialRampToValueAtTime(o.f2, T[0] + (o.slide || (o.a || .004) + (o.d || .2))); s.start(T[0]); s.stop(T[1]); };
  const hiss = (f, o = {}) => { const s = c.createBufferSource(); s.buffer = air; s.loop = true; const F = c.createBiquadFilter(); F.type = o.type || 'bandpass'; F.Q.value = o.q ?? 1; const go = (g, t) => { F.connect(g); F.frequency.setValueAtTime(f, t); if (o.f2) F.frequency.exponentialRampToValueAtTime(o.f2, t + (o.a || .004) + (o.d || .2)); }; go.head = F; const T = voice(s, o, go); if (!T) return; s.start(T[0], Math.random() * 1.8); s.stop(T[1]); };
  const hit = (f, parts, o = {}) => parts.forEach(([r, k, d]) => f * r < 15000 && tone(f * r, { ...o, a: .002, d: d * (o.long || 1), v: (o.v || .1) * k }));
  // A plucked string: a burst of noise going round a short loop, losing its brightness a little each time.
  const pluck = (m, o = {}) => { m = Math.round(m); const s = c.createBufferSource(); s.buffer = strings[m] ||= fill(1.5, (d, sr) => { const n = Math.round(sr / N(m)), q = new Float32Array(n); let y = 0; for (let i = 0; i < n; i++) q[i] = y += (Math.random() * 2 - 1 - y) * .5; const mean = q.reduce((a, b) => a + b) / n; let top = 0; for (let i = 0; i < d.length; i++) { const k = i % n, j = (k + 1) % n; d[i] = q[k] - mean; q[k] = mean + ((q[k] - mean) * .5 + (q[j] - mean) * .5) * .996; top = Math.max(top, Math.abs(d[i])); } for (let i = 0; i < d.length; i++) d[i] /= top; }); const T = voice(s, { a: .002, d: 1.1, v: .12, w: .3, ...o }); if (!T) return; s.start(T[0]); s.stop(T[1]); };
  const tick = (f, at, v, o = {}) => hiss(f, { q: 1.6, a: .001, d: .016, at, v, w: .05, ...o }), thump = (f, f2, at, v, d = .1, o = {}) => tone(f, { f2, at, v, d, a: .002, w: .08, ...o });

  const FX = {
    // Page and controls
    welcome: () => [57, 64, 69, 73].forEach((m, i) => tone(N(m), { at: i * .1, a: .09, d: .75, v: .07, pan: i * .3 - .45, w: .6 })),
    press: () => { thump(420, 190, 0, .11, .05); tick(2400, 0, .09); }, aim: () => thump(1240, 880, 0, .032, .028, { w: 0 }),
    glide: () => { hiss(260, { f2: 1500, a: .3, d: .5, v: .2, q: .8, pan: -.3, to: .3, w: .3 }); }, copied: () => { hit(N(76), GLASS, { v: .07, long: .4 }); hit(N(83), GLASS, { at: .1, v: .08, long: .7, w: .3 }); },
    halt: () => tone(330, { f2: 42, d: .42, v: .16, type: 'triangle' }), resume: () => tone(70, { f2: 330, a: .16, d: .16, v: .14, type: 'triangle' }),
    // About: every word is a key on a thumb piano
    word: ({ i = 0 }) => hit(N(FIVE[[0, 2, 4, 5, 7, 5, 8, 6, 4, 3][i % 10]] + 12 * (i % 20 > 9)), THUMB, { v: .085, pan: Math.sin(i * 1.7) * .4, w: .35 }),
    // SignSense: wooden bars, a different short phrase for each sign; a bubble for each finger, higher for more fingers
    sign: ({ i = 0 }) => SIGN[i % 5].forEach((m, k) => hit(N(m), WOOD, { at: k * .12, v: .1, pan: .35, w: .25 })), finger: ({ n = 0 }) => { const f = N(FIVE[Math.min(10, n)]); tone(f, { f2: f * 1.7, a: .006, d: .075, v: .15, pan: .35, w: .2 }); }, found: () => [300, 420, 590].forEach((f, k) => tone(f, { f2: f * 1.8, at: k * .07, a: .006, d: .07, v: .11, pan: .35, w: .25 })),
    // Maverick: parts unbolting, learning travelling as glass, a flight counter that wears out
    unbolt: () => [310, 540, 610, 820, 980, 700].forEach((f, i) => { hit(f, METAL, { at: i * .075, v: .05, pan: i * .2 - .7, w: .3 }); tick(3800, i * .075, .06, { pan: i * .2 - .7 }); }),
    rebolt: () => { [700, 980, 820, 610].forEach((f, i) => hit(f, METAL, { at: i * .045, v: .04, pan: .3 - i * .2, long: .6 })); thump(150, 60, .2, .3, .16); hit(240, METAL, { at: .2, v: .06, w: .3 }); },
    share: () => { [[69, -.8], [72, .8], [76, -.5], [79, .5]].forEach(([m, pan], i) => hit(N(m), GLASS, { at: i * .09, v: .05, pan, w: .5 })); hit(N(57), GLASS, { at: .42, v: .11, long: 1.6, w: .5 }); }, pulse: ({ i = 0 }) => tone(N([81, 84, 88, 91][i % 4]), { v: .022, d: .22, a: .012, pan: i % 2 ? .7 : -.7, to: 0, w: .5 }),
    cycle: ({ wear = 0 }) => { tick(3000 - wear * 1900, 0, .12, { q: 3 }); thump(300 - wear * 170, 150 - wear * 70, 0, .05 + wear * .06, .03, { w: 0 }); }, worn: () => [0, .2, .4].forEach(at => { tone(208, { at, a: .01, d: .12, v: .1, type: 'triangle' }); tone(220, { at, a: .01, d: .12, v: .08, type: 'triangle' }); }),
    // My Connect: an old telephone bell, then calls being dialled across the map
    ring: () => { for (let i = 0; i < 16; i++) hit(i % 2 ? 1180 : 1420, [[1, 1, .1], [2.7, .3, .05]], { at: i * .043 + (i > 7) * .16, v: .03, pan: .35, w: .3 }); }, call: ({ i = 0 }) => { for (let k = 0; k < 2; k++) { const at = k * .1; tone([697, 770, 852, 941][(i + k * 3) % 4], { at, a: .006, d: .06, v: .03, pan: R(0, .8) }); tone([1209, 1336, 1477][(i * 2 + k) % 3], { at, a: .006, d: .06, v: .024, pan: R(0, .8) }); } },
    // ProctorAI: camera focus, a small motor when the eyes move, a warning when you look away
    focus: () => [0, .11].forEach(at => tone(2093, { at, a: .003, d: .055, v: .045, pan: -.35, w: .1 })), servo: ({ x = 0 }) => { tone(x > 0 ? 250 : 330, { f2: x > 0 ? 350 : 235, a: .02, d: .09, v: .045, type: 'triangle', pan: -.35 + x * .3, w: .05 }); }, away: () => { tone(392, { a: .008, d: .16, v: .14, type: 'triangle' }); tone(277, { at: .17, a: .008, d: .34, v: .16, type: 'triangle', w: .3 }); },
    // Screenshots: the screen stands up, then each project changes its picture in its own way
    rise: () => { hiss(180, { type: 'lowpass', f2: 1100, a: .22, d: .26, v: .16, q: .5 }); thump(64, 96, .02, .16, .4); },
    deck: ({ d = 1 }) => { hiss(d > 0 ? 2600 : 1300, { f2: d > 0 ? 900 : 3000, d: .13, a: .012, v: .22, q: .7, w: .1 }); tick(4600, .1, .14); thump(170, 85, .1, .2, .07); },
    scan: ({ d = 1 }) => { tone(d > 0 ? 420 : 1700, { f2: d > 0 ? 1700 : 420, a: .1, d: .26, v: .045, pan: -.7 * d, to: .7 * d, w: .3 }); hiss(d > 0 ? 900 : 3600, { f2: d > 0 ? 3600 : 900, a: .1, d: .26, v: .14, q: 6, pan: -.7 * d, to: .7 * d }); },
    drum: ({ d = 1 }) => { [0, .04, .085, .14, .21].forEach((at, i) => { tick(1700 - i * 130, at, .13, { pan: d * (i * .2 - .4) }); thump(430 - i * 30, 300, at, .05, .025); }); thump(125, 62, .29, .3, .13); },
    lid: () => { tick(5200, 0, .2, { d: .022 }); thump(260, 170, 0, .1, .03); tick(2700, .075, .22, { d: .045 }); thump(190, 100, .075, .15, .06); },
    slats: ({ d = 1 }) => { for (let i = 0; i < 9; i++) { const k = d > 0 ? i : 8 - i; hit(520 + k * 95, [[1, 1, .035], [2.6, .5, .02]], { at: i * .026, v: .07, pan: k * .12 - .5, w: .08 }); tick(3300 + k * 200, i * .026, .05); } },
    // Dots coming apart or together: soft notes climbing as they scatter, falling as they gather. iTantra's falling dots are water drops.
    mote: ({ kind = 'hero', dir = 1 }) => { const [bell, up, v, long] = DUST[kind] || DUST.hero; step += dir * R(.2, 1.7) + R(-.5, .5); if (step > 11.4) step = R(0, 3); if (step < 0) step = R(8, 11); hit(N(FIVE[Math.max(0, Math.min(11, Math.round(step)))] + up), bell, { v: v * R(.55, 1), long, pan: R(-.8, .8), w: .6 }); },
    drop1: () => { const f = N(FIVE[Math.random() * 8 | 0] + 12); tone(f, { f2: f * 1.45, a: .005, d: .07, v: R(.02, .05), pan: R(-.8, .8), w: .5 }); },
    // iTantra: drops thin out to one clear ping; keying the radio, and the "message received" beep
    one: () => { tone(880, { a: .004, d: 1.3, v: .1, pan: .3, w: .7 }); tone(1760, { a: .004, d: .5, v: .025, pan: .3, w: .8 }); thump(110, 78, 0, .1, .3); },
    key: () => { hiss(1700, { a: .004, d: .1, v: .2, q: .8 }); tick(900, 0, .3); [.12, .19].forEach(at => tone(740, { at, a: .004, d: .035, v: .06 })); }, roger: () => { tone(1180, { a: .004, d: .07, v: .06, pan: .5 }); tone(880, { at: .085, a: .004, d: .1, v: .07, pan: .5 }); hiss(1900, { at: .2, a: .004, d: .07, v: .12, q: .8, pan: .5 }); }, type: () => { tick(R(2700, 3900), 0, .16); thump(R(270, 330), 170, 0, .09, .03); },
    // Also built: a sliding panel, deeper to brighter down the list. Tools: wheels over rail joints
    wipe: ({ i = 0 }) => { hiss(260 + i * 150, { f2: 1300 + i * 520, a: .13, d: .2, v: .2, q: 1.1, pan: -.1, to: .6 }); thump(98 + i * 24, 70 + i * 18, .24, .2, .09); }, sleeper: ({ k = 1 }) => [0, .075].forEach((at, i) => { thump(185 - i * 30, 105, at, .13 * k, .05); tick(850, at, .1 * k); }),
    // Experience: the horizon opens, the rover falls and lands, and each stop has its own sound
    horizon: () => { tone(220, { f2: 110, a: .3, d: .6, v: .09, pan: -.4, w: .5 }); tone(222, { f2: 440, a: .3, d: .6, v: .05, pan: .4, w: .5 }); hiss(200, { type: 'lowpass', f2: 900, a: .35, d: .5, v: .1 }); }, close: () => { tone(110, { f2: 220, a: .12, d: .4, v: .09, pan: -.4, to: 0, w: .4 }); tone(440, { f2: 222, a: .12, d: .4, v: .05, pan: .4, to: 0, w: .4 }); },
    drop: () => { tone(1250, { f2: 290, a: .2, d: .55, slide: .75, v: .06, w: .4 }); hiss(2400, { f2: 500, a: .3, d: .42, v: .16, q: 1.4 }); },
    land: () => { thump(125, 31, 0, .4, .45, { w: .25 }); hiss(700, { type: 'lowpass', f2: 160, a: .002, d: .4, v: .42, w: .3 }); thump(84, 52, .24, .28, .14); for (let i = 0; i < 16; i++) tick(R(1200, 4200), .08 + Math.random() ** 1.6 * .75, R(.03, .12), { pan: R(-.8, .8) }); },
    stop0: () => hit(392, TOWER, { v: .075, pan: .2, w: .5 }), stop1: () => { tick(1400, 0, .26, { d: .03 }); thump(210, 110, 0, .2, .06); tick(3200, .13, .18); [64, 67, 72].forEach((m, i) => tone(N(m), { at: .22 + i * .08, a: .01, d: .14, v: .05, pan: .2 })); },
    stop2: () => [67, 72, 76, 79].forEach((m, i) => { const long = i === 3 ? 2.4 : 1; tone(N(m), { at: i * .1, a: .012, d: .16 * long, v: .075, type: 'triangle', w: .4 }); hit(N(m + 12), GLASS, { at: i * .1, v: .028, pan: i * .25 - .3, w: .5 }); }), stop3: () => { for (let i = 0; i < 13; i++) tone(N([81, 84, 88, 93, 86][Math.random() * 5 | 0]), { at: i * .042 + R(0, .012), a: .002, d: .022, v: .034, type: 'square', pan: R(-.2, .7), w: .12 }); thump(98, 98, 0, .1, .5); },
    stop4: () => [0, .11, .22, .33, .46].forEach((at, i) => { hiss(620, { type: 'lowpass', at, a: .002, d: .045, v: .3 + (i === 4) * .15 }); thump(150, 80, at, .16 + (i === 4) * .1, .06); tick(5200, at + .045, .05); }),
    // Contact: the lines are strings
    strum: () => [45, 52, 57, 60, 64, 69, 72, 76].forEach((m, i) => pluck(m, { at: i * .05, v: .11, pan: i * .2 - .7, w: .4 })), string: ({ i = 0, pan = 0 }) => pluck([84, 81, 79, 76, 74, 72, 69, 67, 64, 62, 60, 57, 55, 52, 50, 48, 45][Math.max(0, Math.min(16, i))], { v: .1, pan, d: .8 }),
  };
  const me = { on: false, names: Object.keys(FX),
    async toggle() { if (!c) build(); me.on = !me.on; if (me.on) { await c.resume(); me.play('welcome'); } out.gain.cancelScheduledValues(c.currentTime); near(out.gain, me.on ? 1.5 : 0, me.on ? .02 : .12); if (!me.on) setTimeout(() => { if (!me.on) c.suspend(); }, 900); return me.on; },
    hush(h) { if (c && me.on) h ? c.suspend() : c.resume(); }, duck(d) { if (c && me.on) near(out.gain, d ? 0 : 1.5, .06); },
    play(name, o = {}) { if (!me.on || !FX[name] || c.state === 'suspended') return; const now = performance.now(); if (now - (last[name] ?? -1e9) < (GAP[name] || 250)) return; last[name] = now; FX[name](o); },
    // Sounds that last as long as the movement does. Every value is 0 when that thing is still.
    frame({ motes = 0, kind = 'hero', dir = 1, drops = 0, jet = 0, wear = 0, drive = 0, ground = 0 }) {
      if (!me.on) return; const b = beds, G = GROUND[Math.max(0, Math.min(4, Math.round(ground)))]; const now = performance.now(), dt = Math.min(.05, (now - clock) / 1000); clock = now;
      due = motes < .02 ? 0 : due + dt * (2 + Math.min(1, motes) * 11); if (due > 1) { due = R(0, .6); FX.mote({ kind, dir }); } fell = drops < .02 ? 0 : fell + dt * (3 + Math.min(1, drops) * 15); if (fell > 1) { fell = R(0, .6); FX.drop1(); }
      near(b.jet.g, jet * (.13 + wear * .12), .3); near(b.jet.f, 900 - wear * 560, .3); near(b.whine.g, jet * .02 * (1 - wear * .5), .3); b.fan.forEach((f, i) => near(f, (i ? 934 : 620) * (1 - wear * .42) * (1 + (Math.random() - .5) * wear * .12), .08));
      const k = Math.min(1, drive); near(b.motor.g, k * .075, .09); b.gear.forEach((f, i) => near(f, [96, 145, 290][i] * (.7 + k * .75), .12)); near(b.ground.g, k * .5 * G[2], .09); near(b.ground.f, G[0], .15); near(b.ground.q, G[1], .15);
    },
    test: (ctx, name, o = {}) => { make = () => ctx; build(); out.gain.value = 1.5; ctx.suspend(.25).then(() => { FX[name](o); ctx.resume(); }); }, // for tools that measure each sound
  };
  return me;
}
