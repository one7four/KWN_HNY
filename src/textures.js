// Every paper layer is drawn twice on a 2D canvas:
//   mode 'color' → the printed art
//   mode 'mask'  → a material map: blue = metal (gold foil), green = roughness
// so gold foil really shines when light and camera move, like the original card.

export const PX = 1024;            // canvas width for a 3.0-unit-wide layer
export const LAYER_W = 3.0, LAYER_H = 2.1;
export const PH = Math.round(PX * LAYER_H / LAYER_W); // 717

const C = {
  red: '#c92127', redD: '#8f141a', redDD: '#5a0b10', redL: '#e0464b',
  cream: '#e5cea4', creamL: '#f4e8cf', creamD: '#c9ac7a',
  navy: '#121636', plum: '#34163f', dusk: '#7c2633', ink: '#2a0a0e',
};
const MASK_PAPER = 'rgb(0,225,0)', MASK_GOLD = 'rgb(0,70,255)';

function pal(ctx, mode) {
  const mask = mode === 'mask';
  const goldGrad = (x0, y0, x1, y1) => {
    if (mask) return MASK_GOLD;
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#f7df93'); g.addColorStop(.35, '#d9a441');
    g.addColorStop(.55, '#fbe7a6'); g.addColorStop(.8, '#b98327'); g.addColorStop(1, '#f1cf75');
    return g;
  };
  const p = new Proxy({}, { get: (_, k) => (mask ? MASK_PAPER : C[k]) });
  return { c: p, gold: goldGrad, mask };
}

import { BAKERY, CAKE_STYLE } from './theme.js';

export function makeCanvas(w = PX, h = PH) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; return c;
}

