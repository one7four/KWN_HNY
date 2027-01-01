// Paper art for the bakery-street pop-up. Every piece is one flat sheet that stands up when the lid opens.
// Each is drawn three times on a 2D canvas:
//   'color' → the printed art
//   'mask'  → material map: blue = metal (gold foil), green = roughness
//   'glow'  → what shines by itself (windows, lamps, the sign lettering); everything else is painted black
export const U = 340; // canvas pixels per world unit

const PAPER = 'rgb(0,225,0)', FOIL = 'rgb(0,70,255)';
function brush(ctx, mode) {
  const flat = mode === 'mask' ? PAPER : mode === 'glow' ? '#000' : null;
  return {
    glow: mode === 'glow',
    art: mode === 'color', // draw shading and other print-only details
    P: k => flat || k,
    lit: (k, glow = k) => (mode === 'mask' ? PAPER : mode === 'glow' ? glow : k),
    gold: (x0, y0, x1, y1, foil = true) => { // foil = false: printed gold, for lettering that must stay readable from any angle
      if (mode === 'mask') return foil ? FOIL : PAPER;
      if (mode === 'glow') return '#000';
      const g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, '#f7df93'); g.addColorStop(.35, '#d9a441'); g.addColorStop(.55, '#fbe7a6'); g.addColorStop(.8, '#b98327'); g.addColorStop(1, '#f1cf75');
      return g;
    },
  };
}

/* ---------- helpers ---------- */
const TAU = Math.PI * 2;
const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };
const disc = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const poly = (ctx, pts) => { ctx.beginPath(); pts.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); };
function star(ctx, x, y, r, points = 5, inner = .45) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / points, q = i % 2 ? r * inner : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  ctx.closePath();
}
const at = (ctx, x, y, a, s, fn) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s); fn(); ctx.restore(); };
function label(ctx, s, x, y, font, maxW) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font;
  let size = parseFloat(font.match(/([\d.]+)px/)[1]);
  while (maxW && ctx.measureText(s).width > maxW && size > 8) { size--; ctx.font = font.replace(/[\d.]+px/, size + 'px'); }
  ctx.fillText(s, x, y);
}
// a row of piped icing along the top of something, dripping down
function icing(ctx, x, y, w, drip, col, n = Math.max(3, Math.round(w / 22))) {
  ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - 4, y); ctx.quadraticCurveTo(x - 4, y - 9, x + 6, y - 9); ctx.lineTo(x + w - 6, y - 9); ctx.quadraticCurveTo(x + w + 4, y - 9, x + w + 4, y);
  const s = (w + 8) / n;
  for (let i = n; i > 0; i--) { const d = drip * (.65 + ((i * 37) % 5) * .12), x1 = x - 4 + s * i; ctx.bezierCurveTo(x1, y + d, x1 - s, y + d, x1 - s, y); }
  ctx.closePath(); ctx.fill();
}
function windows(ctx, b, x, y, cols, rows, w, h, gx, gy, r, on = .72, arch = false) {
  const tones = ['#ffd98a', '#ffc766', '#ffe6b0'];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const lit = r() < on, k = tones[(i * 3 + j) % 3];
    ctx.fillStyle = lit ? b.lit(k, k === '#ffe6b0' ? '#c99a55' : '#b8803a') : b.P('#2a1230');
    rr(ctx, x + i * (w + gx), y + j * (h + gy), w, h, arch ? [w / 2, w / 2, 1, 1] : 2); ctx.fill();
  }
}
// evening light over a finished sheet: plum shade from the top, warm street light from below, a dark line where it meets the floor
function dusk(ctx, b, W, H, top = .42, warm = .2) {
  if (!b.art) return;
  ctx.save(); ctx.globalCompositeOperation = 'source-atop';
  let g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, `rgba(38,10,58,${top})`); g.addColorStop(.75, `rgba(60,14,50,${top * .35})`); g.addColorStop(1, 'rgba(60,14,50,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  g = ctx.createLinearGradient(0, H * .55, 0, H); g.addColorStop(0, 'rgba(255,160,70,0)'); g.addColorStop(1, `rgba(255,160,70,${warm})`); ctx.fillStyle = g; ctx.fillRect(0, H * .55, W, H * .45);
  g = ctx.createLinearGradient(0, H - 26, 0, H); g.addColorStop(0, 'rgba(25,5,15,0)'); g.addColorStop(1, 'rgba(25,5,15,.6)'); ctx.fillStyle = g; ctx.fillRect(0, H - 26, W, 26);
  ctx.restore();
}
// printed fairy lights along a line: a small lit dot with a soft glow round it
function beads(ctx, b, pts, r = 3.2, cols = ['#ffd98a']) {
  pts.forEach(([x, y], i) => {
    const c = cols[i % cols.length];
    if (b.art || b.glow) { const g = ctx.createRadialGradient(x, y, 0, x, y, r * 3.2); g.addColorStop(0, b.glow ? 'rgba(200,120,50,.55)' : 'rgba(255,190,100,.45)'); g.addColorStop(1, 'rgba(200,120,50,0)'); ctx.save(); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = g; disc(ctx, x, y, r * 3.2); ctx.restore(); }
    ctx.fillStyle = b.lit(c, c); disc(ctx, x, y, r);
  });
}
const along = (x0, y0, x1, y1, n) => Array.from({ length: n + 1 }, (_, i) => [x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]);
// a tall window with a gold frame, glazing bars and light falling off towards the top
function litWindow(ctx, b, x, y, w, h, on = true, arch = true) {
  const r = arch ? [w / 2, w / 2, 1, 1] : 2;
  ctx.fillStyle = b.gold(x, y, x + w, y + h, false); rr(ctx, x - 2.5, y - 2.5, w + 5, h + 5, arch ? [w / 2 + 2, w / 2 + 2, 2, 2] : 3); ctx.fill();
  if (!on) ctx.fillStyle = b.P('#2a1230');
  else if (b.art || b.glow) { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, b.glow ? '#8a4f1e' : '#f0a24a'); g.addColorStop(1, b.glow ? '#dca050' : '#ffe9b4'); ctx.fillStyle = g; } else ctx.fillStyle = PAPER;
  rr(ctx, x, y, w, h, r); ctx.fill();
  ctx.fillStyle = b.P('#6b3015'); ctx.fillRect(x + w / 2 - .9, y, 1.8, h); ctx.fillRect(x, y + h * .55, w, 1.8);
}
function wheat(ctx, b, x, y, a, len, s = 1) { // one ear of wheat growing from (x,y)
  at(ctx, x, y, a, 1, () => {
    ctx.strokeStyle = b.gold(-8, 0, 8, 0); ctx.lineWidth = 4 * s; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.stroke();
    for (let i = 0; i < 6; i++) for (const k of [-1, 1]) at(ctx, k * 7 * s, -len + i * 11 * s, k * .5, s, () => {
      ctx.fillStyle = b.gold(-5, -10, 5, 10); ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 11, 0, 0, TAU); ctx.fill();
      if (b.art) { ctx.strokeStyle = 'rgba(110,60,15,.5)'; ctx.lineWidth = 1.2; ctx.stroke(); }
    });
    at(ctx, 0, -len - 10 * s, 0, s, () => { ctx.fillStyle = b.gold(-5, -10, 5, 10); ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 12, 0, 0, TAU); ctx.fill(); });
  });
}
function cherry(ctx, b, x, y, r) {
  ctx.strokeStyle = b.P('#5c8a35'); ctx.lineWidth = r * .28; ctx.beginPath(); ctx.moveTo(x, y - r * .7); ctx.quadraticCurveTo(x + r * .2, y - r * 1.8, x + r, y - r * 2.1); ctx.stroke();
  ctx.fillStyle = b.P('#c4141f'); disc(ctx, x, y, r);
  if (b.art) { ctx.fillStyle = 'rgba(255,255,255,.75)'; disc(ctx, x - r * .35, y - r * .35, r * .27); }
}
function strawberry(ctx, b, x, y, s, a = 0) {
  at(ctx, x, y, a, s, () => {
    ctx.fillStyle = b.P('#d42a33'); ctx.beginPath(); ctx.moveTo(0, 14); ctx.bezierCurveTo(-13, 6, -13, -9, -6, -10); ctx.quadraticCurveTo(0, -12, 6, -10); ctx.bezierCurveTo(13, -9, 13, 6, 0, 14); ctx.fill();
    ctx.fillStyle = b.P('#3f8a3a'); for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.ellipse(k * 5, -11, 5, 2.6, k * .6, 0, TAU); ctx.fill(); }
    if (b.art) { ctx.fillStyle = '#f7e08a'; for (const [u, v] of [[-5, 0], [0, -4], [5, 0], [-3, 6], [3, 6], [0, 2]]) { ctx.beginPath(); ctx.ellipse(u, v, .9, 1.5, 0, 0, TAU); ctx.fill(); } }
  });
}
function croissant(ctx, b, x, y, R, a, foil = false) {
  at(ctx, x, y, a, R / 38, () => {
    for (const [k, th] of [[-2, 11], [2, 11], [-1, 19], [1, 19], [0, 24]]) {
      const q = -Math.PI / 2 + k * .74;
      at(ctx, Math.cos(q) * 38, Math.sin(q) * 38, q, 1, () => {
        ctx.fillStyle = foil ? b.gold(-th, -th, th, th, false) : b.P('#d08a3c'); ctx.beginPath(); ctx.ellipse(0, 0, th, 20 - Math.abs(k) * 2, 0, 0, TAU); ctx.fill();
        if (b.art) { ctx.strokeStyle = 'rgba(120,60,10,.85)'; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = 'rgba(255,240,200,.7)'; ctx.beginPath(); ctx.ellipse(0, 0, th * .6, 6, 0, -2.4, -.7); ctx.stroke(); }
      });
    }
  });
}
function cupcake(ctx, b, x, y, s, cream = '#f2a0a8') { // (x,y) = middle of the base
  at(ctx, x, y, 0, s, () => {
    ctx.fillStyle = b.P('#c92127'); poly(ctx, [[-17, -26], [17, -26], [12, 0], [-12, 0]]); ctx.fill();
    if (b.art) { ctx.strokeStyle = 'rgba(255,230,190,.75)'; ctx.lineWidth = 2; for (const k of [-9, -3, 3, 9]) { ctx.beginPath(); ctx.moveTo(k * 1.2, -25); ctx.lineTo(k, -1); ctx.stroke(); } }
    ctx.fillStyle = b.P(cream);
    for (const [w, yy, h] of [[21, -29, 9], [15, -39, 8], [8, -48, 7]]) { ctx.beginPath(); ctx.ellipse(0, yy, w, h, 0, 0, TAU); ctx.fill(); if (b.art) { ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.ellipse(0, yy - 1, w * .72, h * .5, 0, 3.4, 5.6); ctx.stroke(); } }
    cherry(ctx, b, 0, -58, 5.5);
  });
}
function donut(ctx, b, x, y, r, glaze = '#f2a0a8', seed = 4) {
  ctx.fillStyle = b.P('#c98a48'); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.arc(x, y, r * .3, 0, TAU, true); ctx.fill();
  ctx.fillStyle = b.P(glaze); ctx.beginPath(); ctx.arc(x, y, r * .86, 0, TAU); ctx.arc(x, y, r * .4, 0, TAU, true); ctx.fill();
  const q = rng(seed), cols = ['#c92127', '#fff4d8', '#e9c46a', '#8fc7a0'];
  for (let i = 0; i < 16; i++) at(ctx, x + Math.cos(i * 2.4) * r * (.5 + q() * .26), y + Math.sin(i * 2.4) * r * (.5 + q() * .26), q() * 6, r / 40, () => { ctx.fillStyle = b.P(cols[i % 4]); rr(ctx, -4, -1.4, 8, 2.8, 1.4); ctx.fill(); });
}
function flourSack(ctx, b, x, y, w, h, name = 'แป้งเค้ก') { // (x,y) = top left of the sack body
  ctx.fillStyle = b.P('#eadcbd'); ctx.beginPath(); ctx.moveTo(x + 6, y + h); ctx.quadraticCurveTo(x - 7, y + h * .5, x + w * .14, y); ctx.lineTo(x + w * .04, y - 15); ctx.quadraticCurveTo(x + w * .5, y - 5, x + w * .96, y - 15); ctx.lineTo(x + w * .86, y); ctx.quadraticCurveTo(x + w + 7, y + h * .5, x + w - 6, y + h); ctx.closePath(); ctx.fill();
  if (b.art) { ctx.strokeStyle = 'rgba(130,95,50,.6)'; ctx.lineWidth = 2; ctx.stroke(); }
  ctx.strokeStyle = b.P('#c92127'); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + w * .13, y); ctx.quadraticCurveTo(x + w / 2, y + 7, x + w * .87, y); ctx.stroke();
  ctx.fillStyle = b.P('#c92127'); label(ctx, name, x + w / 2, y + h * .42, `700 ${Math.round(w * .24)}px Sarabun`, w * .8);
  if (b.art) wheat(ctx, { ...b, gold: () => '#b98327' }, x + w / 2, y + h * .95, 0, h * .24, .5);
}
function whiskShape(ctx, b, s) { // handle down, balloon up, origin at the bottom of the handle
  ctx.fillStyle = b.gold(-6, 0, 6, 0); rr(ctx, -5 * s, -50 * s, 10 * s, 50 * s, 5 * s); ctx.fill();
  ctx.strokeStyle = b.gold(-26, 0, 26, 0); ctx.lineWidth = 3.4 * s;
  for (const w of [27, 14, 0]) { ctx.beginPath(); ctx.moveTo(-3 * s, -48 * s); ctx.bezierCurveTo((-w - 6) * s, -78 * s, -w * s, -126 * s, 0, -130 * s); ctx.bezierCurveTo(w * s, -126 * s, (w + 6) * s, -78 * s, 3 * s, -48 * s); ctx.stroke(); }
}
function sprinkleBurst(ctx, b, x, y, r, cols, n = 20) { // a "firework" made of sugar strands and pearls
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU, q = i % 2 ? 1 : .74;
    ctx.strokeStyle = b.lit(cols[i % cols.length], cols[2] || '#5a2030'); ctx.lineWidth = r * .075; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r * .3, y + Math.sin(a) * r * .3); ctx.lineTo(x + Math.cos(a) * r * q * .84, y + Math.sin(a) * r * q * .84); ctx.stroke();
    ctx.fillStyle = b.lit(cols[(i + 1) % 2], cols[2] || '#5a2030'); disc(ctx, x + Math.cos(a) * r * q, y + Math.sin(a) * r * q, r * .07);
  }
  ctx.lineCap = 'butt';
}

