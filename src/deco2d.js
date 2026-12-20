// Light 2D background for the scroll-down section: drifting confetti and small
// firework bursts that pop near the screen edges. Paused when off-screen.
export function startDeco(canvas) {
  const ctx = canvas.getContext('2d');
  const cols = ['#c92127', '#e5cea4', '#d9a441', '#f4e8cf', '#e9c46a'];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, dpr = Math.min(devicePixelRatio || 1, 2), on = false, last = 0, nextBurst = 0;
  const bits = [], sparks = [];
  function size() {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bits.length = 0;
    const n = Math.round(W * H / 6000);
    for (let i = 0; i < n; i++) bits.push({ x: Math.random() * W, y: Math.random() * H, w: 4 + Math.random() * 5, h: 2 + Math.random() * 3, r: Math.random() * 6, vr: (Math.random() - .5) * 3, vy: 12 + Math.random() * 22, ph: Math.random() * 9, c: cols[i % cols.length] });
  }
  function burst() {
    const side = Math.random() < .5, x = side ? 14 + Math.random() * W * .18 : W - 14 - Math.random() * W * .18, y = Math.random() * H;
    const c = cols[Math.random() * cols.length | 0];
    for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2, s = 40 + Math.random() * 25; sparks.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, c }); }
  }
  function frame(t) {
    if (!on) return;
    const dt = Math.min((t - last) / 1000 || 0, .05); last = t;
    ctx.clearRect(0, 0, W, H);
    for (const b of bits) {
      b.y += b.vy * dt; b.x += Math.sin(t / 900 + b.ph) * 8 * dt; b.r += b.vr * dt;
      if (b.y > H + 10) { b.y = -10; b.x = Math.random() * W; }
      ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.r); ctx.scale(1, Math.cos(t / 400 + b.ph));
      ctx.globalAlpha = .7; ctx.fillStyle = b.c; ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); ctx.restore();
    }
    if (t > nextBurst) { burst(); nextBurst = t + 900 + Math.random() * 1400; }
    for (let i = sparks.length - 1; i >= 0; i--) {
      const s = sparks[i]; s.life -= dt * .9; s.vx *= .96; s.vy = s.vy * .96 + 30 * dt; s.x += s.vx * dt; s.y += s.vy * dt;
      if (s.life <= 0) { sparks.splice(i, 1); continue; }
      ctx.globalAlpha = s.life; ctx.fillStyle = s.c; ctx.beginPath(); ctx.arc(s.x, s.y, 1.8, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(frame);
  }
  size(); addEventListener('resize', size);
  if (reduce) return;
  new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; last = performance.now(); requestAnimationFrame(frame); } else if (!v) on = false; }).observe(canvas);
}