/* ---------- helpers ---------- */
function star(ctx, x, y, r, points = 5, inner = .45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / points, rr = i % 2 ? r * inner : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
}
function sparkle(ctx, x, y, r) { star(ctx, x, y, r, 4, .22); }
function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function text(ctx, s, x, y, font, maxW) {
  ctx.font = font;
  if (maxW) {
    let size = parseFloat(font.match(/(\d+(\.\d+)?)px/)[1]);
    while (ctx.measureText(s).width > maxW && size > 8) { size -= 1; ctx.font = font.replace(/\d+(\.\d+)?px/, size + 'px'); }
  }
  ctx.fillText(s, x, y);
}
function spaced(ctx, s, x, y, font, spacing) { // letter-spaced centered text
  ctx.font = font;
  const chars = [...s], widths = chars.map(ch => ctx.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = x - total / 2; const align = ctx.textAlign; ctx.textAlign = 'left';
  chars.forEach((ch, i) => { ctx.fillText(ch, cx, y); cx += widths[i] + spacing; });
  ctx.textAlign = align;
}
function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

/* ---------- window geometry shared by all layers ---------- */
export const WIN = { x0: .19 * PX, x1: .81 * PX, top: .16 * PH, bottom: .755 * PH, ry: .13 * PH };
function windowPath(ctx, inset = 0) {
  const { x0, x1, top, bottom, ry } = WIN, cx = (x0 + x1) / 2, rx = (x1 - x0) / 2 - inset;
  ctx.beginPath();
  ctx.moveTo(x0 + inset, bottom - inset);
  ctx.lineTo(x0 + inset, top + ry);
  ctx.ellipse(cx, top + ry, rx, ry - inset, 0, Math.PI, 2 * Math.PI);
  ctx.lineTo(x1 - inset, bottom - inset);
  ctx.closePath();
}

/* ============ 1. NIGHT SKY (back layer) ============ */
export function drawSky(ctx, mode) {
  const { c, gold, mask } = pal(ctx, mode), W = PX, H = PH, r = rng(7);
  ctx.save(); ctx.beginPath(); ctx.moveTo(0, H); ctx.lineTo(0, H * .2); ctx.bezierCurveTo(W * .2, -H * .02, W * .8, -H * .02, W, H * .2); ctx.lineTo(W, H); ctx.closePath(); ctx.clip();
  if (mask) { ctx.fillStyle = MASK_PAPER; ctx.fillRect(0, 0, W, H); }
  else {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b1030'); g.addColorStop(.45, '#1d1748'); g.addColorStop(.75, '#4a1a46'); g.addColorStop(1, '#8a2d3a');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  // deco sunburst from the horizon
  ctx.save(); ctx.globalAlpha = mask ? 1 : .22; ctx.strokeStyle = gold(0, 0, W, H); ctx.lineWidth = 2;
  for (let i = 0; i <= 24; i++) {
    const a = Math.PI + i * Math.PI / 24;
    ctx.beginPath(); ctx.moveTo(W / 2, H * .86); ctx.lineTo(W / 2 + Math.cos(a) * W, H * .86 + Math.sin(a) * W); ctx.stroke();
  }
  ctx.restore();
  // stars
  for (let i = 0; i < 150; i++) {
    const x = r() * W, y = r() * H * .7, s = r();
    ctx.fillStyle = mask ? MASK_PAPER : `rgba(244,232,207,${.35 + s * .6})`;
    ctx.beginPath(); ctx.arc(x, y, .8 + s * 1.6, 0, 7); ctx.fill();
  }
  ctx.fillStyle = gold(0, 0, W, H * .6);
  for (let i = 0; i < 18; i++) { sparkle(ctx, r() * W, r() * H * .55, 6 + r() * 9); ctx.fill(); }
  if (BAKERY) { croissantMoon(ctx, gold, mask); bakeryTown(ctx, mask, r, W, H); ctx.restore(); rim(ctx, mask, W, H); return; }
  // crescent moon (gold foil)
  ctx.fillStyle = gold(650, 120, 760, 230);
  ctx.save(); ctx.beginPath(); ctx.arc(705, 175, 46, 0, 7); ctx.clip();
  ctx.beginPath(); ctx.rect(600, 100, 200, 160); ctx.moveTo(768, 160); ctx.arc(726, 160, 42, 0, Math.PI * 2, true); ctx.fill();
  ctx.restore();
  // city skyline silhouette
  const base = H * .86;
  ctx.fillStyle = mask ? MASK_PAPER : '#1b0d1e';
  ctx.beginPath(); ctx.moveTo(0, H);
  let x = 0; const tops = [];
  while (x < W) {
    const bw = 34 + r() * 60, bh = 40 + r() * 120 * (1 - Math.abs(x - W / 2) / W * .8);
    ctx.lineTo(x, base - bh); ctx.lineTo(x + bw, base - bh); tops.push([x, base - bh, bw, bh]); x += bw;
  }
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.fillRect(0, base, W, H - base);
  // lit windows
  if (!mask) for (const [bx, by, bw, bh] of tops) for (let wy = by + 10; wy < base - 8; wy += 16) for (let wx = bx + 8; wx < bx + bw - 8; wx += 14) {
    if (r() < .38) { ctx.fillStyle = r() < .8 ? 'rgba(255,214,140,.85)' : 'rgba(244,232,207,.6)'; ctx.fillRect(wx, wy, 5, 7); }
  }
  ctx.restore();
  rim(ctx, mask, W, H);
}
function rim(ctx, mask, W, H) { // gold rim along the dome edge
  ctx.strokeStyle = mask ? MASK_PAPER : '#c99a45'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.moveTo(3, H); ctx.lineTo(3, H * .2); ctx.bezierCurveTo(W * .2, -H * .02 + 4, W * .8, -H * .02 + 4, W - 3, H * .2); ctx.lineTo(W - 3, H); ctx.stroke();
}
// bakery variant: the moon is a gold croissant
function croissantMoon(ctx, gold, mask) {
  const cx = 745, cy = 492, R = 38, segs = [[-2, 13], [2, 13], [-1, 21], [1, 21], [0, 27]];
  for (const [k, th] of segs) {
    const a = -Math.PI / 2 + k * .56, x = cx + Math.cos(a) * R, y = cy + Math.sin(a) * R;
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = gold(-th, -th, th, th); ctx.beginPath(); ctx.ellipse(0, 0, th, 17 - Math.abs(k) * 2.5, 0, 0, 7); ctx.fill();
    if (!mask) { ctx.strokeStyle = 'rgba(110,60,15,.55)'; ctx.lineWidth = 2; ctx.stroke(); }
    ctx.restore();
  }
}
// bakery variant: the city skyline becomes a row of shop-shelf silhouettes (jars, flour sacks, loaves, milk bottles, a little bakery)
function bakeryTown(ctx, mask, r, W, H) {
  const base = H * .86, ink = mask ? MASK_PAPER : '#1b0d1e', lit = (a = .85) => `rgba(255,214,140,${a})`;
  ctx.fillStyle = ink; ctx.fillRect(0, base, W, H - base);
  const kinds = ['jar', 'sack', 'loaf', 'bottle', 'jar', 'sack', 'shop', 'loaf', 'bottle', 'jar', 'sack', 'loaf', 'jar', 'bottle', 'sack'];
  let x = -10, i = 0;
  while (x < W) {
    const k = kinds[i++ % kinds.length], tall = 1 - Math.abs(x - W / 2) / W * .8, s = .75 + r() * .45;
    ctx.fillStyle = ink;
    if (k === 'jar') { const w = 46 * s, h = (70 + r() * 50) * tall;
      rr(ctx, x, base - h, w, h + 2, 8); ctx.fill(); rr(ctx, x + 5, base - h - 12, w - 10, 14, 3); ctx.fill();
      if (!mask) { ctx.fillStyle = lit(.7); rr(ctx, x + 8, base - h * .62, w - 16, h * .28, 3); ctx.fill(); } x += w + 4; }
    else if (k === 'sack') { const w = 66 * s, h = (60 + r() * 40) * tall;
      ctx.beginPath(); ctx.moveTo(x + 4, base); ctx.quadraticCurveTo(x - 6, base - h * .6, x + w * .3, base - h); ctx.lineTo(x + w * .2, base - h - 14); ctx.lineTo(x + w * .5, base - h - 4); ctx.lineTo(x + w * .8, base - h - 14); ctx.lineTo(x + w * .7, base - h); ctx.quadraticCurveTo(x + w + 6, base - h * .6, x + w - 4, base); ctx.closePath(); ctx.fill();
      if (!mask) { ctx.fillStyle = lit(.5); rr(ctx, x + w * .3, base - h * .5, w * .4, h * .22, 3); ctx.fill(); } x += w + 2; }
    else if (k === 'loaf') { const w = 92 * s, h = (42 + r() * 22) * tall;
      ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base - h * .55); ctx.quadraticCurveTo(x + w / 2, base - h * 1.5, x + w, base - h * .55); ctx.lineTo(x + w, base); ctx.closePath(); ctx.fill();
      if (!mask) { ctx.strokeStyle = lit(.6); ctx.lineWidth = 2.5; for (let j = 1; j <= 3; j++) { const sx = x + w * j / 4; ctx.beginPath(); ctx.moveTo(sx - 7, base - h * .72); ctx.lineTo(sx + 7, base - h * .95); ctx.stroke(); } } x += w + 3; }
    else if (k === 'bottle') { const w = 30 * s, h = (90 + r() * 40) * tall;
      rr(ctx, x, base - h * .7, w, h * .7 + 2, 6); ctx.fill(); ctx.beginPath(); ctx.moveTo(x + 4, base - h * .7 + 4); ctx.lineTo(x + w * .32, base - h + 6); ctx.lineTo(x + w * .68, base - h + 6); ctx.lineTo(x + w - 4, base - h * .7 + 4); ctx.fill(); rr(ctx, x + w * .28, base - h, w * .44, 9, 2); ctx.fill();
      if (!mask) { ctx.fillStyle = lit(.45); ctx.fillRect(x + 5, base - h * .45, w - 10, h * .14); } x += w + 6; }
    else { const w = 130, h = 120 * tall; // little bakery with a scalloped awning
      ctx.fillRect(x, base - h, w, h); ctx.beginPath(); ctx.moveTo(x - 8, base - h); ctx.lineTo(x + w / 2, base - h - 40); ctx.lineTo(x + w + 8, base - h); ctx.fill();
      if (!mask) { ctx.fillStyle = 'rgba(201,33,39,.85)'; ctx.fillRect(x - 4, base - h * .62, w + 8, 14);
        for (let j = 0; j < 7; j++) { ctx.beginPath(); ctx.arc(x - 4 + 9.7 + j * 19.4, base - h * .62 + 14, 9.7, 0, Math.PI); ctx.fill(); }
        ctx.fillStyle = lit(); ctx.fillRect(x + 12, base - h * .38, 44, h * .3); ctx.fillRect(x + w - 40, base - h * .38, 26, h * .38);
      }
      x += w + 10; }
  }
}

/* ============ 2. CLOCK TOWER ============ */
export const CLOCK = { cx: PX / 2, cy: PH * .49, r: 96 };
// cake (bakery variant): 3 tiers, frosting drips, ribbon, 5 candles on top
export const CAKE = { cx: PX / 2, top: PH * .415, candleY: PH * .415 - 58, candles: [-64, -32, 0, 32, 64] };
function drawCake(ctx, mode) {
  const { c, gold, mask } = pal(ctx, mode), H = PH, cx = CAKE.cx, base = H * .80;
  const tiers = [[340, base - 116, 116], [262, base - 116 - 92, 92], [184, CAKE.top, base - 116 - 92 - CAKE.top]];
  const cream = mask ? MASK_PAPER : '#fbf1dc', creamS = mask ? MASK_PAPER : '#e9d3a6';
  for (const [w, y, h] of tiers) {
    const x = cx - w / 2;
    // sponge body with a soft side shade
    ctx.fillStyle = c.creamL; rr(ctx, x, y, w, h, 10); ctx.fill();
    if (!mask) { const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(160,110,60,.28)'); g.addColorStop(.25, 'rgba(255,255,255,0)'); g.addColorStop(.8, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(160,110,60,.3)'); ctx.fillStyle = g; rr(ctx, x, y, w, h, 10); ctx.fill(); }
    // red ribbon with gold pearls
    const by = y + h * .58;
    ctx.fillStyle = c.red; ctx.fillRect(x, by, w, 16);
    ctx.fillStyle = gold(x, 0, x + w, 0); ctx.fillRect(x, by - 3, w, 3); ctx.fillRect(x, by + 16, w, 3);
    for (let px = x + 14; px < x + w - 8; px += 22) { ctx.beginPath(); ctx.arc(px, by + 8, 3.4, 0, 7); ctx.fill(); }
    // frosting cap with drips
    ctx.fillStyle = cream; ctx.beginPath(); ctx.moveTo(x - 4, y + 8); ctx.quadraticCurveTo(x - 4, y - 6, x + 10, y - 6); ctx.lineTo(x + w - 10, y - 6); ctx.quadraticCurveTo(x + w + 4, y - 6, x + w + 4, y + 8);
    const n = Math.round(w / 34);
    for (let i = n; i >= 0; i--) { const px = x + (w / n) * i, d = 14 + ((i * 37) % 5) * 5; ctx.lineTo(px + 6, y + 10); ctx.quadraticCurveTo(px, y + 10 + d * 1.6, px - 6, y + 10); }
    ctx.closePath(); ctx.fill();
    if (!mask) { ctx.strokeStyle = creamS; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + 8, y - 2); ctx.lineTo(x + w - 8, y - 2); ctx.stroke(); }
  }
  // shop name on the top tier
  ctx.fillStyle = c.redD; text(ctx, 'KIATWATTANA', cx, CAKE.top + 30, '13px "Josefin Sans"');
  // plate
  ctx.fillStyle = gold(cx - 200, 0, cx + 200, 0); rr(ctx, cx - 200, base - 6, 400, 12, 6); ctx.fill();
  // candles (flames are 3D sprites added in main.js)
  for (const dx of CAKE.candles) {
    const x = cx + dx, y0 = CAKE.top - 4, y1 = CAKE.candleY;
    ctx.fillStyle = c.creamL; rr(ctx, x - 6, y1, 12, y0 - y1, 3); ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.rect(x - 6, y1, 12, y0 - y1); ctx.clip(); ctx.strokeStyle = mask ? MASK_PAPER : C.red; ctx.lineWidth = 4;
    for (let k = -2; k < 8; k++) { ctx.beginPath(); ctx.moveTo(x - 8, y1 + k * 12); ctx.lineTo(x + 8, y1 + k * 12 - 10); ctx.stroke(); }
    ctx.restore();
    ctx.strokeStyle = mask ? MASK_PAPER : '#3a2418'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y1); ctx.lineTo(x + 1, y1 - 9); ctx.stroke();
  }
  // hanging gold stars on strings (same as the clock version)
  for (const [dx, len] of [[-235, 150], [-190, 230], [190, 210], [240, 130]]) {
    ctx.strokeStyle = mask ? MASK_PAPER : 'rgba(244,232,207,.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + dx, 0); ctx.lineTo(cx + dx, len); ctx.stroke();
    ctx.fillStyle = gold(cx + dx - 20, len - 20, cx + dx + 20, len + 20); star(ctx, cx + dx, len + 16, 19); ctx.fill();
  }
}
// cake clock (bakery variant): a round frosted cake seen from the front, standing on a gold cake stand
function strawberry(ctx, x, y, s, a, mask) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  ctx.fillStyle = mask ? MASK_PAPER : '#d42a33';
  ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(-13, 6, -13, -9, -6, -10); ctx.quadraticCurveTo(0, -12, 6, -10); ctx.bezierCurveTo(13, -9, 13, 6, 0, 14); ctx.fill();
  if (!mask) { ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-4, -4, 3, 5, -.4, 0, 7); ctx.fill();
    ctx.fillStyle = '#f7e08a'; for (const [sx, sy] of [[-5, 0], [0, -4], [5, 0], [-3, 6], [3, 6], [0, 2]]) { ctx.beginPath(); ctx.ellipse(sx, sy, .9, 1.5, 0, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#3f8a3a'; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.ellipse(k * 5, -11, 5, 2.4, k * .6, 0, 7); ctx.fill(); } }
  ctx.restore();
}
function cherry(ctx, x, y, s, a, mask) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  if (!mask) { ctx.strokeStyle = '#4a7a2e'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -7); ctx.quadraticCurveTo(3, -16, 9, -19); ctx.stroke(); }
  ctx.fillStyle = mask ? MASK_PAPER : '#c4141f'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 7); ctx.fill();
  if (!mask) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.arc(-3, -3, 2.6, 0, 7); ctx.fill(); }
  ctx.restore();
}
function whisk(ctx, x, y, s, a, gold, mask) { // hangs from (x,y): handle on top, wire balloon below
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  ctx.fillStyle = gold(-6, 0, 6, 60); rr(ctx, -5, 0, 10, 52, 5); ctx.fill(); ctx.beginPath(); ctx.arc(0, 0, 5, 0, 7); ctx.fill();
  ctx.strokeStyle = mask ? MASK_GOLD : '#e8d9b8'; ctx.lineWidth = 2.2;
  for (const w of [26, 18, 9, 0]) { ctx.beginPath(); ctx.moveTo(-3, 50); ctx.bezierCurveTo(-w - 6, 80, -w, 128, 0, 132); ctx.bezierCurveTo(w, 128, w + 6, 80, 3, 50); ctx.stroke(); }
  ctx.restore();
}
function rollingPin(ctx, x, y, mask) { // hangs level, centred on (x,y)
  const wood = mask ? MASK_PAPER : '#c8955a', dark = mask ? MASK_PAPER : '#a8733e';
  ctx.fillStyle = dark; rr(ctx, x - 92, y - 6, 30, 12, 5); ctx.fill(); rr(ctx, x + 62, y - 6, 30, 12, 5); ctx.fill();
  ctx.beginPath(); ctx.arc(x - 92, y, 8, 0, 7); ctx.fill(); ctx.beginPath(); ctx.arc(x + 92, y, 8, 0, 7); ctx.fill();
  ctx.fillStyle = wood; rr(ctx, x - 66, y - 18, 132, 36, 13); ctx.fill();
  if (!mask) { ctx.fillStyle = 'rgba(255,240,210,.4)'; rr(ctx, x - 60, y - 13, 120, 7, 3); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,.8)'; for (const [fx, fy] of [[-40, 4], [-12, -2], [18, 6], [44, 0], [0, 9]]) { ctx.beginPath(); ctx.arc(x + fx, y + fy, 2.6, 0, 7); ctx.fill(); } }
}
function drawCakeClock(ctx, mode) {
  const { c, gold, mask } = pal(ctx, mode), { cx, cy, r } = CLOCK, H = PH;
  const P = k => (mask ? MASK_PAPER : k);
  // gold cake stand: plate, stem, foot (the lower part sits behind the 2027 sign)
  ctx.fillStyle = gold(cx - 170, 0, cx + 170, 0);
  ctx.beginPath(); ctx.ellipse(cx, cy + r + 30, 168, 14, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(cx - 16, cy + r + 36); ctx.lineTo(cx + 16, cy + r + 36); ctx.lineTo(cx + 30, H * .80 - 14); ctx.lineTo(cx - 30, H * .80 - 14); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, H * .80 - 10, 92, 12, 0, 0, 7); ctx.fill();
  // cake side (thickness) peeking below the face
  ctx.fillStyle = P('#d9707b'); ctx.beginPath(); ctx.ellipse(cx, cy + 16, r + 30, r + 26, 0, 0, Math.PI); ctx.fill();
  ctx.fillStyle = P('#d9858c'); for (let i = 0; i < 13; i++) { const a = Math.PI * (.08 + i * .07); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r + 27), cy + 16 + Math.sin(a) * (r + 23), 3, 0, 7); ctx.fill(); }
  // pink buttercream rim
  ctx.fillStyle = P('#eb8f97'); ctx.beginPath(); ctx.arc(cx, cy, r + 28, 0, 7); ctx.fill();
  // white frosting top with spatula swirls
  ctx.fillStyle = P('#fffaf0'); ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, 7); ctx.fill();
  if (!mask) {
    ctx.strokeStyle = 'rgba(210,190,160,.35)'; ctx.lineWidth = 2.2;
    for (let i = 0; i < 9; i++) { const rr2 = 18 + i * 9; ctx.beginPath(); ctx.arc(cx + (i % 3 - 1) * 4, cy + (i % 2) * 3, rr2, .3 + i, 1.9 + i * 1.1); ctx.stroke(); }
    const g = ctx.createRadialGradient(cx - 30, cy - 40, 10, cx, cy, r + 8); g.addColorStop(0, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(230,200,170,.25)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, 7); ctx.fill();
  }
  // piped shell border: two rows of little rosettes
  for (let i = 0; i < 44; i++) {
    const a = i / 44 * Math.PI * 2;
    ctx.fillStyle = P(i % 2 ? '#f5b7bc' : '#e5808a'); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r + 18), cy + Math.sin(a) * (r + 18), 7.5, 0, 7); ctx.fill();
    if (!mask) { ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r + 18) - 2, cy + Math.sin(a) * (r + 18) - 2, 2.4, 0, 7); ctx.fill(); }
  }
  // sprinkles on the frosting (kept away from the centre where the hands turn)
  const rnd = rng(7), cols = ['#c92127', '#d9a441', '#f2a0a8', '#8fc7e0'];
  for (let i = 0; i < 46; i++) {
    const a = rnd() * Math.PI * 2, d = 34 + rnd() * (r - 44);
    ctx.save(); ctx.translate(cx + Math.cos(a) * d, cy + Math.sin(a) * d); ctx.rotate(rnd() * 6);
    ctx.fillStyle = P(cols[i % 4]); rr(ctx, -4, -1.4, 8, 2.8, 1.4); ctx.fill(); ctx.restore();
  }
  // hour marks: strawberries at 12 / 3 / 6 / 9, cherries in between
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * (r + 18), y = cy + Math.sin(a) * (r + 18);
    if (i % 3 === 0) strawberry(ctx, x, y, i === 0 ? 1.6 : 1.35, a + Math.PI / 2, mask); else cherry(ctx, x, y, 1.2, a + Math.PI / 2 + .3, mask);
  }
  ctx.fillStyle = c.redD; text(ctx, 'KIATWATTANA', cx, cy + r * .45, '13px "Josefin Sans"');
  // hanging star cookies (sugar cookies with white icing)
  for (const sx of [195, 285]) { ctx.strokeStyle = mask ? MASK_PAPER : 'rgba(244,232,207,.7)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx + sx, 0); ctx.lineTo(cx + sx, 288); ctx.stroke(); }
  rollingPin(ctx, cx + 240, 300, mask);
  for (const [dx, len, kind] of [[-250, 196, 'whisk'], [-178, 236, 'star'], [150, 200, 'star']]) {
    ctx.strokeStyle = mask ? MASK_PAPER : 'rgba(244,232,207,.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + dx, 0); ctx.lineTo(cx + dx, len); ctx.stroke();
    if (kind === 'whisk') { whisk(ctx, cx + dx, len, 1, 0, gold, mask); continue; }
    if (kind === 'pin') { rollingPin(ctx, cx + dx, len, mask); continue; }
    ctx.fillStyle = P('#d9a35a'); star(ctx, cx + dx, len + 16, 21); ctx.fill();
    if (!mask) { ctx.strokeStyle = '#fff6e6'; ctx.lineWidth = 2.5; star(ctx, cx + dx, len + 16, 15); ctx.stroke();
      ctx.fillStyle = '#c92127'; ctx.beginPath(); ctx.arc(cx + dx, len + 16, 3, 0, 7); ctx.fill(); }
  }
}
export function drawClock(ctx, mode) {
  if (BAKERY) return CAKE_STYLE === 'clock' ? drawCakeClock(ctx, mode) : drawCake(ctx, mode);
  const { c, gold, mask } = pal(ctx, mode), { cx, cy, r } = CLOCK, H = PH;
  // tower body (deco stepped)
  const steps = [[150, cy + r * .55, H * .80], [118, cy + r * .9, H * .80], [96, cy - r * .2, cy + r]];
  ctx.fillStyle = c.redD; rr(ctx, cx - 150, cy + r * .55, 300, H * .80 - (cy + r * .55), 6); ctx.fill();
  ctx.fillStyle = c.red; rr(ctx, cx - 118, cy + r * .25, 236, H * .80 - (cy + r * .25), 6); ctx.fill();
  // tower pinnacle
  ctx.fillStyle = c.red; ctx.beginPath();
  ctx.moveTo(cx - 70, cy - r - 4); ctx.lineTo(cx, cy - r - 96); ctx.lineTo(cx + 70, cy - r - 4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = gold(cx - 70, 0, cx + 70, 0); ctx.lineWidth = 5; ctx.stroke();
  ctx.fillStyle = gold(cx - 20, 0, cx + 20, 0); star(ctx, cx, cy - r - 108, 18); ctx.fill();
  // vertical deco grooves
  ctx.strokeStyle = gold(0, cy, 0, H); ctx.lineWidth = 3;
  for (const dx of [-90, -60, 60, 90]) { ctx.beginPath(); ctx.moveTo(cx + dx, cy + r + 18); ctx.lineTo(cx + dx, H * .80 - 14); ctx.stroke(); }
  // clock face
  ctx.fillStyle = gold(cx - r, cy - r, cx + r, cy + r); ctx.beginPath(); ctx.arc(cx, cy, r + 16, 0, 7); ctx.fill();
  ctx.fillStyle = c.redDD; ctx.beginPath(); ctx.arc(cx, cy, r + 7, 0, 7); ctx.fill();
  ctx.fillStyle = c.creamL; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
  if (!mask) { const g = ctx.createRadialGradient(cx, cy - 30, 10, cx, cy, r); g.addColorStop(0, 'rgba(255,255,255,.4)'); g.addColorStop(1, 'rgba(201,172,122,.35)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill(); }
  ctx.strokeStyle = gold(cx - r, cy, cx + r, cy); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r - 10, 0, 7); ctx.stroke();
  // ticks + numerals
  const nums = ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = c.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 60; i++) {
    const a = i / 60 * Math.PI * 2 - Math.PI / 2, big = i % 5 === 0;
    ctx.fillStyle = big ? c.redD : c.ink;
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * (r - 10), cy + Math.sin(a) * (r - 10), big ? 3.2 : 1.4, 0, 7); ctx.fill();
  }
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(a) * (r - 32), y = cy + Math.sin(a) * (r - 32);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a + Math.PI / 2);
    ctx.fillStyle = i === 0 ? c.red : c.ink; text(ctx, nums[i], 0, 0, `${i === 0 ? 26 : 19}px Limelight`);
    ctx.restore();
  }
  ctx.fillStyle = c.redD; text(ctx, 'KIATWATTANA', cx, cy + r * .42, '13px "Josefin Sans"');
  // hanging gold stars on strings
  const strings = [[-235, 150], [-190, 230], [190, 210], [240, 130]];
  for (const [dx, len] of strings) {
    ctx.strokeStyle = mask ? MASK_PAPER : 'rgba(244,232,207,.7)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(cx + dx, 0); ctx.lineTo(cx + dx, len); ctx.stroke();
    ctx.fillStyle = gold(cx + dx - 20, len - 20, cx + dx + 20, len + 20); star(ctx, cx + dx, len + 16, 19); ctx.fill();
  }
}

