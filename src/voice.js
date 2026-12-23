// Contact: the headline is drawn by horizontal lines that thicken inside the letters, like sound on tape. Moving across them sends a ripple.
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = t => t * t * (3 - 2 * t);
export function createVoice(canvas, textEl, { line, accent }) {
  const x = canvas.getContext('2d'); let W, H, rows = [], cols = 0, end = 0, step = 6, gap = 14, ripples = [], past = [], loud = 0, peak = .05, lx = 0, ly = 0, since = 9;
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2); W = canvas.clientWidth; H = canvas.clientHeight; if (!W) return; canvas.width = W * d; canvas.height = H * d; x.setTransform(d, 0, 0, d, 0, 0);
    const small = W < 820; step = small ? 4 : 5; gap = small ? 7 : Math.max(9, H / 66); cols = Math.ceil(W / step) + 1;
    const c = document.createElement('canvas'); c.width = W; c.height = H; const q = c.getContext('2d', { willReadFrequently: true }), o = canvas.getBoundingClientRect(); q.fillStyle = '#fff'; q.textBaseline = 'alphabetic';
    // Draw each line of the real heading at its own place.
    for (const el of textEl.children) { const r = el.getBoundingClientRect(); q.font = `900 100px Anybody`; if ('fontStretch' in q) q.fontStretch = 'normal'; let m = q.measureText(el.textContent); const z = 100 * Math.min(r.width / m.width, r.height / m.actualBoundingBoxAscent); q.font = `900 ${z}px Anybody`; m = q.measureText(el.textContent); q.fillText(el.textContent, r.left - o.left, r.top - o.top + (r.height + m.actualBoundingBoxAscent) / 2); }
    end = (textEl.getBoundingClientRect().bottom - o.top) + H * .07; const px = q.getImageData(0, 0, W, H).data; rows = [];
    for (let y = gap / 2; y < H + gap; y += gap) { const cov = new Float32Array(cols); let any = false; for (let i = 0; i < cols; i++) { const X = Math.min(W - 1, i * step | 0); let a = 0; for (let k = -1; k <= 1; k++) a += px[(clamp(Math.round(y + k * gap * .3), 0, H - 1) * W + X) * 4 + 3]; cov[i] = a / 765; if (a) any = true; } rows.push({ y, cov, any }); }
  }
  return {
    resize,
    draw({ t, dt, open, px, py, on, still, wave }) {
      if (!W) return; // The newest sound sits on the amber line and travels outwards, so the page shows the last second of your voice.
      if (wave) { let m = 0; const row = new Float32Array(cols), k = 1500 / cols; for (let i = 0; i < cols; i++) { row[i] = wave[200 + i * k | 0]; m = Math.max(m, Math.abs(row[i])); } peak = Math.max(m, peak * .995, .03); loud += (m / peak * clamp(m / .02) - loud) * .35; past.unshift(row); if (past.length > 48) past.pop(); } else { loud *= .9; if (past.length) past.pop(); } x.clearRect(0, 0, W, H); since += dt; const far = Math.hypot(px - lx, py - ly); if (on && !still && far > 46 && since > .07) { ripples.push({ x: px, y: py, t: 0, a: clamp(far / 160, .3, 1) }); if (ripples.length > 7) ripples.shift(); lx = px; ly = py; since = 0; }
      for (const r of ripples) r.t += dt; ripples = ripples.filter(r => r.t < 2.2); const mid = H * .36, e = ease(clamp(open));
      rows.forEach((r, j) => {
        const dm = Math.abs(r.y - mid) / mid, grow = ease(clamp(open * 1.9 - dm * .8)) * ease(clamp((end - r.y) / (H * .14))); if (grow <= 0) return; const centre = Math.abs(r.y - mid) < gap / 2, Y = mid + (r.y - mid) * e, top = [], bot = [], age = Math.abs(r.y - mid) / gap * 1.15 | 0, said = past[age], amp = gap * 5.5 / peak * Math.exp(-age * .045);
        for (let i = 0; i < cols; i++) {
          const X = i * step, c = r.cov[i], sw = clamp((open * 2.2 - .9 - X / W * .5) / .5); let d = Math.sin(X * .006 + t * .7 + j * .21) * Math.sin(X * .0023 - t * .4 + j * .06) * gap * .42;
          if (said) d -= (said[i] * .5 + (said[i - 1] || 0) * .25 + (said[i + 1] || 0) * .25) * amp * Math.sin(Math.PI * i / cols) ** .5; for (const k of ripples) { const D = Math.hypot(X - k.x, (r.y - k.y) * 1.5) - k.t * 460; if (Math.abs(D) < 150) { const v = Math.exp(-(D * D) / 3600) * Math.exp(-k.t * 1.7) * k.a; d -= Math.cos(D * .045) * v * gap * 2.1; } }
          const th = (centre ? 1.1 : .45) + c * gap * (.37 + loud * .1) * ease(sw); top.push(Y + d - th); bot.push(Y + d + th);
        }
        x.beginPath(); x.moveTo(0, top[0]); for (let i = 1; i < cols; i++) x.lineTo(i * step, top[i]); for (let i = cols - 1; i >= 0; i--) x.lineTo(i * step, bot[i]); x.closePath();
        x.fillStyle = centre ? accent : line; x.globalAlpha = grow; x.fill();
      }); x.globalAlpha = 1;
    },
  };
}
