// Every shape writes N points into two float rows: pos (xyz + tag) and meta (normal xyz + shade).
const R = Math.random;
const put = (o, i, x, y, z, w, nx, ny, nz, s) => { const k = i * 4; o.pos[k] = x; o.pos[k + 1] = y; o.pos[k + 2] = z; o.pos[k + 3] = w; o.meta[k] = nx; o.meta[k + 1] = ny; o.meta[k + 2] = nz; o.meta[k + 3] = s; };
const blank = (n) => ({ pos: new Float32Array(n * 4), meta: new Float32Array(n * 4) });

export function dust(n) {
  const o = blank(n);
  for (let i = 0; i < n; i++) put(o, i, (R() - .5) * 15, (R() - .5) * 8, (R() - .5) * 6 - 1, 0, 0, 0, 1, .12 + R() ** 6 * .8);
  return o;
}

export async function saathi(n) {
  const [meta, buf] = await Promise.all([fetch('/data/saathi.json').then(r => r.json()), fetch('/data/saathi.bin').then(r => r.arrayBuffer())]);
  const [np, ni, nm] = meta.n, P = new Int16Array(buf, 0, np), I = new Uint16Array(buf, np * 2, ni), M = new Int16Array(buf.slice(np * 2 + ni * 2), 0, nm);
  const S = meta.scale, tri = [], cum = []; let total = 0, vo = 0, io = 0;
  const shadeOf = { skin: .82, palm: 1, hair: .3, ink: .04, eyewhite: 1, lips: .35, gold: 1, kurta: .46, cuff: .7 };
  // Areas are measured with the first frame's matrices because parts are scaled by the rig.
  const mat = (q, k) => M[q * 12 + k] * meta.mscale;
  let collar = -9; { let v0 = 0; meta.parts.forEach(([name, , vc], q) => { if (name === 'collar') { let s = 0; for (let v = v0; v < v0 + vc; v++) s += M[q * 12 + 7] * meta.mscale + [0, 1, 2].reduce((a, k) => a + M[q * 12 + 4 + k] * meta.mscale * P[v * 3 + k] * S, 0); collar = s / vc; } v0 += vc; }); }
  meta.parts.forEach(([name, mt, vc, ic], q) => {
    // The body always faces the visitor, so its far side is skipped, as is the part of the neck inside the collar.
    const fixed = /torso|skull|hair|neck|collar|ear|nose/.test(name), c = k => [mat(q, k), mat(q, 4 + k), mat(q, 8 + k)], [X, Y, Z] = [c(0), c(1), c(2)];
    const det = Math.sign(X[0] * (Y[1] * Z[2] - Y[2] * Z[1]) - X[1] * (Y[0] * Z[2] - Y[2] * Z[0]) + X[2] * (Y[0] * Z[1] - Y[1] * Z[0])) || 1;
    const boost = /finger|palm/.test(name) ? 7 : /eye|iris|brow|lips|nose/.test(name) ? 14 : /skull|fore|neck|ear|hair|braid/.test(name) ? 6 : /torso/.test(name) ? 1.1 : 1.4;
    const g = v => { const a = P[(vo + v) * 3] * S, b = P[(vo + v) * 3 + 1] * S, c = P[(vo + v) * 3 + 2] * S; return [a, b, c]; };
    const w = p => [0, 4, 8].map(r => mat(q, r) * p[0] + mat(q, r + 1) * p[1] + mat(q, r + 2) * p[2]);
    for (let t = 0; t < ic; t += 3) {
      const a = g(I[io + t]), b = g(I[io + t + 1]), c = g(I[io + t + 2]), A = w(a), B = w(b), C = w(c);
      const e = B.map((v, k) => v - A[k]), f = C.map((v, k) => v - A[k]);
      if (fixed && (e[0] * f[1] - e[1] * f[0]) * det < 0) continue;
      const ar = Math.hypot(e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]) * boost;
      if (ar > 0) { total += ar; tri.push([a, b, c, q, shadeOf[mt] ?? .4, /neck/.test(name)]); cum.push(total); }
    }
    vo += vc; io += ic;
  });
  const o = blank(n);
  for (let i = 0; i < n; i++) {
    const r = R() * total; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; cum[m] < r ? lo = m + 1 : hi = m; }
    const [a, b, c, q, s, neck] = tri[lo]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const p = [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * u + (c[k] - a[k]) * v), e = b.map((z, k) => z - a[k]), f = c.map((z, k) => z - a[k]);
    if (neck && mat(q, 4) * p[0] + mat(q, 5) * p[1] + mat(q, 6) * p[2] + mat(q, 7) < collar) { i--; continue; }
    const nn = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]], h = Math.hypot(...nn) || 1;
    put(o, i, ...p, q, nn[0] / h, nn[1] / h, nn[2] / h, s);
  }
  // Clip matrices as a texture: one row per frame, three texels per part.
  const parts = meta.parts.length, frames = nm / 12 / parts, tex = new Float32Array(M.length); for (let i = 0; i < M.length; i++) tex[i] = M[i] * meta.mscale;
  let at = 0; const clips = {}; for (const [name, f, dur] of meta.clips) { clips[name] = { at, f, dur }; at += f; }
  return { ...o, anim: { tex, w: parts * 3, h: frames, clips } };
}