/* ============ 3. PROPS: 2027 + champagne ============ */
export function drawProps(ctx, mode) {
  const { c, gold, mask } = pal(ctx, mode), W = PX, H = PH, cx = W / 2;
  // riser / stage step
  const ry = H * .775;
  ctx.fillStyle = c.redD; rr(ctx, cx - 250, ry, 500, H * .80 - ry, 8); ctx.fill();
  ctx.fillStyle = gold(cx - 250, 0, cx + 250, 0); ctx.fillRect(cx - 250, ry, 500, 7);
  ctx.fillStyle = gold(cx - 250, 0, cx + 250, 0); for (let i = 0; i < 11; i++) { star(ctx, cx - 225 + i * 45, ry + 18, 6); ctx.fill(); }
  // 2027 digits, chunky foil with red shadow
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.font = '118px Limelight';
  ctx.fillStyle = c.redDD; ctx.fillText('2027', cx + 6, ry + 8);
  ctx.fillStyle = c.cream; ctx.fillText('2027', cx + 3, ry + 4);
  ctx.fillStyle = gold(cx - 200, ry - 150, cx + 200, ry); ctx.fillText('2027', cx, ry);
  // champagne glasses left and right
  const glass = (x, tilt) => {
    ctx.save(); ctx.translate(x, H * .80); ctx.rotate(tilt);
    ctx.fillStyle = gold(-30, -200, 30, 0);
    ctx.beginPath(); ctx.ellipse(0, -4, 30, 7, 0, 0, 7); ctx.fill();           // foot
    ctx.fillRect(-3, -110, 6, 106);                                            // stem
    ctx.beginPath(); ctx.moveTo(-26, -215); ctx.lineTo(26, -215); ctx.lineTo(16, -118); ctx.quadraticCurveTo(0, -105, -16, -118); ctx.closePath(); ctx.fill();
    ctx.fillStyle = mask ? MASK_PAPER : '#f8e2a0';                             // bubbly wine
    ctx.beginPath(); ctx.moveTo(-21, -190); ctx.lineTo(21, -190); ctx.lineTo(13, -124); ctx.quadraticCurveTo(0, -114, -13, -124); ctx.closePath(); ctx.fill();
    ctx.fillStyle = mask ? MASK_PAPER : 'rgba(255,255,255,.85)';
    for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(-10 + (i * 7) % 20, -135 - i * 8, 2.2, 0, 7); ctx.fill(); }
    ctx.restore();
  };
  const cupcake = (x, tilt) => {
    ctx.save(); ctx.translate(x, H * .80); ctx.rotate(tilt); ctx.scale(1.35, 1.35);
    // pleated gold-foil wrapper
    ctx.fillStyle = gold(-40, -70, 40, 0); ctx.beginPath(); ctx.moveTo(-30, 0); ctx.lineTo(30, 0); ctx.lineTo(40, -66); ctx.lineTo(-40, -66); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = mask ? MASK_PAPER : 'rgba(120,70,20,.45)'; ctx.lineWidth = 2;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 9, -2); ctx.lineTo(i * 11.5, -64); ctx.stroke(); }
    // frosting swirl
    ctx.fillStyle = mask ? MASK_PAPER : '#fbf1dc';
    for (const [w, y] of [[48, -74], [38, -94], [26, -112], [13, -126]]) { ctx.beginPath(); ctx.ellipse(0, y, w, 15, 0, 0, 7); ctx.fill(); }
    if (!mask) { ctx.strokeStyle = 'rgba(201,172,122,.8)'; ctx.lineWidth = 2; for (const [w, y] of [[48, -74], [38, -94], [26, -112]]) { ctx.beginPath(); ctx.ellipse(0, y + 2, w - 3, 12, 0, .15, Math.PI - .15); ctx.stroke(); } }
    // sprinkles + cherry
    const sp = ['#c92127', '#d9a441', '#8f141a'];
    for (let i = 0; i < 14; i++) { ctx.fillStyle = mask ? MASK_PAPER : sp[i % 3]; ctx.save(); ctx.translate(-34 + (i * 29) % 68, -82 - ((i * 17) % 40)); ctx.rotate(i); ctx.fillRect(-4, -1.5, 8, 3); ctx.restore(); }
    ctx.fillStyle = c.red; ctx.beginPath(); ctx.arc(0, -144, 12, 0, 7); ctx.fill();
    if (!mask) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.beginPath(); ctx.arc(-4, -148, 3.5, 0, 7); ctx.fill(); ctx.strokeStyle = '#3a2418'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -155); ctx.quadraticCurveTo(6, -172, 16, -176); ctx.stroke(); }
    ctx.restore();
  };
  const flourSack = x => {
    ctx.save(); ctx.translate(x, H * .80);
    ctx.fillStyle = mask ? MASK_PAPER : '#f1e4c6';
    ctx.beginPath(); ctx.moveTo(-36, 0); ctx.quadraticCurveTo(-46, -52, -22, -92); ctx.lineTo(-30, -108); ctx.lineTo(-10, -98); ctx.lineTo(0, -112); ctx.lineTo(10, -98); ctx.lineTo(30, -108); ctx.lineTo(22, -92); ctx.quadraticCurveTo(46, -52, 36, 0); ctx.closePath(); ctx.fill();
    if (!mask) {
      ctx.strokeStyle = 'rgba(150,110,60,.35)'; ctx.lineWidth = 1.5; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * 10, -4); ctx.quadraticCurveTo(i * 13, -50, i * 6, -88); ctx.stroke(); }
      ctx.strokeStyle = '#c92127'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-22, -92); ctx.quadraticCurveTo(0, -86, 22, -92); ctx.stroke();
      ctx.fillStyle = '#c92127'; ctx.font = 'bold 15px "Josefin Sans"'; ctx.textAlign = 'center'; ctx.fillText('FLOUR', 0, -40);
      ctx.strokeStyle = '#b5862c'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -60); ctx.lineTo(0, -76); ctx.stroke();
      ctx.fillStyle = '#b5862c'; for (let j = 0; j < 3; j++) for (const sd of [-1, 1]) { ctx.beginPath(); ctx.ellipse(sd * 3.5, -64 - j * 5, 2.2, 4, sd * .5, 0, 7); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,.9)'; for (const [px, py, pr] of [[38, -4, 9], [50, -2, 6], [28, -2, 6], [44, -10, 5]]) { ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill(); }
    }
    ctx.restore();
  };
  const eggBowl = x => {
    ctx.save(); ctx.translate(x, H * .80);
    // whisk leaning out of the bowl
    whisk(ctx, -6, -112, .62, -.5, gold, mask);
    // eggs peeking over the rim
    for (const [ex, ey, a, col] of [[-18, -52, -.3, '#e9c79a'], [6, -58, .1, '#f6ead6'], [26, -50, .45, '#dcae7a']]) { ctx.fillStyle = mask ? MASK_PAPER : col; ctx.beginPath(); ctx.ellipse(ex, ey, 14, 19, a, 0, 7); ctx.fill(); if (!mask) { ctx.strokeStyle = 'rgba(120,80,40,.35)'; ctx.lineWidth = 1.5; ctx.stroke(); } }
    if (!mask) { ctx.fillStyle = 'rgba(255,255,255,.7)'; ctx.beginPath(); ctx.ellipse(1, -66, 3, 6, .1, 0, 7); ctx.fill(); }
    // cream bowl with a red stripe
    ctx.fillStyle = mask ? MASK_PAPER : '#fbf3e4'; ctx.beginPath(); ctx.moveTo(-46, -42); ctx.lineTo(46, -42); ctx.quadraticCurveTo(44, -4, 0, -2); ctx.quadraticCurveTo(-44, -4, -46, -42); ctx.fill();
    ctx.fillStyle = gold(-40, 0, 40, 0); ctx.beginPath(); ctx.ellipse(0, -42, 46, 6, 0, 0, 7); ctx.fill(); rr(ctx, -16, -4, 32, 5, 2); ctx.fill();
    if (!mask) { ctx.strokeStyle = '#c92127'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(-42, -28); ctx.quadraticCurveTo(0, -20, 42, -28); ctx.stroke(); }
    ctx.restore();
  };
  if (BAKERY) { flourSack(cx - 225); eggBowl(cx + 222); cupcake(cx - 335, .1); cupcake(cx + 335, -.1); } else { glass(cx - 330, .18); glass(cx + 330, -.18); }
  // little sparkles where the glasses meet the sky
  ctx.fillStyle = gold(0, 0, W, H);
  for (const [x, y, s] of [[cx - 300, H * .40, 14], [cx + 300, H * .42, 12], [cx - 380, H * .5, 8], [cx + 385, H * .52, 9]]) { sparkle(ctx, x, y, s); ctx.fill(); }
}