/* ============ lid, inside: the night sky ============ */
export function backdrop(ctx, mode, W, H) {
  const b = brush(ctx, mode), r = rng(21);
  if (b.art) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b1a4e'); g.addColorStop(.42, '#3a2272'); g.addColorStop(.74, '#6a2a72'); g.addColorStop(1, '#a03a58'); ctx.fillStyle = g; } else ctx.fillStyle = b.P('');
  ctx.fillRect(0, 0, W, H);
  if (b.glow) { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0a22'); g.addColorStop(.5, '#170f38'); g.addColorStop(1, '#2c1024'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); } // the sky keeps its blue under warm light
  if (b.art) { // icing-sugar snow
    for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(255,240,215,${.15 + r() * .6})`; disc(ctx, r() * W, r() * H * .72, .7 + r() * 1.7); }
  }
  for (const [x, y, s] of [[92, 60, 11], [300, 74, 9], [392, 300, 10], [560, 330, 12], [706, 300, 9], [800, 66, 10], [1010, 90, 9], [60, 300, 10], [1032, 300, 12], [250, 262, 8], [860, 278, 8]]) { ctx.fillStyle = b.gold(x - s, y - s, x + s, y + s); star(ctx, x, y, s, 4, .24); ctx.fill(); }
  // haze: the furthest rooftops, only just darker than the sky
  if (b.art) { let x = -20, i = 0; while (x < W) { const w = 60 + r() * 70, h = 250 + r() * 150; ctx.fillStyle = `rgba(34,12,58,${.5 + (i++ % 3) * .1})`; rr(ctx, x, H - h, w, h + 20, i % 2 ? [w / 2, w / 2, 0, 0] : [14, 14, 0, 0]); ctx.fill(); x += w * .82; } const g = ctx.createLinearGradient(0, H - 300, 0, H); g.addColorStop(0, 'rgba(255,130,80,0)'); g.addColorStop(1, 'rgba(255,130,80,.3)'); ctx.fillStyle = g; ctx.fillRect(0, H - 300, W, 300); }
  ctx.strokeStyle = b.gold(0, 0, W, 0); ctx.lineWidth = 9; ctx.strokeRect(4, 4, W - 8, H + 20);
}

/* ============ ornaments: raised a little off the sky, so they cast a shadow on it ============ */
export function ornaments(ctx, mode, W, H) {
  const b = brush(ctx, mode);
  const rays = (x, y, r0, r1, n) => { for (let i = 0; i < n; i++) { const a = i / n * TAU, q = i % 2 ? 1 : .8; ctx.strokeStyle = b.gold(x - r1, y - r1, x + r1, y + r1); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1 * q, y + Math.sin(a) * r1 * q); ctx.stroke(); ctx.fillStyle = b.lit('#ffe2a0', '#8a5f26'); disc(ctx, x + Math.cos(a) * r1 * q, y + Math.sin(a) * r1 * q, 4.4); } };
  // left: the croissant moon in a burst of rays; right: a burst of wheat
  rays(158, 146, 30, 98, 30); ctx.strokeStyle = b.gold(100, 90, 220, 210); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(158, 146, 58, 0, TAU); ctx.stroke(); croissant(ctx, b, 162, 168, 48, -.45, true);
  ctx.beginPath(); ctx.arc(930, 146, 50, 0, TAU); ctx.stroke();
  for (let i = 0; i < 14; i++) wheat(ctx, b, 930 + Math.sin(i / 14 * TAU) * 18, 146 - Math.cos(i / 14 * TAU) * 18, i / 14 * TAU, 64, .54);
  ctx.fillStyle = b.gold(910, 126, 950, 166); disc(ctx, 930, 146, 17); ctx.fillStyle = b.P('#8f141a'); disc(ctx, 930, 146, 9);
  sprinkleBurst(ctx, b, 330, 324, 46, ['#f58aa0', '#ffc9d0', '#7a2c40'], 24);
  sprinkleBurst(ctx, b, 742, 318, 42, ['#8fd0a8', '#d6f2da', '#2c5c44'], 24);
  for (const [x, y, q] of [[262, 262, 13], [828, 268, 12], [52, 300, 12], [1040, 282, 13]]) { ctx.fillStyle = b.gold(x - q, y - q, x + q, y + q); star(ctx, x, y, q, 4, .3); ctx.fill(); }
}

/* ============ far skyline: pantry jars, bottles, tins and loaves as night buildings ============ */
export function skyline(ctx, mode, W, H) {
  const b = brush(ctx, mode), r = rng(33); let x = -6, i = 0;
  const kinds = ['jar', 'bottle', 'loaf', 'tin', 'jar', 'bottle', 'loaf', 'jar', 'tin', 'bottle'];
  while (x < W) {
    const k = kinds[i % 10], h = H * (.5 + r() * .34), y = H - h, dark = ['#2a1a66', '#36206a', '#421f62'][i++ % 3];
    ctx.fillStyle = b.P(dark); ctx.strokeStyle = b.gold(x, y, x + 90, H); ctx.lineWidth = 3; let w;
    if (k === 'jar') { w = 84; rr(ctx, x, y, w, h + 9, [20, 20, 0, 0]); ctx.fill(); ctx.stroke(); rr(ctx, x + 8, y - 20, w - 16, 20, 4); ctx.fill(); ctx.stroke(); }
    else if (k === 'bottle') { w = 58; ctx.beginPath(); ctx.moveTo(x, H + 9); ctx.lineTo(x, y + 24); ctx.quadraticCurveTo(x, y, x + 20, y - 12); ctx.lineTo(x + 20, y - 44); ctx.lineTo(x + 38, y - 44); ctx.lineTo(x + 38, y - 12); ctx.quadraticCurveTo(x + w, y, x + w, y + 24); ctx.lineTo(x + w, H + 9); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = b.gold(x, 0, x + w, 0); rr(ctx, x + 16, y - 58, 26, 14, 3); ctx.fill(); }
    else if (k === 'loaf') { w = 112; ctx.beginPath(); ctx.moveTo(x, H + 9); ctx.lineTo(x, y + 34); ctx.bezierCurveTo(x - 10, y - 6, x + 30, y - 10, x + w / 2, y - 8); ctx.bezierCurveTo(x + w - 30, y - 10, x + w + 10, y - 6, x + w, y + 34); ctx.lineTo(x + w, H + 9); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    else { w = 72; ctx.beginPath(); ctx.moveTo(x, H + 9); ctx.lineTo(x, y); ctx.ellipse(x + w / 2, y, w / 2, 10, 0, Math.PI, TAU); ctx.lineTo(x + w, H + 9); ctx.closePath(); ctx.fill(); ctx.stroke(); for (const q of [26, 32]) { ctx.beginPath(); ctx.moveTo(x, y + q); ctx.lineTo(x + w, y + q); ctx.stroke(); } }
    windows(ctx, b, x + 12, y + 44, Math.floor((w - 12) / 15), Math.floor((h - 44) / 21), 8, 12, 7, 9, r, .62);
    x += w + 3;
  }
  dusk(ctx, b, W, H, .3, .16);
}

/* ============ lid, outside: the cover you tap ============ */
// A paper shadow box: a window cut in the red front sheet looks into the street at night. All sheets are drawn in the
// same coordinates, those of the whole cover (1088 × 748), and main.js stacks them with a gap between each.
export const COVER = { W: 1088, H: 748, L: 150, R: 938, top: 82, shoulder: 192, bottom: 560 };
const coverWindow = d => { // the window's outline with a loaf-shaped top; d > 0 makes it smaller, d < 0 larger
  const { W, L, R, top, shoulder, bottom } = COVER, c = W / 2, l = L + d, r = R - d, t = top + d, s = shoulder + d, b = bottom - d, q = Math.max(6, 28 - d);
  return `M${c} ${t} C${c + 118 - d * .5} ${t} ${c + 172 - d} ${t + 8} ${c + 226 - d} ${s} L${r - q} ${s} Q${r} ${s} ${r} ${s + q} L${r} ${b - q} Q${r} ${b} ${r - q} ${b} L${l + q} ${b} Q${l} ${b} ${l} ${b - q} L${l} ${s + q} Q${l} ${s} ${l + q} ${s} L${c - 226 + d} ${s} C${c - 172 + d} ${t + 8} ${c - 118 + d * .5} ${t} ${c} ${t}Z`;
};
// Points spaced evenly along an SVG path made of absolute M, L, Q, C and Z. Worked out here because the browser's own
// getPointAtLength starts from the beginning for every point: on a slow phone that alone held the card up for seconds.
function alongPath(d, step) {
  const P = [], D = [0], add = (x, y) => { const q = P[P.length - 1]; if (q) D.push(D[D.length - 1] + Math.hypot(x - q[0], y - q[1])); P.push([x, y]); };
  for (const [, c, nums] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const n = (nums.match(/-?[\d.]+(?:e-?\d+)?/g) || []).map(Number), [x0, y0] = P[P.length - 1] || [];
    if (c === 'M' || c === 'L') add(n[0], n[1]);
    else if (c === 'Z') add(...P[0]);
    else for (let i = 1; i <= 64; i++) {
      const t = i / 64, u = 1 - t, k = c === 'Q' ? [u * u, 2 * u * t, t * t] : [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t], v = [x0, y0, ...n];
      add(k.reduce((a, q, m) => a + q * v[m * 2], 0), k.reduce((a, q, m) => a + q * v[m * 2 + 1], 0));
    }
  }
  const L = D[D.length - 1], n = Math.round(L / step); let j = 1;
  return Array.from({ length: n }, (_, i) => {
    const s = i / n * L; while (j < P.length - 1 && D[j] < s) j++;
    const k = (s - D[j - 1]) / (D[j] - D[j - 1] || 1), a = P[j - 1], b = P[j];
    return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
  });
}
function stamp(ctx, mode, draw, w, h, x, y, s, trim = 0) { // another sheet's art, made smaller, standing with the middle of its foot on (x,y)
  let c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s);
  const g = c.getContext('2d'); g.scale(s, s); const pts = draw(g, mode, w, h);
  if (trim) c = foilTrim(c, mode, trim);
  const x0 = x - w * s / 2, y0 = y - h * s; ctx.drawImage(c, x0, y0);
  return (pts || []).map(([u, v]) => [x0 + u * s, y0 + v * s]);
}
export function coverSky(ctx, mode) { // the bottom of the box
  const b = brush(ctx, mode), r = rng(47), { W, L, R, top, bottom } = COVER;
  const g = ctx.createLinearGradient(0, top, 0, bottom);
  for (const [k, c, l] of [[0, '#1b1a4e', '#0a0a22'], [.5, '#3a2272', '#170f38'], [1, '#a03a58', '#2c1024']]) g.addColorStop(k, b.glow ? l : c);
  ctx.fillStyle = b.art || b.glow ? g : PAPER; ctx.fillRect(0, 0, W, COVER.H);
  if (b.art) for (let i = 0; i < 150; i++) { ctx.fillStyle = `rgba(255,240,215,${.2 + r() * .6})`; disc(ctx, L + r() * (R - L), top + r() * 330, .8 + r() * 1.6); }
  for (const [x, y, q] of [[196, 330, 10], [262, 236, 8], [832, 238, 9], [900, 318, 8], [402, 214, 8], [700, 190, 8]]) { ctx.fillStyle = b.gold(x - q, y - q, x + q, y + q); star(ctx, x, y, q, 4, .26); ctx.fill(); }
}
export function coverFar(ctx, mode) { // pantry jars and loaves as far rooftops
  ctx.save(); ctx.translate(COVER.L - 40, COVER.bottom - 216); ctx.scale(.62, .62); skyline(ctx, mode, 1400, 415); ctx.restore();
}
export function coverStreet(ctx, mode) { // the same buildings that stand up inside
  const b = brush(ctx, mode), y = COVER.bottom + 14, lights = [];
  lights.push(...stamp(ctx, mode, cakeTower, 224, 469, 212, y, .5, 2));
  stamp(ctx, mode, wheelLegs, 292, 333, 836, y, .5); stamp(ctx, mode, wheel, 326, 326, 836, y - 84, .5);
  for (const [a, i] of [[-1.25, 0], [-.42, 3], [.42, 1], [1.25, 2]]) stamp(ctx, mode, (g, m, W, H) => gondola(g, m, W, H, i), 92, 102, 836 + Math.sin(a) * 76, y - 166 - Math.cos(a) * 76 + 43, .42);
  stamp(ctx, mode, shop, 286, 156, 822, y, .62, 2);
  ctx.fillStyle = b.P('#a8602c'); ctx.beginPath(); ctx.moveTo(280, y); ctx.lineTo(280, y - 96); ctx.bezierCurveTo(268, y - 146, 310, y - 146, 330, y - 142); ctx.bezierCurveTo(352, y - 146, 392, y - 146, 380, y - 96); ctx.lineTo(380, y); ctx.closePath(); ctx.fill(); ctx.strokeStyle = b.gold(270, y - 146, 390, y); ctx.lineWidth = 3; ctx.stroke();
  if (b.art) { ctx.strokeStyle = '#e8b878'; ctx.lineWidth = 5; ctx.lineCap = 'round'; for (const k of [304, 330, 356]) { ctx.beginPath(); ctx.moveTo(k - 7, y - 124); ctx.lineTo(k + 7, y - 134); ctx.stroke(); } }
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) litWindow(ctx, b, 296 + i * 26, y - 104 + j * 40, 15, 24, i + j !== 3);
  stamp(ctx, mode, tower, TOWER.w, TOWER.h, COVER.W / 2, y, .44, 2);
  const cx = COVER.W / 2, cy = y - (TOWER.h - TOWER.cy) * .44; // five to midnight
  ctx.lineCap = 'round'; for (const [a, l, w] of [[-.042, 17, 4.4], [-.524, 27, 3]]) { ctx.strokeStyle = b.P('#3b1d12'); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.sin(a) * l, cy - Math.cos(a) * l); ctx.stroke(); } ctx.lineCap = 'butt';
  ctx.fillStyle = b.P('#c92127'); disc(ctx, cx, cy, 3.4);
  beads(ctx, b, lights, 2.4);
}
export function coverIcing(ctx, mode) { // icing runs down from the top of the window
  const b = brush(ctx, mode), cream = b.P('#f0dfbd'), { L, R } = COVER;
  ctx.fillStyle = cream; ctx.fill(new Path2D(coverWindow(-30)));
  ctx.globalCompositeOperation = 'destination-out'; ctx.fill(new Path2D(coverWindow(11))); ctx.globalCompositeOperation = 'source-over';
  const edge = alongPath(coverWindow(6), 2).filter(([x, y]) => y < COVER.shoulder + 9), len = [20, 34, 15, 27, 42, 18, 30, 13, 36, 22];
  for (let x = L + 30, i = 0; x < R - 20; x += 29.2, i++) {
    if (Math.abs(Math.abs(x - COVER.W / 2) - 205) < 30) continue; // too steep here for a drip
    const y = edge.reduce((m, p) => (Math.abs(p[0] - x) < Math.abs(m[0] - x) ? p : m))[1], l = len[i % 10] * (Math.abs(x - COVER.W / 2) < 215 ? .55 : 1);
    ctx.fillStyle = cream; rr(ctx, x - 11, y - 8, 22, 18 + l, 11); ctx.fill();
    ctx.beginPath(); ctx.moveTo(x - 18, y - 4); ctx.lineTo(x + 18, y - 4); ctx.quadraticCurveTo(x + 10, y + 6, x + 10, y + 14); ctx.lineTo(x - 10, y + 14); ctx.quadraticCurveTo(x - 10, y + 6, x - 18, y - 4); ctx.fill();
    if (b.art) { ctx.strokeStyle = 'rgba(255,252,240,.8)'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 5, y + 3); ctx.lineTo(x - 5, y + l * .6); ctx.stroke(); ctx.lineCap = 'butt'; }
  }
}
export function coverFront(ctx, mode) { // the red sheet with the window cut out
  const b = brush(ctx, mode), { W, H } = COVER, cx = W / 2;
  ctx.fillStyle = b.P('#b81d24'); ctx.fillRect(0, 0, W, H);
  if (b.art) { // quilted like the cake inside, darker towards the corners
    ctx.strokeStyle = 'rgba(255,150,120,.13)'; ctx.lineWidth = 1.8; for (let k = -H; k < W; k += 34) { ctx.beginPath(); ctx.moveTo(k, 0); ctx.lineTo(k + H, H); ctx.moveTo(k + H, 0); ctx.lineTo(k, H); ctx.stroke(); }
    const g = ctx.createRadialGradient(cx, H * .5, 200, cx, H / 2, W * .62); g.addColorStop(0, 'rgba(60,0,8,0)'); g.addColorStop(1, 'rgba(50,0,6,.5)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  ctx.strokeStyle = b.gold(0, 0, W, H); ctx.lineWidth = 9; ctx.strokeRect(17, 17, W - 34, H - 34); ctx.lineWidth = 2.5; ctx.strokeRect(30, 30, W - 60, H - 60);
  for (const k of [-1, 1]) { // an ear of wheat bends up each side of the window
    const P = [[330, 712], [452, 690], [474, 560], [470, 300]], q = (t, i) => { const u = 1 - t; return u * u * u * P[0][i] + 3 * u * u * t * P[1][i] + 3 * u * t * t * P[2][i] + t * t * t * P[3][i]; };
    ctx.strokeStyle = b.gold(cx + k * 330, 700, cx + k * 480, 300); ctx.lineWidth = 4; ctx.beginPath(); for (let t = 0; t <= 1.001; t += .05) ctx.lineTo(cx + k * q(t, 0), q(t, 1)); ctx.stroke();
    for (let i = 2; i <= 21; i++) { const t = i / 21, x = cx + k * q(t, 0), y = q(t, 1), a = Math.atan2(k * (q(t, 0) - q(t - .02, 0)), -(q(t, 1) - q(t - .02, 1))), z = 1.5 - .55 * t;
      for (const m of i === 21 ? [0] : [-1, 1]) at(ctx, x, y, a + m * .55, z, () => { ctx.fillStyle = b.gold(-6, -18, 6, 2); ctx.beginPath(); ctx.ellipse(m * 3, -10, 4.6, 10.5, 0, 0, TAU); ctx.fill(); if (b.art) { ctx.strokeStyle = 'rgba(100,50,10,.55)'; ctx.lineWidth = 1; ctx.stroke(); } }); }
  }
  for (const k of [-1, 1]) sprinkleBurst(ctx, { ...b, lit: c => b.P(c) }, cx + k * 408, 112, 44, ['#e9c46a', '#f4e8cf'], 20);
  ctx.fillStyle = b.gold(0, 0, W, H); ctx.fill(new Path2D(coverWindow(-40))); ctx.fillStyle = b.P('#4a0c14'); ctx.fill(new Path2D(coverWindow(-35)));
  ctx.fillStyle = b.gold(W, 0, 0, H); ctx.fill(new Path2D(coverWindow(-7)));
  ctx.globalCompositeOperation = 'destination-out'; ctx.fill(new Path2D(coverWindow(0))); ctx.globalCompositeOperation = 'source-over';
  return b.art ? alongPath(coverWindow(-21), 33) : null; // where the bulbs go
}
export function coverTitle(ctx, mode) {
  const b = brush(ctx, mode), cx = COVER.W / 2; ctx.lineJoin = 'round';
  for (const [s, y, size] of [['Happy', 176, 84], ['New Year', 282, 114]]) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `${size}px Limelight`;
    ctx.strokeStyle = b.P('#9a5a18'); ctx.lineWidth = 9; ctx.strokeText(s, cx, y);
    const g = ctx.createLinearGradient(0, y - size * .4, 0, y + size * .4); g.addColorStop(0, b.glow ? '#5c4a2c' : '#fff0c4'); g.addColorStop(1, b.glow ? '#6a4416' : '#ffc862');
    ctx.fillStyle = b.art || b.glow ? g : PAPER; ctx.fillText(s, cx, y);
  }
}
export function coverRibbon(ctx, mode) { // the year as iced cookies, standing on a ribbon with the shop's name
  const b = brush(ctx, mode), cx = COVER.W / 2, y = 594, h = 92, w = 336;
  for (const k of [-1, 1]) { ctx.fillStyle = b.P('#c9ab78'); poly(ctx, [[cx + k * (w - 26), y + 16], [cx + k * (w + 50), y + 16], [cx + k * (w + 26), y + 16 + h / 2], [cx + k * (w + 50), y + 16 + h], [cx + k * (w - 26), y + 16 + h]]); ctx.fill(); ctx.fillStyle = b.P('#7d5a30'); poly(ctx, [[cx + k * w, y + h - 1], [cx + k * (w - 26), y + h - 1], [cx + k * (w - 26), y + h + 16]]); ctx.fill(); }
  ctx.fillStyle = b.P('#f0dfbd'); ctx.fillRect(cx - w, y, w * 2, h);
  ctx.fillStyle = b.gold(cx - w, 0, cx + w, 0); ctx.fillRect(cx - w, y + 6, w * 2, 3.5); ctx.fillRect(cx - w, y + h - 9.5, w * 2, 3.5);
  ctx.fillStyle = b.P('#8f141a'); label(ctx, 'หจก. เกียรติวัฒนานครสวรรค์', cx, y + h / 2 + 3, '700 56px Sarabun', w * 2 - 44);
  [...'2027'].forEach((ch, i) => { const dx = (i - 1.5) * 84; ctx.save(); ctx.translate(cx + dx, y + 8 + Math.abs(i - 1.5) * 3); ctx.rotate((i - 1.5) * .06); stamp(ctx, mode, (g, m, W, H) => digit(g, m, W, H, ch), 92, 112, 0, 0, 1, 3); ctx.restore(); });
}

/* ============ crest: a scored loaf rising like the sun, with a fan of wheat ============ */
export function crestRays(ctx, mode, W, H) { // the sheet behind: pointed gold blades with a light at each tip
  const b = brush(ctx, mode), cx = W / 2;
  for (let i = 0; i <= 14; i++) {
    const a = -1.42 + i * .203, L = (i % 2 ? .8 : .97) * (H - 12), w = i % 2 ? 9 : 15;
    at(ctx, cx, H, a, 1, () => {
      ctx.fillStyle = b.gold(-w, 0, w, 0); poly(ctx, [[-w * .45, 0], [-w, -L * .74], [0, -L], [w, -L * .74], [w * .45, 0]]); ctx.fill();
      if (b.art) { ctx.fillStyle = 'rgba(90,45,5,.42)'; poly(ctx, [[0, 0], [0, -L], [w, -L * .74], [w * .45, 0]]); ctx.fill(); }
      ctx.fillStyle = b.lit('#ffe2a0', '#a87a34'); disc(ctx, 0, -L * .7, 5);
    });
  }
}
export function crest(ctx, mode, W, H) {
  const b = brush(ctx, mode), cx = W / 2, y = H;
  for (let i = 0; i < 9; i++) wheat(ctx, b, cx, y, -1.34 + i * .335, H * .86 - Math.abs(i - 4) * 5, 1.02);
  const R = H * .42;
  ctx.fillStyle = b.P('#c47a35'); ctx.beginPath(); ctx.arc(cx, y + 6, R, 0, TAU); ctx.fill();
  if (b.art) { const g = ctx.createRadialGradient(cx - 20, y - R * .6, 4, cx, y, R); g.addColorStop(0, 'rgba(255,220,150,.85)'); g.addColorStop(.6, 'rgba(210,140,70,.2)'); g.addColorStop(1, 'rgba(90,40,10,.55)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, y + 6, R, 0, TAU); ctx.fill(); }
  beads(ctx, b, Array.from({ length: 11 }, (_, i) => { const a = -1.4 + i * .28; return [cx + Math.sin(a) * (R + 1), y + 6 - Math.cos(a) * (R + 1)]; }), 4);
  ctx.strokeStyle = b.P('#f6e3bd'); ctx.lineWidth = 7; ctx.lineCap = 'round'; for (const k of [-1, 0, 1]) { ctx.beginPath(); ctx.moveTo(cx + k * 34 - 9, y - R * (k ? .3 : .42)); ctx.quadraticCurveTo(cx + k * 34 + 8, y - R * .6, cx + k * 34 + 10, y - R * (k ? .66 : .84)); ctx.stroke(); } ctx.lineCap = 'butt';
}

/* ============ marquee sign ============ */
function signPath(ctx, W, H, d) { // a plaque whose top swells like a loaf
  const t = H * .27, l = d, r = W - d, bt = H - d;
  ctx.beginPath(); ctx.moveTo(l + 14, bt); ctx.quadraticCurveTo(l, bt, l, bt - 14); ctx.lineTo(l, t + d + 14); ctx.quadraticCurveTo(l, t + d, l + 14, t + d);
  ctx.lineTo(W * .27, t + d); ctx.bezierCurveTo(W * .31, d * .9, W * .4, d, W / 2, d); ctx.bezierCurveTo(W * .6, d, W * .69, d * .9, W * .73, t + d);
  ctx.lineTo(r - 14, t + d); ctx.quadraticCurveTo(r, t + d, r, t + d + 14); ctx.lineTo(r, bt - 14); ctx.quadraticCurveTo(r, bt, r - 14, bt); ctx.closePath();
}
export function sign(ctx, mode, W, H) {
  const b = brush(ctx, mode);
  ctx.fillStyle = b.gold(0, 0, W, H); signPath(ctx, W, H, 3); ctx.fill();
  ctx.fillStyle = b.P('#3a0d12'); signPath(ctx, W, H, 12); ctx.fill();
  if (b.art) { ctx.save(); signPath(ctx, W, H, 12); ctx.clip(); ctx.strokeStyle = 'rgba(233,150,90,.13)'; ctx.lineWidth = 7; for (let i = -16; i <= 16; i++) { ctx.beginPath(); ctx.moveTo(W / 2, H * .75); ctx.lineTo(W / 2 + i * 48, -40); ctx.stroke(); ctx.beginPath(); ctx.moveTo(W / 2, H * .75); ctx.lineTo(W / 2 + i * 48, H + 90); ctx.stroke(); } ctx.restore(); }
  ctx.strokeStyle = b.gold(0, 0, W, H); ctx.lineWidth = 2.5; signPath(ctx, W, H, 40); ctx.stroke();
  if (b.glow) { ctx.save(); signPath(ctx, W, H, 40); ctx.clip(); const g = ctx.createRadialGradient(W / 2, H * .6, 20, W / 2, H * .6, W * .42); g.addColorStop(0, '#6a2a10'); g.addColorStop(1, '#000'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore(); }
  for (const x of [82, W - 82]) { ctx.fillStyle = b.gold(x - 14, 60, x + 14, 90); star(ctx, x, H * .435, 13, 4, .25); ctx.fill(); }
  if (mode !== 'color') return null;
  // bulbs: evenly spaced along the border, in order, so a wave of light can run round it
  const NS = 'http://www.w3.org/2000/svg', path = document.createElementNS(NS, 'path'), d = 26, t = H * .27;
  path.setAttribute('d', `M${W / 2} ${d} C${W * .6} ${d} ${W * .69} ${d * .9} ${W * .73} ${t + d} L${W - d} ${t + d} L${W - d} ${H - d} L${d} ${H - d} L${d} ${t + d} L${W * .27} ${t + d} C${W * .31} ${d * .9} ${W * .4} ${d} ${W / 2} ${d}Z`);
  const L = path.getTotalLength(), n = Math.round(L / 34);
  return Array.from({ length: n }, (_, i) => { const p = path.getPointAtLength(i / n * L); return [p.x, p.y]; });
}

export function signText(ctx, mode, W, H) { // cut-out letters: gold edge, warm lit face
  const b = brush(ctx, mode); ctx.lineJoin = 'round';
  const word = (s, y, font, w, top, bottom, g0, g1) => {
    ctx.strokeStyle = b.P('#a8661c'); ctx.lineWidth = 8;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = font; let size = parseFloat(font); while (w && ctx.measureText(s).width > w) ctx.font = `${--size}px Limelight`;
    ctx.strokeText(s, W / 2, y);
    const g = ctx.createLinearGradient(0, y - size * .4, 0, y + size * .4); g.addColorStop(0, b.glow ? g0 : top); g.addColorStop(1, b.glow ? g1 : bottom);
    ctx.fillStyle = b.art || b.glow ? g : PAPER; ctx.fillText(s, W / 2, y);
  };
  word('Happy', H * .335, '58px Limelight', 0, '#fff0bd', '#ffc55e', '#8a6230', '#a8661e');
  word('NEW YEAR', H * .655, '92px Limelight', W - 118, '#fffaf0', '#ffd48a', '#8a744e', '#a86c2c');
}

/* ============ the street, behind the clock tower: milk carton, bread house, rolling pin, jam jar ============ */
export function street(ctx, mode, W, H) {
  const b = brush(ctx, mode), r = rng(8);
  // --- low roofs between the big ones
  ctx.fillStyle = b.P('#4a1a3c'); ctx.fillRect(0, H - 96, W, 96);
  windows(ctx, b, 12, H - 82, 44, 3, 12, 16, 12, 9, r, .55);
  // --- bread house (behind the clock tower, left)
  const loaf = (x, w, h, k) => { ctx.fillStyle = b.P(k); ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, H - h * .72); ctx.bezierCurveTo(x - 16, H - h * 1.02, x + w * .3, H - h * 1.04, x + w / 2, H - h); ctx.bezierCurveTo(x + w * .7, H - h * 1.04, x + w + 16, H - h * 1.02, x + w, H - h * .72); ctx.lineTo(x + w, H); ctx.closePath(); ctx.fill(); if (b.art) { ctx.strokeStyle = 'rgba(60,20,10,.6)'; ctx.lineWidth = 5; ctx.stroke(); } };
  loaf(322, 128, 236, '#a8602c');
  if (b.art) { ctx.strokeStyle = '#e8b878'; ctx.lineWidth = 7; ctx.lineCap = 'round'; for (const k of [352, 386, 420]) { ctx.beginPath(); ctx.moveTo(k - 9, H - 196); ctx.lineTo(k + 9, H - 214); ctx.stroke(); } ctx.lineCap = 'butt'; }
  windows(ctx, b, 342, H - 166, 3, 4, 20, 26, 14, 13, r, .85, true);
  // --- milk carton
  const mx = 236, mw = 78, mh = 268;
  ctx.fillStyle = b.P('#f0e4cc'); ctx.fillRect(mx, H - mh + 52, mw, mh); poly(ctx, [[mx, H - mh + 53], [mx + 13, H - mh + 12], [mx + mw - 13, H - mh + 12], [mx + mw, H - mh + 53]]); ctx.fill(); ctx.fillRect(mx + 10, H - mh - 6, mw - 20, 20);
  ctx.fillStyle = b.P('#c92127'); ctx.fillRect(mx, H - mh + 53, mw, 11); ctx.fillRect(mx, H - 72, mw, 8); label(ctx, 'นมสด', mx + mw / 2, H - mh + 88, '700 27px Sarabun', mw - 12);
  if (b.art) { ctx.fillStyle = 'rgba(80,30,40,.28)'; ctx.fillRect(mx + mw - 15, H - mh + 64, 15, mh); }
  windows(ctx, b, mx + 11, H - 152, 3, 2, 14, 20, 7, 12, r, .9);
  // --- right of the clock tower: rolling-pin chimney, jam jar, low shop (the wheel turns in front of these)
  ctx.fillStyle = b.P('#c8955a'); rr(ctx, 640, H - 246, 40, 250, 10); ctx.fill(); ctx.fillStyle = b.P('#9b6a37'); rr(ctx, 652, H - 282, 16, 42, 7); ctx.fill();
  windows(ctx, b, 650, H - 222, 1, 5, 20, 22, 0, 16, r, .9);
  ctx.fillStyle = b.P('#7a1c33'); rr(ctx, 690, H - 206, 92, 210, 18); ctx.fill(); ctx.fillStyle = b.gold(698, 0, 774, 0); rr(ctx, 698, H - 228, 76, 26, 5); ctx.fill();
  ctx.fillStyle = b.P('#f4e8cf'); rr(ctx, 700, H - 164, 72, 42, 5); ctx.fill(); ctx.fillStyle = b.P('#8f141a'); label(ctx, 'แยม', 736, H - 143, '700 25px Sarabun');
  windows(ctx, b, 703, H - 110, 3, 2, 15, 22, 11, 12, r, .9);
  beads(ctx, b, [...along(326, H - 176, 446, H - 176, 9), ...along(mx + 4, H - mh + 58, mx + mw - 4, H - mh + 58, 6), ...along(700, H - 200, 772, H - 200, 6)], 3);
  dusk(ctx, b, W, H, .5, .22);
}
export function cakeTower(ctx, mode, W, H) { // the tall one on the left: three floors, icing and lights on every ledge
  const b = brush(ctx, mode), white = '#fbf1dc', cx = W / 2, ledges = [];
  for (const [w, y0, h] of [[204, 0, 172], [156, 172, 126], [108, 298, 96]]) {
    const x = cx - w / 2, y = H - y0 - h;
    ctx.fillStyle = b.P(y0 === 172 ? '#a33a58' : '#8c2546'); rr(ctx, x, y, w, h + 6, [8, 8, 0, 0]); ctx.fill();
    if (b.art) { // round the tier off, with quilted icing lines and pearls
      ctx.save(); rr(ctx, x, y, w, h + 6, [8, 8, 0, 0]); ctx.clip(); ctx.strokeStyle = 'rgba(255,190,190,.2)'; ctx.lineWidth = 1.6; for (let k = -h; k < w; k += 22) { ctx.beginPath(); ctx.moveTo(x + k, y); ctx.lineTo(x + k + h, y + h); ctx.moveTo(x + k + h, y); ctx.lineTo(x + k, y + h); ctx.stroke(); }
      const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, 'rgba(40,0,30,.6)'); g.addColorStop(.35, 'rgba(255,190,170,.16)'); g.addColorStop(1, 'rgba(40,0,30,.62)'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h + 6); ctx.restore();
    }
    const n = Math.floor((w - 16) / 32), gap = (w - n * 18) / (n + 1), rows = Math.max(1, Math.floor((h - 44) / 44));
    for (let j = 0; j < rows; j++) for (let i = 0; i < n; i++) litWindow(ctx, b, x + gap + i * (18 + gap), y + 42 + j * 44, 18, 29, (i * 5 + j * 3) % 7 !== 2);
    icing(ctx, x, y + 6, w, 30, b.P(white));
    ctx.fillStyle = b.gold(x, 0, x + w, 0); rr(ctx, x - 5, y - 6, w + 10, 6, 3); ctx.fill();
    const m = Math.round(w / 15); for (let i = 0; i <= m; i++) { ctx.fillStyle = b.P(i % 2 ? '#f7c6c4' : '#fff6e4'); disc(ctx, x + i * (w / m), H - y0 - 3, 5); } // piped border at the foot
    ledges.push([x, x + w, y - 3]);
  }
  const y = H - 394; ctx.fillStyle = b.P(white); for (const [w, yy, h] of [[46, -4, 14], [32, -18, 13], [18, -31, 11]]) { ctx.beginPath(); ctx.ellipse(cx, y + yy, w, h, 0, 0, TAU); ctx.fill(); if (b.art) { ctx.strokeStyle = 'rgba(200,160,120,.6)'; ctx.lineWidth = 2; ctx.stroke(); } }
  strawberry(ctx, b, cx, y - 50, 1.25, Math.PI);
  dusk(ctx, b, W, H, .14, .16);
  return ledges.flatMap(([a, c, yy]) => along(a, yy, c, yy, Math.round((c - a) / 17)));
}
export function shop(ctx, mode, W, H) { // low shop with an awning, in front of the wheel's legs
  const b = brush(ctx, mode), y = 44;
  ctx.fillStyle = b.P('#5a1a34'); ctx.fillRect(8, y, W - 16, H - y);
  ctx.fillStyle = b.lit('#f7b65c', '#9a5e22'); rr(ctx, 20, y + 34, W - 100, H - y - 58, 4); ctx.fill(); // shop window with the day's bread
  if (b.art || b.glow) { const g = ctx.createLinearGradient(0, y + 34, 0, H - 24); g.addColorStop(0, 'rgba(120,40,10,.55)'); g.addColorStop(1, 'rgba(120,40,10,0)'); ctx.fillStyle = g; ctx.fillRect(20, y + 34, W - 100, H - y - 58); }
  ctx.fillStyle = b.P('#6b3015'); ctx.fillRect(20, y + 64, W - 100, 4);
  for (let i = 0; i < 6; i++) { const x = 38 + i * (W - 136) / 5; ctx.fillStyle = b.P(['#c47a35', '#e3a95c', '#a8602c'][i % 3]); ctx.beginPath(); ctx.ellipse(x, y + 58, 10, 7, 0, Math.PI, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(x, H - 25, 12, 10, 0, Math.PI, TAU); ctx.fill(); }
  ctx.strokeStyle = b.gold(0, 0, W, 0); ctx.lineWidth = 3; ctx.strokeRect(20, y + 34, W - 100, H - y - 58);
  ctx.fillStyle = b.P('#8f141a'); rr(ctx, W - 66, y + 34, 44, H, 4); ctx.fill(); ctx.stroke(); litWindow(ctx, b, W - 56, y + 46, 24, 34); ctx.fillStyle = b.gold(W - 34, 0, W - 26, 0); disc(ctx, W - 30, y + 98, 3);
  const n = 10, w = W / n; for (let i = 0; i < n; i++) { ctx.fillStyle = b.P(i % 2 ? '#f4e8cf' : '#b81d24'); ctx.beginPath(); ctx.moveTo(8 + i * (W - 16) / n, y - 14); ctx.lineTo(8 + (i + 1) * (W - 16) / n, y - 14); ctx.lineTo((i + 1) * w, y + 18); ctx.arc((i + .5) * w, y + 18, w / 2, 0, Math.PI); ctx.closePath(); ctx.fill(); }
  if (b.art) { const g = ctx.createLinearGradient(0, y - 14, 0, y + 30); g.addColorStop(0, 'rgba(40,0,20,.45)'); g.addColorStop(1, 'rgba(40,0,20,0)'); ctx.fillStyle = g; ctx.fillRect(0, y - 14, W, 46); }
  ctx.fillStyle = b.gold(0, 0, W, 0); rr(ctx, 2, y - 20, W - 4, 8, 4); ctx.fill();
  beads(ctx, b, along(10, y - 26, W - 10, y - 26, 14), 3.4);
  dusk(ctx, b, W, H, .2, .1);
}
export function fence(ctx, mode, W, H) { // low row in front of the houses: wafer pickets, gumdrops and little cypress trees made of rosemary
  const b = brush(ctx, mode), mid = W / 2;
  for (let x = 6; x < W - 12; x += 17) { if (Math.abs(x + 6 - mid) < 172) continue; ctx.fillStyle = b.P('#d9a55e'); rr(ctx, x, H - 50, 11, 52, [6, 6, 0, 0]); ctx.fill(); if (b.art) { ctx.strokeStyle = 'rgba(110,55,15,.55)'; ctx.lineWidth = 1.4; for (let y = H - 40; y < H; y += 9) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 11, y + 5); ctx.stroke(); } } }
  for (const [x0, x1] of [[2, mid - 172], [mid + 172, W - 2]]) { ctx.fillStyle = b.gold(x0, 0, x1, 0); rr(ctx, x0, H - 34, x1 - x0, 6, 3); ctx.fill(); beads(ctx, b, along(x0 + 8, H - 31, x1 - 8, H - 31, 12), 3.2, ['#ffd98a', '#ff9aa8', '#ffd98a', '#a8e0b8']); }
  for (const x of [40, 300, W - 330, W - 40]) { ctx.fillStyle = b.P('#2f5a3a'); for (const [w, y] of [[25, 0], [20, 26], [14, 50]]) { poly(ctx, [[x - w, H - 12 - y], [x, H - 58 - y], [x + w, H - 12 - y]]); ctx.fill(); } if (b.art) { ctx.fillStyle = 'rgba(255,250,235,.75)'; for (const [w, y] of [[25, 0], [20, 26], [14, 50]]) { poly(ctx, [[x - w * .45, H - 38 - y], [x, H - 58 - y], [x + w * .45, H - 38 - y]]); ctx.fill(); } } beads(ctx, b, [[x - 12, H - 20], [x + 8, H - 26], [x - 6, H - 48], [x + 9, H - 50], [x, H - 74]], 3, ['#ffd98a', '#ff9aa8']); ctx.fillStyle = b.gold(x - 7, 0, x + 7, 0); star(ctx, x, H - 109, 8); ctx.fill(); }
}

/* ============ clock tower: gingerbread, with a frosted cake for a clock ============ */
export const TOWER = { w: 292, h: 537, cx: 146, cy: 236, r: 80 };
export function tower(ctx, mode, W, H) {
  const b = brush(ctx, mode), { cx, cy, r } = TOWER, white = b.P('#fbf1dc'), ginger = b.P('#b8713a');
  const line = (w = 4) => { ctx.strokeStyle = white; ctx.lineWidth = w; };
  // shaft
  ctx.fillStyle = b.P('#a3602f'); ctx.fillRect(cx - 82, cy + 60, 164, H - cy - 60);
  if (b.art) { const g = ctx.createLinearGradient(cx - 82, 0, cx + 82, 0); g.addColorStop(0, 'rgba(60,20,5,.45)'); g.addColorStop(.3, 'rgba(255,210,150,.12)'); g.addColorStop(1, 'rgba(60,20,5,.45)'); ctx.fillStyle = g; ctx.fillRect(cx - 82, cy + 60, 164, H); }
  line(5); ctx.strokeRect(cx - 74, cy + 70, 148, H - cy - 60);
  for (const x of [-46, 46]) for (const y of [H - 150]) { { litWindow(ctx, b, cx + x - 15, y - 26, 30, 50); line(3); rr(ctx, cx + x - 20, y - 31, 40, 60, [20, 20, 3, 3]); ctx.stroke(); } }
  dusk(ctx, b, W, H, .5, .2);
  // head: a square of gingerbread behind the cake
  ctx.fillStyle = ginger; rr(ctx, cx - 116, cy - 108, 232, 222, 14); ctx.fill();
  if (b.art) { const q = rng(5); for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(${q() < .5 ? '80,35,10' : '255,215,160'},${q() * .25})`; disc(ctx, cx - 112 + q() * 224, cy - 104 + q() * 214, 1.6); } }
  line(4); rr(ctx, cx - 107, cy - 99, 214, 204, 10); ctx.stroke();
  for (const [x, y, k] of [[-92, -84, '#c92127'], [92, -84, '#8fc7a0'], [-92, 90, '#8fc7a0'], [92, 90, '#c92127']]) { ctx.fillStyle = b.P(k); disc(ctx, cx + x, cy + y, 9); if (b.art) { ctx.fillStyle = 'rgba(255,255,255,.6)'; disc(ctx, cx + x - 3, cy + y - 3, 2.6); } }
  // roof: strawberry glaze running over the edge
  ctx.fillStyle = b.P('#c92127'); poly(ctx, [[cx - 128, cy - 100], [cx - 30, cy - 192], [cx + 30, cy - 192], [cx + 128, cy - 100]]); ctx.fill();
  if (b.art) { ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 88, cy - 122); ctx.lineTo(cx - 30, cy - 176); ctx.stroke(); ctx.lineCap = 'butt'; const q = rng(12), cs = ['#fff4d8', '#e9c46a', '#f2a0a8']; for (let i = 0; i < 34; i++) { const y = cy - 186 + q() * 74, hw = 26 + (y - cy + 192) * .98; at(ctx, cx + (q() - .5) * 2 * hw, y, q() * 6, 1, () => { ctx.fillStyle = cs[i % 3]; rr(ctx, -5, -1.7, 10, 3.4, 1.7); ctx.fill(); }); } }
  icing(ctx, cx - 126, cy - 100, 252, 34, white, 11);
  ctx.fillStyle = white; for (const [w, y, h] of [[36, -196, 11], [25, -208, 10], [14, -219, 9]]) { ctx.beginPath(); ctx.ellipse(cx, cy + y, w, h, 0, 0, TAU); ctx.fill(); }
  if (cy > 230) cherry(ctx, b, cx - 2, cy - 226, 8);
  dusk(ctx, b, W, H * .72, .14, 0);
  // the cake clock
  ctx.fillStyle = b.P('#e5808a'); disc(ctx, cx, cy, r + 19);
  ctx.fillStyle = b.lit('#fffaf0', '#4a4030'); disc(ctx, cx, cy, r + 3);
  if (b.art) { ctx.strokeStyle = 'rgba(205,180,145,.4)'; ctx.lineWidth = 2; for (let i = 0; i < 7; i++) { ctx.beginPath(); ctx.arc(cx + (i % 3 - 1) * 3, cy, 16 + i * 9, .3 + i, 1.9 + i * 1.1); ctx.stroke(); } }
  for (let i = 0; i < 36; i++) { const a = i / 36 * TAU; ctx.fillStyle = b.P(i % 2 ? '#f7bfc4' : '#eb8f97'); disc(ctx, cx + Math.cos(a) * (r + 12), cy + Math.sin(a) * (r + 12), 7.6); if (b.art) { ctx.fillStyle = 'rgba(255,255,255,.5)'; disc(ctx, cx + Math.cos(a) * (r + 12) - 2, cy + Math.sin(a) * (r + 12) - 2, 2.2); } }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - Math.PI / 2; ctx.save(); ctx.translate(cx + Math.cos(a) * (r - 17), cy + Math.sin(a) * (r - 17)); ctx.fillStyle = b.P(i ? '#5a2412' : '#c92127'); if (i % 3 === 0) label(ctx, ['12', '3', '6', '9'][i / 3], 0, 1, '700 29px Sarabun'); else disc(ctx, 0, 0, 3.6); ctx.restore(); }
  return [...along(cx - 122, cy - 106, cx - 32, cy - 190, 7), ...along(cx + 32, cy - 190, cx + 122, cy - 106, 7), ...along(cx - 110, cy + 118, cx + 110, cy + 118, 13)]; // bulbs: roof edges and the ledge
}

