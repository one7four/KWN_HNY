// Quiet 2D motion for the scroll-down sheet: a few confetti pieces drift down the
// side margins only, never over the text column.
// Paused when off-screen.
export function startDeco(canvas) {
  const ctx = canvas.getContext('2d');
  const cols = ['#c92127', '#d9a441', '#8f141a', '#c9a24e'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, band = 26, dpr = Math.min(devicePixelRatio || 1, 2), on = false, last = 0;
  const bits = [];
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    band = Math.max(16, (W - 460) / 2); // only the side margin, outside the text column
    bits.length = 0;
    const n = Math.round(H / 110);
    for (let i = 0; i < n; i++) bits.push({ x: edgeX(), y: Math.random() * H, w: 4 + Math.random() * 5, h: 2 + Math.random() * 3, r: Math.random() * 6, vr: (Math.random() - .5) * 3, vy: 12 + Math.random() * 22, ph: Math.random() * 9, c: cols[i % cols.length] });
  }
  function edgeX() { const x = Math.random() * band; return Math.random() < .5 ? x : W - x; }
  function frame(t) {
    if (!on) return;
    const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
    ctx.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.y += b.vy * dt; b.x += Math.sin(t / 900 + b.ph) * 8 * dt; b.r += b.vr * dt;
      b.x = b.x < W / 2 ? Math.min(Math.max(b.x, 3), band - 5) : Math.max(Math.min(b.x, W - 3), W - band + 5); // stay in the margin
      if (b.y > H + 10) { b.y = -10; b.x = edgeX(); }
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.scale(1, Math.cos(t / 400 + b.ph));
      ctx.globalAlpha = .75; ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  size(); new ResizeObserver(() => { if (Math.abs(canvas.clientHeight - H) > 2 || canvas.clientWidth !== W) size(); }).observe(canvas);
  if (reduce) return;
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(frame); } else if (!v) on = false; }).observe(canvas);
}
