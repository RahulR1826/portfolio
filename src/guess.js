// Prediction: from how the cursor is moving, guess which link it is heading for, before it gets there, and keep an honest score.
// Four guessers look different distances ahead. Whichever has been right most often for this visitor is the one shown.
const AHEAD = [.09, .16, .26, .4], LINKS = 'a[href],button,.also h3';
export function createGuess({ onLock } = {}) {
  const el = document.createElement('div'); el.className = 'guess'; el.ariaHidden = 'true'; el.innerHTML = '<i></i><i></i><i></i><i></i>'; document.body.append(el);
  const trail = [], trust = AHEAD.map((_, i) => i === 1 ? .55 : .5); let best = 1, list = [], listed = 0, picks = [null, null, null, null], shown = null, held = 0, inside = null, before = null, timer = 0, lastMove = -9e9; const score = { right: 0, total: 0 };
  const near = (x, y, r) => Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
  const refresh = now => { listed = now; list = [...document.querySelectorAll(LINKS)].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth && e.checkVisibility({ opacityProperty: true, visibilityProperty: true }); }).map(e => ({ e, r: e.getBoundingClientRect() })).filter(({ e, r }) => { const h = document.elementFromPoint(Math.min(innerWidth - 2, Math.max(1, r.left + r.width / 2)), Math.min(innerHeight - 2, Math.max(1, r.top + r.height / 2))); return h && (e.contains(h) || h.contains(e)); }); };
  const settle = () => { clearTimeout(timer); timer = 0; if (!inside || !before) return; score.total++; if (before.picks[before.best] === inside) score.right++; before.picks.forEach((p, i) => { trust[i] = trust[i] * .78 + (p === inside ? .22 : 0); }); best = trust.indexOf(Math.max(...trust)); before = null; me.onScore?.(score); };
  addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; lastMove = performance.now(); trail.push([e.clientX, e.clientY, lastMove]); if (trail.length > 12) trail.shift();
    const on = e.target.closest?.(LINKS) || null; if (on !== inside) { clearTimeout(timer); inside = on; before = null; if (on) { before = { picks: [...picks], best }; timer = setTimeout(settle, 160); } } }, { passive: true });
  addEventListener('pointerdown', () => { if (timer) settle(); }, { passive: true });
  const me = { score, shown: () => shown,
    frame(now) {
      const idle = now - lastMove; if (idle > 1100 || !trail.length) { if (shown) { shown = null; el.classList.remove('on'); } return; } if (now - listed > 160) refresh(now);
      if (!inside && idle < 90) { const b = trail.at(-1), a = trail.find(p => b[2] - p[2] < 90) || trail[0], dt = Math.max(8, b[2] - a[2]) / 1000, vx = (b[0] - a[0]) / dt, vy = (b[1] - a[1]) / dt, sp = Math.hypot(vx, vy);
        if (sp > 90) picks = AHEAD.map(t => { const px = b[0] + vx * t, py = b[1] + vy * t; let win = null, w = 1e9; for (const { e, r } of list) { const d = near(px, py, r), cx = (r.left + r.right) / 2 - b[0], cy = (r.top + r.bottom) / 2 - b[1], al = (cx * vx + cy * vy) / (sp * (Math.hypot(cx, cy) || 1)), c = d + (1 - al) * 130; if (d < 150 && al > .35 && c < w) { w = c; win = e; } } return win; }); }
      const want = inside || picks[best]; if (want !== shown) { held = want === me._w ? held + 1 : 0; me._w = want; if (inside || held > 1) { shown = want; el.classList.toggle('on', !!want); if (want) onLock?.(); } }
      if (shown) { const r = shown.getBoundingClientRect(), g = 5; el.style.transform = `translate(${r.left - g}px,${r.top - g}px)`; el.style.width = r.width + g * 2 + 'px'; el.style.height = r.height + g * 2 + 'px'; }
    } };
  return me;
}