/* ============ counter at the foot of the tower ============ */
export function counter(ctx, mode, W, H) {
  const b = brush(ctx, mode), top = 84;
  // on the counter: milk, a cake stand of cupcakes, a stack of cookies
  ctx.fillStyle = b.P('#f6efe0'); rr(ctx, 28, top - 56, 32, 60, 7); ctx.fill(); rr(ctx, 36, top - 74, 16, 22, 4); ctx.fill(); ctx.fillStyle = b.P('#c92127'); rr(ctx, 34, top - 80, 20, 10, 3); ctx.fill(); ctx.fillRect(28, top - 34, 32, 14);
  ctx.fillStyle = b.gold(90, 0, 216, 0); ctx.beginPath(); ctx.ellipse(153, top - 20, 66, 6, 0, 0, TAU); ctx.fill(); ctx.fillRect(148, top - 20, 10, 22); ctx.beginPath(); ctx.ellipse(153, top, 28, 5, 0, 0, TAU); ctx.fill();
  cupcake(ctx, b, 114, top - 23, .74); cupcake(ctx, b, 153, top - 23, .74, '#fbf1dc'); cupcake(ctx, b, 192, top - 23, .74);
  for (let i = 0; i < 5; i++) { ctx.fillStyle = b.P(i % 2 ? '#b8713a' : '#d9a35a'); rr(ctx, 236 + (i % 2) * 3, top - 11 - i * 11, 42, 10, 5); ctx.fill(); }
  // front
  ctx.fillStyle = b.P('#8a1420'); ctx.fillRect(6, top, W - 12, H - top);
  if (b.art) { ctx.fillStyle = 'rgba(40,0,10,.3)'; for (let x = 6; x < W; x += 40) ctx.fillRect(x, top, 20, H - top); }
  ctx.fillStyle = b.gold(0, 0, W, 0); rr(ctx, 0, top - 4, W, 11, 5); ctx.fill(); ctx.fillRect(6, H - 9, W - 12, 9);
  ctx.fillStyle = b.P('#fff1cf'); label(ctx, 'KIATWATTANA', W / 2, top + (H - top) / 2 + 2, '34px Limelight', W - 40);
}