// Turbofan, axis on X, intake at -X. Tag = module index.
export const ENGINE = ['Nacelle', 'Fan', 'Low-pressure compressor', 'High-pressure compressor', 'Combustor', 'High-pressure turbine', 'Low-pressure turbine', 'Shaft'];
export function engine(n) {
  const o = blank(n); let i = 0; const share = f => Math.floor(n * f);
  const lathe = (cnt, prof, tag, s, open = 0) => {
    const seg = []; let T = 0; for (let k = 1; k < prof.length; k++) { const [a, b] = prof[k - 1], [c, d] = prof[k]; T += Math.hypot(c - a, d - b) * (b + d + .05); seg.push(T); }
    for (let q = 0; q < cnt && i < n; q++) {
      const r = R() * T; let k = seg.findIndex(v => v >= r); if (k < 0) k = 0; const [a, b] = prof[k], [c, d] = prof[k + 1]; let t = R();
      if (R() < .35) t = Math.round(t * 5) / 5; let ph = R() * Math.PI * 2; if (R() < .4) ph = Math.round(ph * 12) / 12;
      if (open) ph = Math.PI / 2 + open / 2 - .5 + R() * (Math.PI * 2 - open);
      const x = a + (c - a) * t, rr = b + (d - b) * t, l = Math.hypot(c - a, d - b) || 1, nr = (c - a) / l, nx = -(d - b) / l;
      put(o, i++, x, Math.cos(ph) * rr, Math.sin(ph) * rr, tag, nx, Math.cos(ph) * nr, Math.sin(ph) * nr, s * (.7 + R() * .3));
    }
  };
  const blades = (cnt, x, r0, r1, num, chord, tw, tag, s) => {
    for (let q = 0; q < cnt && i < n; q++) {
      const b = Math.floor(R() * num) / num * Math.PI * 2, u = R(), r = r0 + (r1 - r0) * Math.sqrt(u), edge = R() < .3, w = (edge ? (R() < .5 ? -.5 : .5) : R() - .5) * chord, a = tw * (.35 + u);
      const ph = b + Math.sin(a) * w / r + u * u * .25, X = x + Math.cos(a) * w;
      put(o, i++, X, Math.cos(ph) * r, Math.sin(ph) * r, tag, .75, -Math.sin(ph) * .6, Math.cos(ph) * .6, s * (edge ? 1 : .55));
    }
  };
  lathe(share(.15), [[-2.6, 1.5], [-2.72, 1.62], [-2.5, 1.76], [-1.6, 1.84], [-.2, 1.74], [.75, 1.45]], 0, .34, 2.7);
  blades(share(.19), -2.05, .36, 1.46, 22, .5, .95, 1, .95); lathe(share(.035), [[-2.75, .01], [-2.6, .17], [-2.35, .3], [-1.95, .38]], 1, .9);
  for (let k = 0; k < 4; k++) blades(share(.028), -1.45 + k * .25, .3, .78 - k * .035, 30, .14, .7, 2, .8);
  for (let k = 0; k < 8; k++) blades(share(.02), -.42 + k * .165, .3 + k * .012, .64 - k * .022, 34, .1, .6, 3, .8);
  lathe(share(.07), [[.98, .4], [1.06, .62], [1.3, .66], [1.5, .56]], 4, 1); lathe(share(.03), [[.98, .36], [1.5, .36]], 4, .8);
  for (let k = 0; k < 2; k++) blades(share(.03), 1.72 + k * .2, .32, .62 + k * .05, 32, .14, -.8, 5, .9);
  for (let k = 0; k < 4; k++) blades(share(.028), 2.16 + k * .21, .32, .74 + k * .05, 34, .14, -.8, 6, .75);
  lathe(share(.05), [[2.95, .5], [3.4, .3], [3.8, .03]], 6, .6);
  lathe(n - i, [[-2, .11], [3, .11]], 7, .7);
  return o;
}