/* ============ 4. CURTAINS ============ */
export function drawCurtains(ctx, mode) {
  const { c, gold, mask } = pal(ctx, mode), W = PX, H = PH;
  const drape = (x0, x1, flip) => {
    // swagged curtain gathered by a tie-back
    const tieY = H * .58;
    ctx.save();
    ctx.beginPath();
    if (!flip) { ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.bezierCurveTo(x1 - 20, H * .3, x0 + 80, tieY - 40, x0 + 70, tieY); ctx.bezierCurveTo(x0 + 85, tieY + 60, x0 + 120, H * .78, x0 + 150, H * .82); ctx.lineTo(x0, H * .82); }
    else { ctx.moveTo(x1, 0); ctx.lineTo(x0, 0); ctx.bezierCurveTo(x0 + 20, H * .3, x1 - 80, tieY - 40, x1 - 70, tieY); ctx.bezierCurveTo(x1 - 85, tieY + 60, x1 - 120, H * .78, x1 - 150, H * .82); ctx.lineTo(x1, H * .82); }
    ctx.closePath(); ctx.clip();
    if (mask) { ctx.fillStyle = MASK_PAPER; ctx.fillRect(x0, 0, x1 - x0, H); }
    else {
      const g = ctx.createLinearGradient(x0, 0, x1, 0);
      for (let i = 0; i <= 10; i++) { g.addColorStop(i / 10, i % 2 ? '#e0353b' : '#8a1218'); }
      ctx.fillStyle = g; ctx.fillRect(x0, 0, x1 - x0, H);
      const sh = ctx.createLinearGradient(0, 0, 0, H); sh.addColorStop(0, 'rgba(0,0,0,.35)'); sh.addColorStop(.3, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.25)');
      ctx.fillStyle = sh; ctx.fillRect(x0, 0, x1 - x0, H);
    }
    ctx.restore();
    // gold tie-back + tassel
    const tx = flip ? x1 - 70 : x0 + 70;
    ctx.fillStyle = gold(tx - 30, tieY - 10, tx + 30, tieY + 10);
    ctx.beginPath(); ctx.ellipse(tx, tieY, 34, 11, flip ? .3 : -.3, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(tx + (flip ? -26 : 26), tieY + 10, 9, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.moveTo(tx + (flip ? -34 : 18), tieY + 16); ctx.lineTo(tx + (flip ? -18 : 34), tieY + 16); ctx.lineTo(tx + (flip ? -20 : 32), tieY + 56); ctx.lineTo(tx + (flip ? -32 : 20), tieY + 56); ctx.closePath(); ctx.fill();
  };
  drape(WIN.x0 - 70, WIN.x0 + 118, false);
  drape(WIN.x1 - 118, WIN.x1 + 70, true);
  // valance with scallops + fringe
  const vy = WIN.top + 8, vh = 50, n = 9, x0 = WIN.x0 - 70, x1 = WIN.x1 + 70, sw = (x1 - x0) / n;
  ctx.fillStyle = mask ? MASK_PAPER : '#b3191f';
  ctx.beginPath(); ctx.moveTo(x0, 0); ctx.lineTo(x1, 0); ctx.lineTo(x1, vy + vh * .6);
  for (let i = n - 1; i >= 0; i--) ctx.quadraticCurveTo(x0 + (i + .5) * sw, vy + vh * 1.35, x0 + i * sw, vy + vh * .6);
  ctx.closePath(); ctx.fill();
  if (!mask) { const g = ctx.createLinearGradient(0, 0, 0, vy + vh); g.addColorStop(0, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(255,255,255,.08)'); ctx.fillStyle = g; ctx.fill(); }
  ctx.strokeStyle = gold(x0, 0, x1, 0); ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(x1, vy + vh * .6);
  for (let i = n - 1; i >= 0; i--) ctx.quadraticCurveTo(x0 + (i + .5) * sw, vy + vh * 1.35, x0 + i * sw, vy + vh * .6);
  ctx.stroke();
  ctx.fillStyle = gold(x0, 0, x1, 0);
  for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(x0 + (i + .5) * sw, vy + vh * .98 + 8, 7, 0, 7); ctx.fill(); }
}

/* ============ 5. FRONT FRAME (cover) ============ */
// returns bulb positions in canvas px
export function drawFrame(ctx, mode) {
  const { c, gold, mask } = pal(ctx, mode), W = PX, H = PH;
  rr(ctx, 0, 0, W, H, 16); ctx.fillStyle = c.red; ctx.fill();
  if (!mask) { // subtle deco pattern printed into the red
    ctx.save(); ctx.clip(); ctx.strokeStyle = 'rgba(90,8,14,.35)'; ctx.lineWidth = 2;
    for (let x = -H; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x + H, 0); ctx.stroke(); }
    const v = ctx.createRadialGradient(W / 2, H / 2, H * .2, W / 2, H / 2, W * .7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,0,4,.45)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // double gold border
  ctx.strokeStyle = gold(0, 0, W, H); ctx.lineWidth = 6; rr(ctx, 16, 16, W - 32, H - 32, 10); ctx.stroke();
  ctx.lineWidth = 2; rr(ctx, 28, 28, W - 56, H - 56, 6); ctx.stroke();
  // corner stars
  ctx.fillStyle = gold(0, 0, W, H);
  for (const [x, y] of [[44, 44], [W - 44, 44], [44, H - 44], [W - 44, H - 44]]) { star(ctx, x, y, 11); ctx.fill(); }
  // deco fans in the top corners
  const fan = (x, y, a0, a1) => {
    ctx.strokeStyle = gold(x - 80, y - 80, x + 80, y + 80); ctx.lineWidth = 3;
    for (const rad of [78, 58]) { ctx.beginPath(); ctx.arc(x, y, rad, a0, a1); ctx.stroke(); }
    ctx.lineWidth = 2;
    for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * 78, y + Math.sin(a) * 78); ctx.stroke(); }
  };
  fan(46, 46, 0, Math.PI / 2); fan(W - 46, 46, Math.PI / 2, Math.PI);
  // side column stars
  ctx.fillStyle = gold(0, 0, W, H);
  for (const [x, y, s] of [[92, 250, 16], [70, 330, 9], [104, 410, 12], [80, 480, 8], [W - 92, 250, 16], [W - 70, 330, 9], [W - 104, 410, 12], [W - 80, 480, 8]]) { star(ctx, x, y, s); ctx.fill(); }
  // window frame: thick gold + cream pinstripe
  ctx.strokeStyle = gold(WIN.x0, 0, WIN.x1, 0); ctx.lineWidth = 16; windowPath(ctx, -10); ctx.stroke();
  ctx.strokeStyle = c.creamL; ctx.lineWidth = 2; windowPath(ctx, -22); ctx.stroke();
  // bulbs path (outside the frame)
  const bulbs = [];
  { const { x0, x1, top, bottom, ry } = WIN, cx = (x0 + x1) / 2, off = 40, rx = (x1 - x0) / 2 + off, ryy = ry + off;
    // one line of bulbs in order, evenly spaced: up the left side, over the arch, down the right (the light wave follows it)
    const path = [[x0 - off, bottom - 10]];
    for (let i = 0; i <= 200; i++) { const a = Math.PI + i * Math.PI / 200; path.push([cx + Math.cos(a) * rx, top + ry + Math.sin(a) * ryy]); }
    path.push([x1 + off, bottom - 10]);
    const seg = path.slice(1).map(([x, y], i) => Math.hypot(x - path[i][0], y - path[i][1])), len = seg.reduce((p, q) => p + q, 0), n = Math.round(len / 36);
    for (let k = 0, i = 0, done = 0; k <= n; k++) {
      const d = len * k / n; while (i < seg.length - 1 && done + seg[i] < d) done += seg[i++];
      const f = Math.min(1, (d - done) / seg[i]), [ax, ay] = path[i], [bx, by] = path[i + 1];
      bulbs.push([ax + (bx - ax) * f, ay + (by - ay) * f]);
    }
  }
  ctx.fillStyle = mask ? MASK_PAPER : C.redDD;
  for (const [x, y] of bulbs) { ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.fill(); }
  ctx.fillStyle = gold(0, 0, W, H);
  for (const [x, y] of bulbs) { ctx.beginPath(); ctx.arc(x, y, 10, 0, 7); ctx.lineWidth = 2.5; ctx.strokeStyle = gold(x - 10, y, x + 10, y); ctx.stroke(); }
  // top plaque
  const pw = 330, ph = 40, px = W / 2 - pw / 2, py = 12;
  ctx.fillStyle = gold(px, 0, px + pw, 0); rr(ctx, px, py, pw, ph, 8); ctx.fill();
  ctx.fillStyle = c.creamL; rr(ctx, px + 5, py + 5, pw - 10, ph - 10, 5); ctx.fill();
  ctx.fillStyle = c.redD; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  spaced(ctx, 'KIATWATTANA PRESENTS', W / 2, py + ph / 2 + 2, '600 18px "Josefin Sans"', 4);
  // bottom headline
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = mask ? MASK_PAPER : C.redDD; text(ctx, 'HAPPY NEW YEAR', W / 2 + 4, H * .885 + 4, '74px Limelight', W - 140);
  ctx.fillStyle = gold(200, H * .8, W - 200, H * .9); text(ctx, 'HAPPY NEW YEAR', W / 2, H * .885, '74px Limelight', W - 140);
  // rule with stars + subtitle
  ctx.strokeStyle = gold(0, 0, W, 0); ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(150, H * .925); ctx.lineTo(W / 2 - 200, H * .925); ctx.moveTo(W / 2 + 200, H * .925); ctx.lineTo(W - 150, H * .925); ctx.stroke();
  ctx.fillStyle = c.creamL; ctx.textBaseline = 'middle';
  spaced(ctx, 'THE 2027 SPECTACULAR', W / 2, H * .926, '20px "Josefin Sans"', 6);
  // cut the window out
  ctx.save(); ctx.globalCompositeOperation = 'destination-out'; windowPath(ctx); ctx.fill(); ctx.restore();
  return bulbs;
}

/* ============ ticket stub ============ */
export const TICKET_PX = [420, 190];
export function drawTicket(ctx, mode) {
  const { c, gold, mask } = pal(ctx, mode), [W, H] = TICKET_PX;
  ctx.fillStyle = c.creamL; rr(ctx, 0, 0, W, H, 10); ctx.fill();
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  for (const y of [H / 2]) { ctx.beginPath(); ctx.arc(0, y, 16, 0, 7); ctx.arc(W, y, 16, 0, 7); ctx.fill(); }
  ctx.restore();
  ctx.strokeStyle = c.red; ctx.lineWidth = 3; rr(ctx, 14, 14, W - 28, H - 28, 6); ctx.stroke();
  ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(110, 20); ctx.lineTo(110, H - 20); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = c.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(64, H / 2); ctx.rotate(-Math.PI / 2); text(ctx, 'Nº 2027', 0, 0, '20px "Josefin Sans"'); ctx.restore();
  text(ctx, 'ADMIT ALL', 262, 62, '600 38px "Josefin Sans"');
  ctx.fillStyle = c.redD; text(ctx, 'GUESTS OF HONOUR', 262, 104, '17px "Josefin Sans"');
  ctx.fillStyle = gold(150, 0, 380, 0); ctx.fillRect(150, 124, 224, 3);
  ctx.fillStyle = c.ink; text(ctx, '31.12.2026 · MIDNIGHT', 262, 148, '16px "Josefin Sans"');
}

/* ============ base top: stage floor ============ */
export function drawFloor(ctx) {
  const W = ctx.canvas.width, H = ctx.canvas.height, r = rng(3);
  ctx.fillStyle = '#5c2416'; ctx.fillRect(0, 0, W, H);
  for (let y = 0; y < H; y += 32) {
    ctx.fillStyle = `hsl(14,${45 + r() * 10}%,${18 + r() * 6}%)`; ctx.fillRect(0, y, W, 30);
    ctx.fillStyle = 'rgba(0,0,0,.45)'; ctx.fillRect(0, y + 30, W, 2);
    for (let k = 0; k < 6; k++) { ctx.strokeStyle = 'rgba(255,200,150,.05)'; ctx.beginPath(); const yy = y + r() * 28; ctx.moveTo(0, yy); ctx.bezierCurveTo(W * .3, yy + 3, W * .6, yy - 3, W, yy + 1); ctx.stroke(); }
  }
  const g = ctx.createLinearGradient(0, 0, 0, 24); g.addColorStop(0, '#f7df93'); g.addColorStop(1, '#b98327');
  ctx.fillStyle = g; ctx.fillRect(0, H - 20, W, 20);
}

/* ============ wooden table ============ */
export function drawWood(ctx) {
  const W = ctx.canvas.width, H = ctx.canvas.height, r = rng(11), plank = H / 5;
  for (let p = 0; p < 5; p++) {
    const y0 = p * plank, hue = 22 + r() * 6, lig = 20 + r() * 6;
    ctx.fillStyle = `hsl(${hue},45%,${lig}%)`; ctx.fillRect(0, y0, W, plank);
    for (let k = 0; k < 60; k++) {
      const yy = y0 + r() * plank, amp = 2 + r() * 8, f = .002 + r() * .006, ph = r() * 9;
      ctx.strokeStyle = `hsla(${hue},40%,${lig + (r() < .5 ? -7 : 6)}%,${.25 + r() * .35})`; ctx.lineWidth = .6 + r() * 1.6;
      ctx.beginPath(); for (let x = 0; x <= W; x += 16) ctx.lineTo(x, yy + Math.sin(x * f + ph) * amp + Math.sin(x * f * 3.1) * amp * .3); ctx.stroke();
    }
    // a knot
    if (r() < .7) { const kx = r() * W, ky = y0 + plank * (.3 + r() * .4); for (let i = 8; i > 0; i--) { ctx.strokeStyle = `hsla(${hue},45%,${lig - 8 + i}%,.5)`; ctx.beginPath(); ctx.ellipse(kx, ky, i * 7, i * 2.4, 0, 0, 7); ctx.stroke(); } }
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(0, y0 + plank - 3, W, 3);
  }
}

/* ============ greeting note (two panels) ============ */
export const NOTE_PX = [1024, 380];
export function drawNoteA(ctx, mode) { // far panel: headline
  const { c, gold, mask } = pal(ctx, mode), [W, H] = NOTE_PX;
  ctx.fillStyle = c.creamL; ctx.fillRect(0, 0, W, H);
  if (!mask) { const r = rng(5); for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(120,80,40,${r() * .06})`; ctx.fillRect(r() * W, r() * H, 2, 2); } }
  ctx.strokeStyle = gold(0, 0, W, 0); ctx.lineWidth = 5; ctx.strokeRect(22, 22, W - 44, H - 22);
  ctx.lineWidth = 1.5; ctx.strokeRect(34, 34, W - 68, H - 34);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c.red; text(ctx, 'สวัสดีปีใหม่ 2570', W * .345, H * .42, '700 100px Sarabun', W * .57);
  ctx.fillStyle = c.redD; spaced(ctx, 'HAPPY NEW YEAR 2027', W * .345, H * .7, '600 30px "Josefin Sans"', 6);
}
export function drawNoteB(ctx, mode) { // near panel: thanks
  const { c, gold, mask } = pal(ctx, mode), [W, H] = NOTE_PX;
  ctx.fillStyle = c.creamL; ctx.fillRect(0, 0, W, H);
  if (!mask) { const r = rng(9); for (let i = 0; i < 2500; i++) { ctx.fillStyle = `rgba(120,80,40,${r() * .06})`; ctx.fillRect(r() * W, r() * H, 2, 2); } }
  ctx.strokeStyle = gold(0, 0, W, 0); ctx.lineWidth = 5; ctx.strokeRect(22, 0, W - 44, H - 22);
  ctx.lineWidth = 1.5; ctx.strokeRect(34, 0, W - 68, H - 34);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c.ink; text(ctx, 'ขอบคุณที่อุดหนุนกันมาตลอดปี', W / 2, H * .30, '68px Sarabun', W - 110);
  text(ctx, 'ขอให้ร่ำรวย สุขภาพแข็งแรง', W / 2, H * .53, '600 68px Sarabun', W - 120);
  ctx.fillStyle = c.redD; text(ctx, '— หจก. เกียรติวัฒนานครสวรรค์ —', W / 2, H * .77, '600 40px Sarabun', W - 160);
}

/* back of the folded note: what you see while it is closed or standing up */
export function drawNoteBack(ctx, mode) {
  const { c, gold } = pal(ctx, mode), [W, H] = NOTE_PX;
  ctx.fillStyle = c.red; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = gold(0, 0, W, 0); ctx.lineWidth = 5; ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.lineWidth = 1.5; ctx.strokeRect(34, 34, W - 68, H - 68);
  ctx.fillStyle = gold(0, 0, W, H);
  for (const [x, y] of [[60, 60], [W - 60, 60], [60, H - 60], [W - 60, H - 60]]) { star(ctx, x, y, 12); ctx.fill(); }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = gold(W / 2 - 300, 0, W / 2 + 300, 0); spaced(ctx, 'A NOTE FOR YOU', W / 2, H * .42, '54px Limelight', 10);
  ctx.fillStyle = c.creamL; text(ctx, 'จดหมายถึงคุณ', W / 2, H * .66, '600 42px Sarabun');
}