/* ============ 2027 as iced cookies on sticks ============ */
export function digit(ctx, mode, W, H, ch) {
  const b = brush(ctx, mode); ctx.font = `${H * .82}px Limelight`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const y = H * .53;
  ctx.strokeStyle = b.P('#c98a48'); ctx.fillStyle = b.P('#c98a48'); ctx.lineWidth = 24; ctx.strokeText(ch, W / 2, y); ctx.fillText(ch, W / 2, y);
  ctx.strokeStyle = b.P('#fff4dc'); ctx.lineWidth = 13; ctx.strokeText(ch, W / 2, y);
  ctx.fillStyle = ctx.strokeStyle = b.P('#c92127'); ctx.lineWidth = 5; ctx.strokeText(ch, W / 2, y); ctx.fillText(ch, W / 2, y);
}

/* ============ two gingerbread bakers ============ */
export function baker(ctx, mode, W, H, kind) {
  const b = brush(ctx, mode), cx = W * .46, k = kind === 'whisk' ? 1 : -1;
  const dough = b.P('#bd7638'), white = b.P('#fff4dc'), limb = (x0, y0, x1, y1, w) => { ctx.strokeStyle = dough; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); ctx.lineCap = 'butt'; };
  ctx.save(); if (k < 0) { ctx.translate(W, 0); ctx.scale(-1, 1); }
  limb(cx - 14, 168, cx - 20, H - 18, 30); limb(cx + 14, 168, cx + 20, H - 18, 30);
  limb(cx - 20, 118, cx - 46, 148, 24); limb(cx + 20, 118, cx + 46, 92, 24);
  ctx.fillStyle = dough; rr(ctx, cx - 32, 96, 64, 92, 26); ctx.fill();
  ctx.fillStyle = b.P(kind === 'whisk' ? '#c92127' : '#f4e8cf'); rr(ctx, cx - 26, 122, 52, 58, [6, 6, 16, 16]); ctx.fill(); // apron
  ctx.fillStyle = b.P(kind === 'whisk' ? '#fff4dc' : '#c92127'); rr(ctx, cx - 13, 146, 26, 16, 3); ctx.fill();
  ctx.fillStyle = dough; disc(ctx, cx, 70, 36);
  ctx.strokeStyle = white; ctx.lineWidth = 3.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(cx, 72, 16, .35, Math.PI - .35); ctx.stroke();
  for (const [x0, y0, x1, y1] of [[cx - 30, H - 32, cx - 10, H - 28], [cx + 10, H - 28, cx + 30, H - 32], [cx - 48, 133, cx - 34, 150], [cx + 34, 86, cx + 48, 104]]) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.quadraticCurveTo((x0 + x1) / 2 + 2, (y0 + y1) / 2 - 5, x1, y1); ctx.stroke(); } ctx.lineCap = 'butt';
  ctx.fillStyle = b.P('#3a1408'); disc(ctx, cx - 12, 66, 4.4); disc(ctx, cx + 12, 66, 4.4);
  ctx.fillStyle = b.P('#e88a86'); disc(ctx, cx - 21, 77, 5); disc(ctx, cx + 21, 77, 5);
  // chef's hat
  ctx.fillStyle = b.P('#fffaf0'); disc(ctx, cx - 17, 24, 15); disc(ctx, cx + 17, 24, 15); disc(ctx, cx, 17, 17); rr(ctx, cx - 25, 24, 50, 22, 4); ctx.fill();
  ctx.fillStyle = b.P('#c92127'); ctx.fillRect(cx - 25, 38, 50, 7);
  if (kind === 'whisk') at(ctx, cx + 48, 96, .25, 1, () => whiskShape(ctx, b, .62)); else cupcake(ctx, b, cx + 50, 84, .82);
  ctx.restore();
}