const INDIA = [[68.2, 23.6], [68.9, 22.4], [69.1, 22.2], [70, 21.1], [70.9, 20.7], [71.5, 21], [72.2, 21.5], [72.6, 22.2], [72.9, 21.6], [72.8, 21], [72.8, 20.3], [72.8, 19], [73, 17.9], [73.3, 17], [73.8, 15.6], [74.1, 14.8], [74.6, 13.6], [74.8, 12.9], [75.3, 11.9], [75.7, 11.3], [76.2, 9.9], [76.6, 8.9], [77.5, 8.1], [78.1, 8.8], [78.9, 9.3], [79.3, 9.4], [79.8, 10.3], [79.8, 10.8], [79.8, 11.9], [80.3, 13.1], [80.2, 14], [80.1, 14.6], [80.3, 15.8], [81.2, 16.2], [82.3, 16.6], [83.3, 17.7], [84.3, 18.4], [84.9, 19.3], [85.8, 19.8], [86.7, 20.3], [86.9, 21], [87.5, 21.6], [88.1, 21.6], [88.9, 21.6], [88.9, 22.9], [88.6, 23.6], [88.7, 24.3], [88.1, 24.5], [88.4, 25.2], [88.9, 25.4], [89.1, 25.2], [89.8, 25.3], [91, 25.2], [92, 25.1], [92.4, 24.9], [92.2, 24.3], [91.6, 24.1], [91.2, 23.5], [91.6, 22.9], [92.3, 22.1], [92.6, 21.98], [93.2, 22.4], [93.4, 23.9], [94.1, 23.9], [94.6, 25], [95.2, 26], [95.8, 27], [97.1, 27.8], [97.3, 28.2], [96.6, 28.8], [96.1, 29.4], [94.8, 29.3], [93.9, 28.7], [92.5, 27.9], [91.7, 27.8], [91.6, 26.9], [90.4, 26.8], [89.8, 26.7], [89.1, 26.9], [88.9, 27.3], [88.8, 28.1], [88.1, 27.9], [88.1, 27.2], [88, 26.5], [87, 26.4], [85.9, 26.6], [84.6, 27.3], [83.3, 27.4], [82, 27.9], [80.9, 28.6], [80.1, 28.8], [80.6, 29.8], [81, 30.2], [79.5, 31], [78.8, 31.7], [78.7, 32.6], [79.5, 32.6], [79.3, 33.3], [78.9, 34.3], [80.3, 35.3], [79.5, 35.6], [78, 35.5], [77.8, 35.6], [76.8, 35.7], [75.8, 36.5], [75, 37.1], [74.6, 37], [73.7, 36.9], [72.6, 36.8], [72.5, 35.9], [73, 35], [73.4, 34.4], [73.9, 33.5], [73.6, 33], [74, 32.9], [74.6, 32.5], [74.6, 31.1], [74.5, 30.9], [73.9, 30.4], [73.3, 29.9], [72.9, 29], [71.9, 27.9], [70.6, 28], [70, 27.3], [69.5, 26.6], [70.1, 25.7], [70.6, 25.4], [71.1, 24.5], [69.6, 24.3], [68.7, 23.9]];
const ISLANDS = [[92.7, 11.7], [92.8, 12.5], [93, 13.4], [92.5, 10.6], [93.8, 7], [93.5, 8.2], [72.6, 10.5], [73, 11.2]];
const CITY = [[80.27, 13.08], [77.59, 12.97], [76.96, 11.02], [78.12, 9.93], [78.49, 17.39], [72.88, 19.08], [77.21, 28.61], [88.36, 22.57], [72.57, 23.02], [91.74, 26.14], [74.8, 34.08], [79.09, 21.15], [80.95, 26.85]];
const HUB = [[0, 6], [0, 5], [0, 2], [0, 4], [1, 11], [1, 8], [0, 7], [2, 3], [1, 12], [0, 9], [0, 10], [2, 5]];
const geo = ([a, b]) => [(a - 82.5) * .92 / 14.5, (b - 22.6) / 14.5];
export function india(n) {
  const o = blank(n), poly = INDIA.map(geo), arcs = HUB.map(([a, b]) => [geo(CITY[a]), geo(CITY[b])]);
  const inside = (x, y) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [d, e] = poly[j]; if ((b > y) !== (e > y) && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
  const grid = [], st = .021; for (let r = 0, y = -1.05; y < 1.05; y += st * .866, r++) for (let x = -1.05 + (r % 2) * st / 2; x < 1.05; x += st) if (inside(x, y)) grid.push([x, y]);
  let i = 0; const nm = n * .52 | 0, nb = n * .1 | 0, na = n * .3 | 0;
  for (; i < nm; i++) { const [x, y] = grid[i % grid.length], j = i < grid.length ? 0 : .004; put(o, i, x + (R() - .5) * j, y + (R() - .5) * j, i < grid.length ? 0 : -R() * .05, -1, 0, 0, 1, i < grid.length ? .62 : .2); }
  let T = 0; const cum = poly.map((p, k) => { const q = poly[(k + 1) % poly.length]; return T += Math.hypot(q[0] - p[0], q[1] - p[1]); });
  for (; i < nm + nb; i++) { const r = R() * T, k = cum.findIndex(v => v >= r), p = poly[k], q = poly[(k + 1) % poly.length], t = R(); put(o, i, p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, -(R() ** 2) * .12, -1, 0, 0, 1, .8); }
  for (; i < nm + nb + na; i++) { const k = i % arcs.length, t = R(), [a, b] = arcs[k], L = Math.hypot(a[0] - b[0], a[1] - b[1]); put(o, i, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, Math.sin(t * Math.PI) * (.1 + L * .42), k + t * .999, 0, 0, 1, 1); }
  for (; i < n; i++) { // city beacons and islands; tag -2 marks a ripple
    if (R() < .08) { const [x, y] = geo(ISLANDS[i % ISLANDS.length]); put(o, i, x + (R() - .5) * .014, y + (R() - .5) * .014, 0, -1, 0, 0, 1, .6); continue; }
    const [x, y] = geo(CITY[i % CITY.length]), a = R() * 6.283; put(o, i, x, y, a, -2 - (i % CITY.length) / 20, 0, 0, 1, 1);
  }
  return o;
}

// Points that ride on landmarks: pos holds three landmark numbers and a kind, meta holds where the point sits between them.
export async function face(n) {
  const f = await fetch('/data/face.json').then(r => r.json()), o = blank(n); let i = 0;
  const tris = []; for (let k = 0; k + 2 < f.tess.length; k += 3) tris.push([f.tess[k][0], f.tess[k + 1][0], f.tess[k + 2][0]]);
  while (i < n * .4) { const t = tris[R() * tris.length | 0], e = R() * 3 | 0; put(o, i++, t[e], t[(e + 1) % 3], t[(e + 2) % 3], 0, R(), 0, 0, .5); }
  while (i < n * .62) { const t = tris[R() * tris.length | 0]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } put(o, i++, ...t, 0, u, v, 0, .16); }
  while (i < n * .7) put(o, i++, R() * 468 | 0, 0, 0, 2, R() * 6.283, Math.sqrt(R()) * .008, .004, .95);
  while (i < n * .9) { const g = f.feat[R() * f.feat.length | 0], [a, b] = g[R() * g.length | 0]; put(o, i++, a, b, 0, 3, R(), 0, .006, .9); }
  while (i < n) { const e = R() < .5 ? 468 : 473; put(o, i++, e, e + 1, 0, 1, R() * 6.283, R() < .45 ? 1 : R() ** .5 * .42, .03, 1); }
  return { ...o, lm: f.lm, oval: f.feat[5].filter((_, k) => k % 3 === 0).map(e => e[0]) };
}
const BONES = [[0, 1, .34], [1, 2, .3], [2, 3, .24], [3, 4, .2], [5, 6, .22], [6, 7, .19], [7, 8, .165], [9, 10, .225], [10, 11, .195], [11, 12, .17], [13, 14, .21], [14, 15, .18], [15, 16, .16], [17, 18, .185], [18, 19, .16], [19, 20, .145]], PALM = [[0, 1, 5], [0, 5, 9], [0, 9, 13], [0, 13, 17], [1, 2, 5]];
export function hand(n) {
  const o = blank(n); for (let i = 0; i < n; i++) { const h = i % 2; if (R() < .7) { const [a, b, r] = BONES[R() * BONES.length | 0]; put(o, i, a + h * 21, b + h * 21, R() * 1.3 - .15, 4, R() * 6.283, r, 0, .62 + R() * .3); } else { const t = PALM[R() * PALM.length | 0]; let u = R(), v = R(); if (u + v > 1) { u = 1 - u; v = 1 - v; } put(o, i, ...t.map(q => q + h * 21), 5, u, v, R() < .5 ? -1 : 1, .55 + R() * .3); } }
  return o;
}