/* ============ street lamp: a rolling-pin post with a whisk for a lantern ============ */
export function lamp(ctx, mode, W, H) {
  const b = brush(ctx, mode), cx = W / 2;
  ctx.fillStyle = b.P('#8a5a2e'); rr(ctx, cx - 5, 92, 10, H - 92, 5); ctx.fill(); ctx.fillStyle = b.P('#c8955a'); rr(ctx, cx - 10, 140, 20, H - 178, 9); ctx.fill();
  if (b.art) { ctx.fillStyle = 'rgba(255,240,210,.45)'; ctx.fillRect(cx - 6, 150, 4, H - 200); }
  ctx.fillStyle = b.gold(cx - 24, 0, cx + 24, 0); rr(ctx, cx - 24, H - 14, 48, 14, 5); ctx.fill(); rr(ctx, cx - 13, 84, 26, 13, 4); ctx.fill();
  ctx.fillStyle = b.lit('#ffe3a6', '#e0a458'); disc(ctx, cx, 48, 33);
  ctx.strokeStyle = b.gold(cx - 36, 0, cx + 36, 0); ctx.lineWidth = 3.5; for (const w of [36, 17]) { ctx.beginPath(); ctx.ellipse(cx, 48, w, 38, 0, 0, TAU); ctx.stroke(); }
  // holly of cherries
  cherry(ctx, b, cx - 8, 112, 7); cherry(ctx, b, cx + 9, 116, 7);
}

/* ============ front corners ============ */
function crate(ctx, b, x, y, w, h) {
  ctx.fillStyle = b.P('#7a4420'); ctx.fillRect(x, y, w, h);
  for (let i = 0; i < 3; i++) { ctx.fillStyle = b.P(['#a8693a', '#b57543', '#9e6233'][i]); rr(ctx, x, y + 3 + i * h / 3, w, h / 3 - 6, 3); ctx.fill(); }
  ctx.fillStyle = b.P('#8a5228'); ctx.fillRect(x + 4, y, 14, h); ctx.fillRect(x + w - 18, y, 14, h);
}
export function cornerL(ctx, mode, W, H) { // stand mixer on a crate of baguettes
  const b = brush(ctx, mode), y = H - 104;
  for (const [x, a] of [[34, -.16], [62, .02], [90, .12]]) at(ctx, x, y + 24, a, 1, () => { ctx.fillStyle = b.P('#d39a55'); rr(ctx, -12, -96, 24, 110, 12); ctx.fill(); if (b.art) { ctx.strokeStyle = '#f3d9a8'; ctx.lineWidth = 4; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-6, -78 + i * 22); ctx.lineTo(7, -86 + i * 22); ctx.stroke(); } } });
  crate(ctx, b, 4, y, W - 8, 104);
  // mixer
  const mx = 124, my = y; ctx.fillStyle = b.P('#c92127'); rr(ctx, mx - 6, my - 14, 80, 14, 6); ctx.fill(); rr(ctx, mx + 46, my - 74, 24, 66, 8); ctx.fill(); rr(ctx, mx - 12, my - 96, 86, 34, 17); ctx.fill();
  if (b.art) { ctx.fillStyle = 'rgba(255,255,255,.4)'; rr(ctx, mx - 2, my - 90, 56, 6, 3); ctx.fill(); }
  ctx.fillStyle = b.gold(mx - 12, 0, mx + 40, 0); ctx.beginPath(); ctx.moveTo(mx - 14, my - 48); ctx.lineTo(mx + 40, my - 48); ctx.quadraticCurveTo(mx + 36, my - 14, mx + 13, my - 14); ctx.quadraticCurveTo(mx - 10, my - 14, mx - 14, my - 48); ctx.fill(); ctx.fillRect(mx + 9, my - 64, 8, 18);
  ctx.fillStyle = b.P('#fff1cf'); label(ctx, 'อบสดใหม่', W / 2, y + 52, '700 30px Sarabun', W - 60);
}
export function cornerR(ctx, mode, W, H) { // flour sacks, eggs, a loaf
  const b = brush(ctx, mode), y = H - 78;
  flourSack(ctx, b, 84, H - 178, 104, 178, 'แป้ง'); 
  crate(ctx, b, 4, y, 116, 78);
  for (const [x, yy] of [[26, 0], [50, -3], [74, 0], [98, -2], [38, -20], [62, -22], [86, -20]]) { ctx.fillStyle = b.P(yy % 3 ? '#f2d3ad' : '#e8bd8f'); ctx.beginPath(); ctx.ellipse(x, y - 6 + yy, 13, 16, 0, 0, TAU); ctx.fill(); if (b.art) { ctx.fillStyle = 'rgba(255,255,255,.5)'; disc(ctx, x - 4, y - 12 + yy, 3); } }
  ctx.fillStyle = b.P('#7a4420'); ctx.fillRect(4, y, 116, 8);
}

/* ============ bakery wheel ============ */
export function wheel(ctx, mode, W, H) {
  const b = brush(ctx, mode), c = W / 2, R = W / 2 - 10;
  ctx.strokeStyle = b.gold(0, 0, W, H); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(c, c, R, 0, TAU); ctx.stroke(); ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(c, c, R - 26, 0, TAU); ctx.stroke();
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; ctx.strokeStyle = i % 2 ? b.P('#f4e8cf') : b.gold(0, 0, W, H); ctx.lineWidth = i % 2 ? 4 : 6; ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); ctx.stroke(); }
  donut(ctx, b, c, c, 42, '#e5808a');
}
export function wheelLegs(ctx, mode, W, H) {
  const b = brush(ctx, mode), c = W / 2; ctx.strokeStyle = b.gold(0, 0, W, 0); ctx.lineWidth = 12;
  for (const k of [-1, 1]) { ctx.beginPath(); ctx.moveTo(c, 8); ctx.lineTo(c + k * (W / 2 - 22), H - 8); ctx.stroke(); }
  ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(c - W * .27, H * .62); ctx.lineTo(c + W * .27, H * .62); ctx.stroke();
  ctx.fillStyle = b.P('#c92127'); rr(ctx, 4, H - 20, W - 8, 20, 5); ctx.fill(); ctx.fillStyle = b.gold(0, 0, W, 0); ctx.fillRect(4, H - 20, W - 8, 4);
}
export function gondola(ctx, mode, W, H, i) { // hangs from the top centre
  const b = brush(ctx, mode), c = W / 2; ctx.strokeStyle = b.gold(0, 0, W, 0); ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(c, 0); ctx.lineTo(c, 24); ctx.stroke();
  if (i === 0) cupcake(ctx, b, c, 92, 1.05); else if (i === 1) donut(ctx, b, c, 54, 32, '#fbe3b0', 9); else if (i === 2) croissant(ctx, b, c, 76, 34, 0); else {
    ctx.fillStyle = b.P('#c47a35'); ctx.beginPath(); ctx.moveTo(c - 28, 88); ctx.lineTo(c - 28, 48); ctx.bezierCurveTo(c - 42, 22, c + 42, 22, c + 28, 48); ctx.lineTo(c + 28, 88); ctx.closePath(); ctx.fill(); ctx.fillStyle = b.P('#f0d3a0'); ctx.beginPath(); ctx.moveTo(c - 21, 82); ctx.lineTo(c - 21, 50); ctx.bezierCurveTo(c - 32, 32, c + 32, 32, c + 21, 50); ctx.lineTo(c + 21, 82); ctx.closePath(); ctx.fill();
  }
}

/* ============ floor and the photo taped to the letter ============ */
export function floor(ctx) {
  const W = ctx.canvas.width, H = ctx.canvas.height, n = 16, s = W / n, r = rng(3);
  for (let y = 0; y * s < H; y++) for (let x = 0; x < n; x++) { const k = (x + y) % 2; ctx.fillStyle = k ? `hsl(12,58%,${15 + r() * 3}%)` : `hsl(40,58%,${82 + r() * 5}%)`; ctx.fillRect(x * s, y * s, s + 1, s + 1); }
  for (let y = 0; y * s < H; y++) for (let x = 0; x < n; x++) { ctx.fillStyle = 'rgba(255,255,255,.13)'; ctx.fillRect(x * s + 2, y * s + 2, s - 4, 2.5); ctx.fillStyle = 'rgba(30,5,5,.22)'; ctx.fillRect(x * s + 2, y * s + s - 4, s - 4, 2.5); } // bevelled tiles
  ctx.strokeStyle = 'rgba(200,145,60,.55)'; ctx.lineWidth = 1.6; for (let k = 1; k < n; k++) { ctx.beginPath(); ctx.moveTo(k * s, 0); ctx.lineTo(k * s, H); ctx.moveTo(0, k * s); ctx.lineTo(W, k * s); ctx.stroke(); } // gold joints
  for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(255,250,235,${r() * .4})`; disc(ctx, r() * W, r() * H, r() * 1.5); } // spilt flour
  ctx.strokeStyle = '#d9a441'; ctx.lineWidth = 16; ctx.strokeRect(8, 8, W - 16, H - 16);
}
export function photo(ctx, mode, W, H) { // the shop at night
  const b = brush(ctx, mode); ctx.fillStyle = b.P('#fffaf0'); ctx.fillRect(0, 0, W, H);
  const x0 = 14, y0 = 14, w = W - 28, h = H - 28;
  ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, w, h); ctx.clip();
  if (b.art) { const g = ctx.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, '#1d2350'); g.addColorStop(.6, '#70406a'); g.addColorStop(1, '#e89a6a'); ctx.fillStyle = g; } else ctx.fillStyle = b.P('');
  ctx.fillRect(x0, y0, w, h);
  if (b.art) { const q = rng(6); ctx.fillStyle = '#fff4dc'; for (let i = 0; i < 40; i++) disc(ctx, x0 + q() * w, y0 + q() * h * .6, .8 + q()); }
  ctx.fillStyle = b.P('#43264f'); ctx.beginPath(); ctx.moveTo(0, H * .7); ctx.quadraticCurveTo(W * .25, H * .42, W * .5, H * .66); ctx.quadraticCurveTo(W * .75, H * .44, W, H * .68); ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.fill();
  const sx = W / 2 - 74, sy = H * .4; ctx.fillStyle = b.P('#f0dfbd'); ctx.fillRect(sx, sy, 148, H); ctx.fillStyle = b.P('#8f141a'); ctx.fillRect(sx - 6, sy - 24, 160, 26); ctx.fillStyle = b.P('#fff1cf'); label(ctx, 'เกียรติวัฒนา', W / 2, sy - 11, '700 21px Sarabun', 140);
  for (let i = 0; i < 8; i++) { ctx.fillStyle = b.P(i % 2 ? '#fff4dc' : '#c92127'); ctx.beginPath(); ctx.moveTo(sx - 6 + i * 20, sy + 2); ctx.lineTo(sx + 14 + i * 20, sy + 2); ctx.lineTo(sx + 14 + i * 20, sy + 18); ctx.arc(sx + 4 + i * 20, sy + 18, 10, 0, Math.PI); ctx.fill(); }
  ctx.fillStyle = b.lit('#ffd98a', '#7a5a2a'); ctx.fillRect(sx + 10, sy + 40, 54, 46); ctx.fillRect(sx + 84, sy + 40, 54, 46); ctx.fillStyle = b.P('#b8713a'); for (const x of [22, 42, 96, 116]) { ctx.beginPath(); ctx.ellipse(sx + x + 4, sy + 78, 9, 6, 0, 0, TAU); ctx.fill(); }
  ctx.fillStyle = b.P('#2c1a30'); ctx.fillRect(0, H - 34, W, 34); ctx.restore();
}

/* ============ gold foil border: the sheet's own outline, grown a little and laid under the print ============ */
export function foilTrim(src, mode, w) {
  const copy = () => { const c = document.createElement('canvas'); c.width = src.width; c.height = src.height; return c; };
  const tint = copy(), t = tint.getContext('2d'); t.drawImage(src, 0, 0); t.globalCompositeOperation = 'source-in';
  t.fillStyle = brush(t, mode).gold(0, 0, src.width, src.height); t.fillRect(0, 0, src.width, src.height);
  const out = copy(), o = out.getContext('2d');
  for (let i = 0; i < 16; i++) o.drawImage(tint, Math.cos(i / 16 * TAU) * w, Math.sin(i / 16 * TAU) * w);
  o.drawImage(src, 0, 0); return out;
}
