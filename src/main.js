import './style.css';
document.documentElement.classList.add('js');
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import * as T from './textures.js';
import { MusicBox } from './music.js';
import { SHOP } from './shop.js';
import { startDeco } from './deco2d.js';
import { BAKERY, CAKE_STYLE } from './theme.js';

const $ = id => document.getElementById(id);
const clamp01 = x => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
const easeOut = x => 1 - Math.pow(1 - x, 3);
const easeIO = x => (x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const easeBack = x => { const c1 = .7, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const win = (t, a, d) => clamp01((t - a) / d);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- info section (HTML) ---------------- */
const isTodo = v => typeof v === 'string' && v.startsWith('[');
const clean = v => (isTodo(v) ? v.replace(/[\[\]]/g, '') : v);
function setText(el, v) { el.textContent = clean(v); if (isTodo(v)) el.classList.add('todo'); }
// words the browser must never split across lines (loanwords and compounds it gets wrong)
const NO_BREAK = ['ไว้วางใจ', 'เบเกอรี่', 'ทุกออเดอร์', 'ขนมอบ', 'ออกมา', 'ทุกถาด', 'วัตถุดิบ', 'กำลังใจ', 'ครอบครัว', 'สุขภาพแข็งแรง', 'สุขภาพ', 'แข็งแรง', 'รุ่งเรือง', 'ความสุข', 'ตลอดทั้งปี', 'เหมือนเดิม', 'นครสวรรค์', 'อุปกรณ์', 'แพ็กเกจจิ้ง', 'เกียรติวัฒนา', 'สำคัญ', 'ที่ราบรื่น', 'เติบโต', 'คัดสินค้าคุณภาพ', 'คุณภาพ', 'และดูแลคุณ', 'มาตลอดปี\u00a02569', 'ของร้านเสมอ'];
function fillInfo() {
  $('letterTo').textContent = SHOP.letterTo;
  $('signoff').innerHTML = SHOP.signoff.split('\n').map(x => `<span class="nw">${x.replace(/[<>&]/g, '')}</span>`).join('<br>');
  // letter: every grapheme gets its own span so the layout is fixed before the "writing" starts
  const seg = window.Intl?.Segmenter ? new Intl.Segmenter('th', { granularity: 'grapheme' }) : null;
  const split = t => (seg ? [...seg.segment(t)].map(x => x.segment) : [...t]);
  // Thai has no spaces between words. Safari cannot find the words once every letter is its own span, so it never
  // broke long phrases and they ran off the screen. Find the words here and put a <wbr> between them: every browser
  // then breaks at the same places, and never inside a word.
  const wseg = window.Intl?.Segmenter ? new Intl.Segmenter('th', { granularity: 'word' }) : null;
  const words = t => (wseg ? [...wseg.segment(t)].map(x => x.segment) : t ? [t] : []);
  const g = t => { const sp = document.createElement('span'); sp.className = 'g'; sp.textContent = t; return sp; };
  for (const para of SHOP.letter) {
    const p = document.createElement('p');
    para.split(' ').forEach((phrase, i) => {
      if (i) p.append(g(' '));
      const ph = document.createElement('span'); ph.className = 'ph'; 
      const addWord = t => {
        const w = document.createElement('span'); w.className = 'keep';
        for (const c of split(t)) w.append(g(c));
        if (ph.childNodes.length) ph.append(document.createElement('wbr'));
        ph.append(w);
      };
      let rest = phrase;
      while (rest) {
        const hit = NO_BREAK.map(w => [rest.indexOf(w), w]).filter(([k]) => k >= 0).sort((x, y) => x[0] - y[0])[0];
        const head = hit ? rest.slice(0, hit[0]) : rest;
        words(head).forEach(addWord);
        if (!hit) break;
        addWord(hit[1]); rest = rest.slice(hit[0] + hit[1].length);
      }
      p.append(ph);
    });
    $('letterText').append(p);
  }
  $('apology').textContent = SHOP.apology;
  for (const h of SHOP.holidays) {
    const li = document.createElement('li'); li.className = h.status;
    const [wd, ...rest] = h.day.split(' ');
    li.innerHTML = '<span class="wd"></span><span class="dt"></span><span class="lead" aria-hidden="true"></span><span class="st"></span>';
    li.querySelector('.wd').textContent = wd; li.querySelector('.dt').textContent = rest.join(' ');
    li.querySelector('.st').textContent = h.label; $('sched').append(li);
  }
  if (SHOP.holidayNote) setText($('schedNote'), SHOP.holidayNote); else $('schedNote').remove();
  // address: break only between its parts (never inside อำเภอเมือง…)
  if (isTodo(SHOP.address)) setText($('addr'), SHOP.address);
  else SHOP.address.split(' ').forEach((w, i) => { const sp = document.createElement('span'); sp.className = 'nw'; sp.textContent = w; $('addr').append(...(i ? [' ', sp] : [sp])); });
  $('hours').innerHTML = '<span></span><br>โทร <span></span>';
  const hs = $('hours').querySelectorAll('span'); setText(hs[0], SHOP.hours); setText(hs[1], SHOP.phone);
  const link = (el, url) => { el.href = clean(url); if (isTodo(url)) el.classList.add('todo'); };
  // no LINE link yet → the first button goes to the shop's Facebook page instead
  if (isTodo(SHOP.lineUrl) && SHOP.facebookUrl) {
    const b = $('lineBtn'); b.href = SHOP.facebookUrl;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21z"/></svg>Facebook';
  } else link($('lineBtn'), SHOP.lineUrl);
  link($('mapBtn'), SHOP.mapUrl);
  link($('callBtn'), 'tel:' + clean(SHOP.phone).replace(/[^0-9+]/g, ''));
  if (isTodo(SHOP.phone)) $('callBtn').classList.add('todo');
}

// typing rhythm: steady keys, short breath at spaces, longer pause between paragraphs
function writeLetter() {
  const letter = $('letter'), spans = [...letter.querySelectorAll('.ink .g')], sign = $('signoff');
  // the caret floats above the text (absolutely positioned) instead of sitting inside it:
  // an element inside the text adds a line-break chance, which made words jump between lines while typing
  const pen = document.createElement('span'); pen.className = 'pen'; pen.setAttribute('aria-hidden', 'true');
  const ink = $('letterText'); ink.append(pen);
  const placePen = sp => {
    const r = sp.getBoundingClientRect(), b = ink.getBoundingClientRect();
    pen.style.transform = `translate(${r.right - b.left + 1}px,${r.top - b.top + (r.height - 24) / 2}px)`;
  };
  let i = 0, timer = 0, done = false;
  const finish = () => {
    if (done) return; done = true; clearTimeout(timer);
    spans.forEach(sp => sp.classList.add('on')); pen.remove(); sign.classList.add('on'); $('seal').classList.add('on'); $('skipHint').hidden = true; letter.classList.remove('writing');
  };
  if (reduceMotion) return finish();
  letter.classList.add('writing');
  letter.addEventListener('click', finish);
  const step = () => {
    if (i >= spans.length) { pen.remove(); setTimeout(() => { done = true; $('skipHint').hidden = true; letter.classList.remove('writing'); requestAnimationFrame(() => requestAnimationFrame(() => sign.classList.add('on'))); }, 500); setTimeout(() => $('seal').classList.add('on'), 1400); return; }
    const sp = spans[i++]; sp.classList.add('on'); sp.closest('p').classList.add('started'); placePen(sp);
    const ch = sp.textContent, next = spans[i];
    let wait = 28 + Math.random() * 25;
    if (ch === ' ') wait = 175 + Math.random() * 105;
    if (next && next.closest('p') !== sp.closest('p')) wait = 600;
    timer = setTimeout(step, wait);
  };
  timer = setTimeout(step, 400);
}
fillInfo();
startDeco($('bg2d'));
// party popper on the holiday notice: the string is pulled, it snaps, a little confetti bursts out.
// Plays once when the notice scrolls in, and again whenever it is tapped.
function popPopper() {
  const btn = $('popper'), notice = $('notice');
  if (reduceMotion || btn.dataset.busy) return;
  btn.dataset.busy = 1; setTimeout(() => delete btn.dataset.busy, 1300);
  const tab = btn.querySelector('.tab'), str = btn.querySelector('.str'), cone = btn.querySelector('.cone');
  const pull = [{ transform: 'none' }, { transform: 'translate(5px,6px)', offset: .8 }, { transform: 'none' }];
  tab.animate(pull, { duration: 420, easing: 'ease-in' });
  str.animate([{ transform: 'none' }, { transform: 'scale(1.25)', offset: .8 }, { transform: 'none' }], { duration: 420, easing: 'ease-in' });
  cone.animate([{ transform: 'none' }, { transform: 'rotate(-4deg)', offset: .8 }, { transform: 'rotate(9deg) scale(1.08)', offset: .88 }, { transform: 'none' }], { duration: 900, easing: 'ease-out' });
  setTimeout(() => {
    window.__popSound?.();
    const b = btn.getBoundingClientRect(), n = notice.getBoundingClientRect();
    const ox = b.left - n.left + b.width * 22 / 64, oy = b.top - n.top + b.height * 20 / 64;
    const cols = ['#c92127', '#e9c46a', '#8f141a', '#d9a441'];
    for (let i = 0; i < 30; i++) {
      const p = document.createElement('i'); p.className = 'bit';
      p.style.cssText = `left:${ox}px;top:${oy}px;background:${cols[i % 4]};width:${5 + Math.random() * 5}px;height:${3 + Math.random() * 3}px`;
      notice.append(p);
      const a = (-145 + (Math.random() - .5) * 80) * Math.PI / 180, v = 50 + Math.random() * 90;
      const dx = Math.cos(a) * v, dy = Math.sin(a) * v, r = (Math.random() - .5) * 720;
      p.animate([
        { transform: 'translate(0,0) rotate(0)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${r / 2}deg)`, opacity: 1, offset: .35 },
        { transform: `translate(${dx * 1.25}px,${dy + 70}px) rotate(${r}deg)`, opacity: 0 },
      ], { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.35,1)' }).onfinish = () => p.remove();
    }
  }, 340);
}
$('popper').addEventListener('click', popPopper);

// the letter starts typing when it is on screen; the holiday rows appear once, in order
{
  const go = el => { el.classList.add('in'); if (el.id === 'letter') writeLetter(); if (el.id === 'notice') setTimeout(popPopper, 650); };
  const els = [$('letter'), $('notice')];
  if (reduceMotion || !('IntersectionObserver' in window)) els.forEach(go);
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); go(e.target); } }), { threshold: .25 });
    els.forEach(e => io.observe(e));
  }
}

// draw paper art only after the fonts are in (Thai + deco fonts)
await Promise.race([
  Promise.all(['400 20px Limelight', '700 20px Sarabun', '600 20px "Josefin Sans"', '400 20px Sarabun', '600 20px Sarabun', '400 20px "Josefin Sans"'].map(f => document.fonts.load(f, 'Aกข'))),
  new Promise(r => setTimeout(r, 5000)),
]).catch(() => {});

/* ---------------- renderer ---------------- */
const canvas = $('gl');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.body.classList.add('flat');
  $('stage').innerHTML = '<div class="flatmsg"><h1>Happy New Year 2027</h1><p>สวัสดีปีใหม่ 2570<br>จาก หจก. เกียรติวัฒนานครสวรรค์</p></div>';
  throw e;
}
const mobile = Math.min(innerWidth, innerHeight) < 600;
const DPR = Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2);
renderer.setPixelRatio(DPR);
// low-power mode for budget phones: chosen up front on very low memory (or ?low),
// otherwise switched on by the frame-rate check in frame() if the phone can't keep up
const FULL = new URLSearchParams(location.search).has('full'); // testing: never drop to low-power
let low = new URLSearchParams(location.search).has('low') || (navigator.deviceMemory || 8) <= 2;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x150d10);
scene.fog = new THREE.Fog(0x150d10, 12, 26);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
scene.environmentIntensity = .55;

const camera = new THREE.PerspectiveCamera(36, 1, .1, 80);

/* ---------------- lights ---------------- */
scene.add(new THREE.HemisphereLight(0xfff0dd, 0x2a1418, .55));
const key = new THREE.DirectionalLight(0xffe2b8, 1.9);
key.position.set(3.2, 7.5, 5.5); key.castShadow = true;
key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 4;
scene.add(key);
const stageLight = new THREE.SpotLight(0xffcf96, 0, 0, .5, .75, 1.3);
stageLight.position.set(0, 3.4, 3.2); stageLight.target.position.set(0, .9, -.6);
scene.add(stageLight, stageLight.target);
const glow = new THREE.PointLight(0xffb36b, 0, 4, 1.6); glow.position.set(0, 1.6, 1.25); scene.add(glow);

/* ---------------- textures ---------------- */
const maxAniso = renderer.capabilities.getMaxAnisotropy();
function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = Math.min(8, maxAniso);
  return t;
}
function paperPair(draw, w = T.PX, h = T.PH) {
  const a = T.makeCanvas(w, h), b = T.makeCanvas(w, h);
  const extra = draw(a.getContext('2d'), 'color'); draw(b.getContext('2d'), 'mask');
  return { map: canvasTex(a), mask: canvasTex(b, false), extra };
}
function paperMat({ map, mask }) {
  return new THREE.MeshStandardMaterial({ map, metalnessMap: mask, roughnessMap: mask, metalness: 1, roughness: 1, alphaTest: .5 });
}
function paperMesh(pair, w, h) {
  const g = new THREE.Group();
  const front = new THREE.Mesh(new THREE.PlaneGeometry(w, h), paperMat(pair));
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: pair.map, color: 0x6e5844, roughness: .9, alphaTest: .5, side: THREE.BackSide }));
  back.position.z = -.007;
  for (const m of [front, back]) { m.castShadow = true; m.receiveShadow = true; g.add(m); }
  g.userData.front = front;
  return g;
}

/* ---------------- table ---------------- */
{
  const c = T.makeCanvas(1024, 1024); T.drawWood(c.getContext('2d'));
  const tex = canvasTex(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map: tex, roughness: .62, metalness: 0 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
}

/* ---------------- card base ---------------- */
const LW = T.LAYER_W, LH = T.LAYER_H;
const BASE_T = .09, BX = LW / 2 + .06, BZ0 = -1.2, BZ1 = 1.0;
{
  const cols = [0xc9ac7a, 0xb21c23, 0xf1e2c4, 0xd4a648, 0xb21c23];
  const h = BASE_T / cols.length;
  cols.forEach((col, i) => {
    const inset = (i % 2) * .006;
    const m = new THREE.Mesh(new THREE.BoxGeometry(BX * 2 - inset * 2, h, BZ1 - BZ0 - inset * 2),
      new THREE.MeshStandardMaterial({ color: col, roughness: col === 0xd4a648 ? .35 : .85, metalness: col === 0xd4a648 ? 1 : 0 }));
    m.position.set(0, h * (i + .5), (BZ0 + BZ1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m);
  });
  const fc = T.makeCanvas(1024, 720); T.drawFloor(fc.getContext('2d'));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(BX * 2 - .04, BZ1 - BZ0 - .04), new THREE.MeshStandardMaterial({ map: canvasTex(fc), roughness: .55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, BASE_T + .0008, (BZ0 + BZ1) / 2); floor.receiveShadow = true; scene.add(floor);
}

/* ---------------- greeting note (slides out, unfolds) ---------------- */
const NW = 2.5, NH = NW * T.NOTE_PX[1] / T.NOTE_PX[0];
const note = new THREE.Group(); scene.add(note);
const NOTE_Z0 = -.4, NOTE_Z1 = 1.1;
let notePanelB;
{
  const A = paperPair(T.drawNoteA, ...T.NOTE_PX), B = paperPair(T.drawNoteB, ...T.NOTE_PX);
  const a = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), paperMat(A));
  a.rotation.x = -Math.PI / 2; a.position.set(0, .003, NH / 2); a.receiveShadow = true; a.castShadow = true; note.add(a);
  notePanelB = new THREE.Group(); notePanelB.position.set(0, .006, NH); note.add(notePanelB);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), paperMat(B));
  b.rotation.x = -Math.PI / 2; b.position.set(0, -.003, NH / 2); b.castShadow = true; b.receiveShadow = true;
  const bBack = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), paperMat(paperPair(T.drawNoteBack, ...T.NOTE_PX)));
  bBack.rotation.x = Math.PI / 2; bBack.position.set(0, -.0045, NH / 2);
  notePanelB.add(b, bBack);
}

/* ---------------- pop-up layers ---------------- */
// back → front; zOpen = where each layer stands when the card is open
const LAYERS = [
  { name: 'sky', draw: T.drawSky, zOpen: -1.0 },
  { name: 'clock', draw: T.drawClock, zOpen: -.5 },
  { name: 'props', draw: T.drawProps, zOpen: .02 },
  { name: 'curtains', draw: T.drawCurtains, zOpen: .48 },
  { name: 'frame', draw: T.drawFrame, zOpen: .93 },
];
const NL = LAYERS.length;
const toLocal = (px, py) => new THREE.Vector3((px / T.PX - .5) * LW, (.5 - py / T.PH) * LH, 0);
for (const [i, L] of LAYERS.entries()) {
  const pair = paperPair(L.draw);
  L.pivot = new THREE.Group();
  L.mesh = paperMesh(pair, LW, LH); L.mesh.position.y = LH / 2; L.pivot.add(L.mesh);
  L.zClosed = .93 - (NL - 1 - i) * .012;
  L.yClosed = BASE_T + .004 + i * .011;
  L.extra = pair.extra;
  scene.add(L.pivot);
}
const byName = Object.fromEntries(LAYERS.map(L => [L.name, L]));

// clock hands
const hands = {};
{
  const gold = new THREE.MeshStandardMaterial({ color: 0xe2b450, metalness: 1, roughness: .28 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a0a0e, roughness: .6 });
  const centre = toLocal(T.CLOCK.cx, T.CLOCK.cy); const R = T.CLOCK.r / T.PX * LW;
  const mk = (len, w, mat, z) => {
    const geo = new THREE.BoxGeometry(w, len, .006); geo.translate(0, len / 2 - len * .15, 0);
    const m = new THREE.Mesh(geo, mat); m.position.set(centre.x, centre.y, z); m.castShadow = true; byName.clock.mesh.add(m); return m;
  };
  hands.h = mk(R * .55, .028, gold, .012);
  hands.m = mk(R * .82, .02, gold, .018);
  hands.s = mk(R * .9, .007, new THREE.MeshStandardMaterial({ color: 0xc92127, roughness: .5 }), .024);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(.022, .022, .012, 20), gold); cap.rotation.x = Math.PI / 2; cap.position.set(centre.x, centre.y, .03);
  byName.clock.mesh.add(cap); void dark;
  if (BAKERY && CAKE_STYLE === 'tiered') { hands.h.visible = hands.m.visible = hands.s.visible = cap.visible = false; }
  if (BAKERY && CAKE_STYLE === 'clock') { // chocolate hands on the frosting, cherry-red second hand
    const choc = new THREE.MeshStandardMaterial({ color: 0x3b1d12, roughness: .45 });
    hands.h.material = hands.m.material = cap.material = choc;
  }
}
// bakery variant: candle flames (light one per countdown number, flare at midnight)
const flames = [];
if (BAKERY && CAKE_STYLE === 'tiered') {
  const c = T.makeCanvas(64, 96), g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 62, 2, 32, 56, 34);
  grad.addColorStop(0, 'rgba(255,255,235,1)'); grad.addColorStop(.3, 'rgba(255,214,120,.95)'); grad.addColorStop(.65, 'rgba(255,130,40,.55)'); grad.addColorStop(1, 'rgba(255,90,20,0)');
  g.fillStyle = grad; g.beginPath(); g.moveTo(32, 2); g.bezierCurveTo(50, 40, 60, 60, 32, 94); g.bezierCurveTo(4, 60, 14, 40, 32, 2); g.fill();
  const tex = canvasTex(c);
  for (const dx of T.CAKE.candles) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex, color: new THREE.Color(2.6, 2.0, 1.4), blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true, fog: false }));
    const p = toLocal(T.CAKE.cx + dx, T.CAKE.candleY - 20); m.position.set(p.x, p.y, .03); m.scale.set(.001, .001, 1); m.visible = false;
    m.renderOrder = 10; // draw after the (transparent) paper so the paper can't paint over the glow
    byName.clock.mesh.add(m); flames.push(m);
  }
}
function flamesAt(t) {
  flames.forEach((f, i) => {
    const lightT = TL.count + i * TL.step;                 // 5 → 1: one more candle each number
    const k = easeBack(clamp01((t - lightT) / .35));
    const flare = 1 + .6 * Math.max(0, 1 - Math.abs(t - MIDNIGHT - .4) / .8);
    const flick = 1 + .12 * Math.sin(time * 13 + i * 2.1) + .06 * Math.sin(time * 29 + i);
    f.scale.set(.08 * k * flare * (2 - flick), .14 * k * flare * flick, 1);
    f.rotation.z = .08 * Math.sin(time * 7 + i); f.visible = k > .01;
  });
}

// marquee bulbs on the frame (HDR colours drive the bloom)
const bulbPos = byName.frame.extra;
const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(.024, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbPos.length);
bulbPos.forEach(([x, y], i) => { const p = toLocal(x, y); bulbs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, .016)); bulbs.setColorAt(i, new THREE.Color(1, .8, .5)); });
byName.frame.mesh.add(bulbs);
const BULB_SPEED = Math.PI * 2 / 2.4, BULB_STEP = Math.PI * 2 / 9; // one fade every 2.4 s, a wave every 9 bulbs
// a soft additive halo behind each bulb, so its fade shows even on a small screen (stronger in low-power mode, where bloom is off)
const halos = (() => {
  const c = T.makeCanvas(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.22, .22),
    new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }), bulbPos.length);
  bulbPos.forEach(([x, y], i) => { const p = toLocal(x, y); m.setMatrixAt(i, new THREE.Matrix4().makeTranslation(p.x, p.y, .02)); m.setColorAt(i, new THREE.Color(1, .8, .5)); });
  byName.frame.mesh.add(m); return m;
})();

// ticket stub tucked on the frame
{
  const pair = paperPair(T.drawTicket, ...T.TICKET_PX);
  const tw = .66, th = tw * T.TICKET_PX[1] / T.TICKET_PX[0];
  const t = new THREE.Mesh(new THREE.PlaneGeometry(tw, th), paperMat(pair));
  t.position.set(1.12, -.42, .043); /* in front of the bulbs it covers */ t.rotation.z = .16; t.castShadow = true;
  byName.frame.mesh.add(t);
}

/* ---------------- fireworks (behind the clock, in front of the sky) ---------------- */
const FW_MAX = 2200;
const fw = {
  pos: new Float32Array(FW_MAX * 3), vel: new Float32Array(FW_MAX * 3), col: new Float32Array(FW_MAX * 3),
  life: new Float32Array(FW_MAX), max: new Float32Array(FW_MAX), size: new Float32Array(FW_MAX), alpha: new Float32Array(FW_MAX),
  kind: new Uint8Array(FW_MAX), next: 0,
};
const fwGeo = new THREE.BufferGeometry();
fwGeo.setAttribute('position', new THREE.BufferAttribute(fw.pos, 3).setUsage(THREE.DynamicDrawUsage));
fwGeo.setAttribute('aColor', new THREE.BufferAttribute(fw.col, 3).setUsage(THREE.DynamicDrawUsage));
fwGeo.setAttribute('aSize', new THREE.BufferAttribute(fw.size, 1).setUsage(THREE.DynamicDrawUsage));
fwGeo.setAttribute('aAlpha', new THREE.BufferAttribute(fw.alpha, 1).setUsage(THREE.DynamicDrawUsage));
const fwMat = new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 800 } },
  vertexShader: `attribute vec3 aColor; attribute float aSize; attribute float aAlpha; varying vec3 vC; varying float vA;
    uniform float uScale; void main(){ vC=aColor; vA=aAlpha; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=aSize*uScale/-mv.z; gl_Position=projectionMatrix*mv; }`,
  fragmentShader: `varying vec3 vC; varying float vA; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.0,d); a*=a; if(vA*a<.01) discard; gl_FragColor=vec4(vC*a*vA, 1.); }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const fwPoints = new THREE.Points(fwGeo, fwMat); fwPoints.frustumCulled = false;
scene.add(fwPoints);
const FW_COLS = [[1, .78, .38], [1, .93, .75], [1, .35, .3], [1, .55, .7], [.85, .9, 1], [1, .7, .2]];
function fwSpawn(x, y, z, vx, vy, vz, col, life, size, kind) {
  const i = fw.next; fw.next = (fw.next + 1) % FW_MAX;
  fw.pos.set([x, y, z], i * 3); fw.vel.set([vx, vy, vz], i * 3); fw.col.set(col, i * 3);
  fw.life[i] = life; fw.max[i] = life; fw.size[i] = size; fw.kind[i] = kind;
}
function burst(x, y, z) {
  const c = FW_COLS[Math.random() * FW_COLS.length | 0], c2 = FW_COLS[Math.random() * FW_COLS.length | 0];
  const n = low ? 50 : mobile ? 90 : 140, sp = .85 + Math.random() * .45, hdr = low ? 1.15 : 2.0; // no bloom in low mode: keep colours instead of white blobs
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, u = Math.random() * 2 - 1, s = sp * (.85 + Math.random() * .2), r = Math.sqrt(1 - u * u);
    const col = (i % 4 ? c : c2).map(v => v * hdr);
    fwSpawn(x, y, z, Math.cos(a) * s * r, Math.sin(a) * s * r, u * s, col, 1.7 + Math.random() * .8, .12 + Math.random() * .05, 1);
  }
  for (let i = 0; i < 3; i++) fwSpawn(x, y, z, 0, 0, 0, [.5, .4, .26], .22, .5 - i * .1, 2); // soft warm pop; these add up, so keep them few and dim
  music.pop();
}
function rocket(tx, ty, tz) {
  const x0 = tx + (Math.random() - .5) * .4, y0 = .3, dur = 1.1 + Math.random() * .3;
  fwSpawn(x0, y0, tz, (tx - x0) / dur, (ty - y0) / dur, 0, [4, 3.2, 2], dur, .07, 3);
}
function updateFireworks(dt) {
  for (let i = 0; i < FW_MAX; i++) {
    if (fw.life[i] <= 0) { fw.alpha[i] = 0; continue; }
    fw.life[i] -= dt;
    const k = fw.kind[i], j = i * 3;
    if (k === 1) { fw.vel[j] *= .982; fw.vel[j + 2] *= .982; fw.vel[j + 1] = fw.vel[j + 1] * .982 - .5 * dt; }
    fw.pos[j] += fw.vel[j] * dt; fw.pos[j + 1] += fw.vel[j + 1] * dt; fw.pos[j + 2] += fw.vel[j + 2] * dt;
    const lr = fw.life[i] / fw.max[i];
    // a new burst has every spark stacked on one spot, which adds up to a white glare: bring them up as they spread
    const age = fw.max[i] - fw.life[i], spread = fw.max[i] > 1 ? Math.min(1, (age / .5) ** 2) : 1;
    fw.alpha[i] = k === 1 ? spread * Math.min(1, lr * 1.6) * (.75 + .25 * Math.sin(fw.life[i] * 40 + i)) : k === 2 ? lr : 1;
    if (k === 3) { // rocket: leave a sparkle trail, explode when spent
      if (Math.random() < .7) fwSpawn(fw.pos[j], fw.pos[j + 1], fw.pos[j + 2], (Math.random() - .5) * .08, -.15, 0, [3, 2.2, 1.2], .5, .04, 1);
      if (fw.life[i] <= 0) burst(fw.pos[j], fw.pos[j + 1], fw.pos[j + 2]);
    }
  }
  for (const n of ['position', 'aColor', 'aSize', 'aAlpha']) fwGeo.attributes[n].needsUpdate = true;
}
function launchRandom() { rocket((Math.random() - .5) * 4.2, 2.8 + Math.random() * 1.0, -1.6 - Math.random() * 1.2); }

/* ---------------- confetti ---------------- */
const CF = mobile ? 360 : 520;
const cfMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(.065, .038),
  new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, metalness: .55, roughness: .32 }), CF);
cfMesh.castShadow = true; cfMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(cfMesh);
const CF_COLS = [0xc92127, 0xe5cea4, 0xd9a441, 0xf4e8cf, 0xe0464b, 0xd9a441].map(c => new THREE.Color(c));
const cf = Array.from({ length: CF }, (_, i) => ({ p: new THREE.Vector3(0, -5, 0), v: new THREE.Vector3(), r: new THREE.Euler(), s: new THREE.Vector3(), live: false, landed: false, ph: Math.random() * 9 }));
cf.forEach((c, i) => cfMesh.setColorAt(i, CF_COLS[i % CF_COLS.length]));
let cfNext = 0;
const tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);
function cfSpawn(x, y, z, vx = 0, vy = 0, vz = 0) {
  const c = cf[cfNext]; cfNext = (cfNext + 1) % CF;
  c.p.set(x, y, z); c.v.set(vx, vy, vz); c.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
  c.s.set((Math.random() - .5) * 9, (Math.random() - .5) * 9, (Math.random() - .5) * 6); c.live = true; c.landed = false;
}
let openAmt = 0, noteAmt = 0;
function groundY(x, z) {
  if (Math.abs(x) < BX && z > BZ0 && z < BZ1) return openAmt < .5 ? LAYERS[NL - 1].yClosed + .01 : BASE_T + .002;
  if (noteAmt > .9 && Math.abs(x) < NW / 2 && z > NOTE_Z1 && z < NOTE_Z1 + NH * 2) return .012;
  return .002;
}
function scatterConfetti() { // a few already on the table, like the original
  for (let i = 0; i < 70; i++) {
    let x, z; do { x = (Math.random() - .5) * 7; z = (Math.random() - .5) * 7; } while (Math.abs(x) < BX + .1 && z > BZ0 - .1 && z < BZ1 + .1);
    cfSpawn(x, .002, z); const c = cf[(cfNext + CF - 1) % CF]; c.landed = true; c.r.set(-Math.PI / 2, 0, Math.random() * 6);
  }
}
function updateConfetti(dt, t) {
  for (let i = 0; i < CF; i++) {
    const c = cf[i];
    if (c.live && !c.landed) {
      c.v.y = Math.max(c.v.y - 2.2 * dt, -.55); c.v.x *= .985; c.v.z *= .985;
      c.p.x += (c.v.x + Math.sin(t * 2.2 + c.ph) * .12) * dt; c.p.y += c.v.y * dt; c.p.z += (c.v.z + Math.cos(t * 1.7 + c.ph) * .08) * dt;
      c.r.x += c.s.x * dt; c.r.y += c.s.y * dt; c.r.z += c.s.z * dt;
      const gy = groundY(c.p.x, c.p.z);
      if (c.p.y <= gy) { c.p.y = gy + Math.random() * .002; c.landed = true; c.r.set(-Math.PI / 2 + (Math.random() - .5) * .3, (Math.random() - .5) * .3, c.r.z); }
    }
    tmpQ.setFromEuler(c.r); tmpM.compose(c.p, tmpQ, c.live ? ONE : new THREE.Vector3(0, 0, 0));
    cfMesh.setMatrixAt(i, tmpM);
  }
  cfMesh.instanceMatrix.needsUpdate = true;
}
function unsettleCardConfetti() { // when the cover lifts, anything resting on it slides off
  for (const c of cf) if (c.landed && Math.abs(c.p.x) < BX && c.p.z > BZ0 && c.p.z < BZ1) { c.landed = false; c.v.set((Math.random() - .5) * .6, .3, (Math.random() - .5) * .6); }
}

/* ---------------- post-processing ---------------- */
const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? 4 : 0 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .3, .3, 2.6);
composer.addPass(bloom);
const vignette = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uAmt: { value: .55 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: 'uniform sampler2D tDiffuse; uniform float uAmt; varying vec2 vUv; void main(){ vec4 c=texture2D(tDiffuse,vUv); vec2 d=vUv-.5; float v=1.-dot(d,d)*uAmt*2.2; gl_FragColor=vec4(c.rgb*clamp(v,0.,1.),c.a); }',
});
composer.addPass(vignette);
composer.addPass(new OutputPass());
function goLow() {
  // keep the whole show, drop the expensive parts: sharpness (pixel ratio), MSAA, bloom glow,
  // per-frame shadow updates, and about half of the particles
  low = true;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1));
  for (const t of [composer.renderTarget1, composer.renderTarget2]) { t.samples = 0; t.dispose(); }
  bloom.enabled = false;
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  resize(); document.documentElement.dataset.low = '1';
}
if (low) queueMicrotask(goLow);

/* ---------------- camera framing ---------------- */
const VIEWS = {
  closed: { target: new THREE.Vector3(0, .05, -.1), dir: new THREE.Vector3(.08, 1, .62).normalize(), half: [2.0, 1.7] },
  open: { target: new THREE.Vector3(0, 1.35, .5), dir: new THREE.Vector3(0, .14, 1).normalize(), half: [1.62, 3.1] },
  note: { target: new THREE.Vector3(0, 1.1, .8), dir: new THREE.Vector3(0, .3, 1).normalize(), half: [1.62, 3.1] },
};
function fitDist(halfW, halfH) {
  const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  return Math.max(halfH / t, halfW / (t * camera.aspect));
}
const camPos = new THREE.Vector3(), camTgt = new THREE.Vector3();
const camOf = v => v.target.clone().addScaledVector(v.dir, fitDist(...v.half));
function viewAt(k, k2, out, tgt) {
  // closed → frontal stage view (so the whole clock face shows) → a little higher to read the note
  const a = VIEWS.closed, b = VIEWS.open, c = VIEWS.note;
  tgt.lerpVectors(a.target, b.target, k).lerp(c.target, k2);
  out.lerpVectors(camOf(a), camOf(b), k).lerp(camOf(c), k2);
  out.y += Math.sin(k * Math.PI) * .9; // swoop
}

/* ---------------- state & timeline ---------------- */
const music = new MusicBox();
window.__popSound = () => music.pop();
let state = 'closed';   // closed | opening | closing
let tOpen = 0;          // timeline clock (seconds since tap)
let closeFrom = 0, closeT = 0;
let midnightDone = false, uiShown = false, nextLaunch = 0;
const TL = { cam: 4.2, layer0: .6, layerGap: .38, layerDur: 2.5, count: 5.6, step: 1.0, slide: [12.2, 1.8], unfold: [14.2, 2.2], ui: 16.8, close: 2.6 };
const MIDNIGHT = TL.count + 5 * TL.step;
const pointer = new THREE.Vector2(), pointerS = new THREE.Vector2();

function layerPose(i, t) {
  const L = LAYERS[i], start = TL.layer0 + (NL - 1 - i) * TL.layerGap;
  // standing up is staggered (front first), but every layer slides back on the SAME curve:
  // if the sky slid later than the clock it would pass in front of it and hide it mid-way
  const pr = easeBack(win(t, start, TL.layerDur)), pm = easeIO(win(t, TL.layer0, TL.layerDur * .9 + (NL - 1) * TL.layerGap));
  L.pivot.rotation.x = -Math.PI / 2 * (1 - pr);
  L.pivot.position.set(0, lerp(L.yClosed, BASE_T + .001, pm), lerp(L.zClosed, L.zOpen, pm));
}
function clockAt(t) {
  // 11:59:55 → 12:00:00 at MIDNIGHT, then real ticking
  let sec;
  if (t < TL.count + TL.step) sec = 55;
  else if (t < MIDNIGHT) { const k = (t - TL.count) / TL.step, n = Math.floor(k); sec = 54 + n + easeBack(clamp01((k - n) / .2)); }
  else sec = 59 + Math.floor(t - MIDNIGHT) + easeBack(clamp01(((t - MIDNIGHT) % 1) / .18));
  const total = 11 * 3600 + 59 * 60 + sec;
  hands.s.rotation.z = -(sec / 60) * Math.PI * 2;
  hands.m.rotation.z = -((total / 60) % 60) / 60 * Math.PI * 2;
  hands.h.rotation.z = -((total / 3600) % 12) / 12 * Math.PI * 2;
}
function noteAt(t) {
  const s = easeIO(win(t, ...TL.slide)), u = easeIO(win(t, ...TL.unfold));
  note.position.set(0, .0015, lerp(NOTE_Z0, NOTE_Z1, s));
  notePanelB.rotation.x = -Math.PI * (1 - u);
  noteAmt = u;
}
const countdown = $('countdown');
let lastCount = null;
function showCount(v, big = false) {
  if (v === lastCount) return; lastCount = v;
  countdown.textContent = v; countdown.classList.toggle('big', big);
  countdown.classList.remove('pop'); void countdown.offsetWidth; if (v) countdown.classList.add('pop');
}
function applyTimeline(t) {
  for (let i = 0; i < NL; i++) layerPose(i, t);
  openAmt = easeIO(win(t, .4, 2.6));
  viewAt(easeIO(win(t, 0, TL.cam)), easeIO(win(t, TL.slide[0], TL.unfold[0] + TL.unfold[1] - TL.slide[0])), camPos, camTgt);
  clockAt(t);
  if (BAKERY) flamesAt(t);
  noteAt(t);
  stageLight.intensity = lerp(0, 4.5, easeIO(win(t, 1.2, 3)));
  glow.intensity = lerp(0, .35, win(t, 1.5, 3));
}

function openCard() {
  if (state !== 'closed') return;
  state = 'opening'; tOpen = 0; midnightDone = false; uiShown = false; lastCount = null;
  $('openBtn').hidden = true; $('after').hidden = true; $('tapHint').hidden = true;
  unsettleCardConfetti();
  if (navigator.vibrate && navigator.userActivation?.hasBeenActive) navigator.vibrate(20);
}
$('openBtn').addEventListener('click', openCard);
$('encore').addEventListener('click', () => {
  if (state !== 'opening') return;
  state = 'closing'; closeFrom = Math.min(tOpen, TL.unfold[0] + TL.unfold[1]); closeT = 0;
  $('after').hidden = true; $('tapHint').hidden = true; $('scrollHint').hidden = true; clearTimeout(scrollHintTimer); showCount('');
  unsettleCardConfetti();
});
canvas.addEventListener('click', () => {
  if (state === 'closed') return openCard();
  if (midnightDone && state === 'opening') { launchRandom(); for (let i = 0; i < 20; i++) cfSpawn((Math.random() - .5) * 3, 2.6 + Math.random(), (Math.random() - .3) * 2.5); }
});
canvas.addEventListener('pointermove', e => {
  pointer.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1);
});
// Music: the note button opens a volume slider; tapping it again while the slider is open mutes / unmutes.
const soundBtn = $('sound'), volBox = $('volume'), volRange = $('volRange');
let soundOn = true, volTimer = 0;
function paintSound() {
  const open = !volBox.hidden, silent = !soundOn || volRange.value === '0';
  soundBtn.dataset.on = !silent; volBox.classList.toggle('muted', silent);
  soundBtn.setAttribute('aria-expanded', open);
  soundBtn.setAttribute('aria-label', !open ? 'ปรับเสียงเพลง' : silent ? 'เปิดเพลง' : 'ปิดเพลง');
  volRange.style.setProperty('--v', volRange.value + '%');
}
function showVolume(open) { volBox.hidden = !open; clearTimeout(volTimer); if (open) keepVolume(); paintSound(); }
function keepVolume() { // folds away by itself, but not under a keyboard user
  clearTimeout(volTimer);
  volTimer = setTimeout(() => volRange.matches(':focus-visible') ? keepVolume() : showVolume(false), 4000);
}
function setSound(on) {
  soundOn = on;
  if (on && volRange.value === '0') { volRange.value = 50; music.setLevel(.5); }
  if (!on) music.stop(); else if (!music.on) music.start();
  paintSound();
}
soundBtn.addEventListener('click', () => {
  if (volBox.hidden) return showVolume(true);
  setSound(soundBtn.dataset.on !== 'true'); keepVolume();
});
volRange.addEventListener('input', () => { soundOn = true; music.setLevel(volRange.value / 100); paintSound(); keepVolume(); });
volRange.addEventListener('change', () => { if (!music.on) music.start(); }); // on release: browsers count that as a tap
addEventListener('keydown', e => { if (e.key === 'Escape' && !volBox.hidden) { showVolume(false); soundBtn.focus(); } });
// Music is on by default, but browsers only allow sound after a tap: the first one outside the music controls starts it
// (normally the tap that opens the card).
addEventListener('click', e => {
  if (soundBtn.contains(e.target) || volBox.contains(e.target)) return;
  if (soundOn && !music.on) music.start();
  if (!volBox.hidden) showVolume(false);
}, true);

/* ---------------- loop ---------------- */
let visible = true;
new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: .02 }).observe($('stage'));
document.addEventListener('visibilitychange', () => { if (document.hidden) music.on && music.ctx.suspend(); else music.on && music.ctx.resume(); });

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  fwMat.uniforms.uScale.value = h * renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  const d = fitDist(...VIEWS.open.half); scene.fog.near = d + 3; scene.fog.far = d + 16;
}
addEventListener('resize', resize);

const clock = new THREE.Timer();
let ambientAcc = 0, time = 0;
// if the visitor just sits on the finished card, a faint pulsing "scroll down" hint appears
// and the page glides down a little on its own so the paper below peeks in
let scrollHintTimer = 0, scrolledDown = false, hintBase = 0;
function showScrollHint() {
  if (scrolledDown || scrollY > 40) return;
  $('tapHint').hidden = true; $('scrollHint').hidden = false;
  hintBase = Math.round(innerHeight * .16);
  if (!reduceMotion && !$('after').matches(':hover')) glideTo(hintBase, 2600); // don't move a button the mouse is on
}
// slow, eased glide (the browser's 'smooth' scroll is too quick); any touch, click, key or wheel stops it
function glideTo(y, ms) {
  const y0 = scrollY, t0 = performance.now(); let stop = false;
  const html = document.documentElement, prev = html.style.scrollBehavior; html.style.scrollBehavior = 'auto';
  const cancel = () => { if (!stop) { stop = true; html.style.scrollBehavior = prev; } };
  // pointerdown and click: a press on "อ่านจดหมาย" during the glide must win over it
  for (const ev of ['touchstart', 'wheel', 'keydown', 'pointerdown', 'click']) addEventListener(ev, cancel, { once: true, passive: true, capture: true });
  $('after').addEventListener('pointerenter', cancel, { once: true });
  const step = now => {
    const k = Math.min(1, (now - t0) / ms);
    if (stop) return;
    scrollTo(0, y0 + (y - y0) * easeIO(k));
    if (k < 1) requestAnimationFrame(step); else html.style.scrollBehavior = prev;
  };
  requestAnimationFrame(step);
}
addEventListener('scroll', () => { if (!scrolledDown && scrollY > hintBase + 60) { scrolledDown = true; $('scrollHint').hidden = true; } }, { passive: true });
let fpsT = 0, fpsN = 0, fpsChecks = 0, fpsFrame = 0;
function frame() {
  requestAnimationFrame(frame);
  clock.update(); if (!visible) return;
  const raw = clock.getDelta();
  // the cap keeps big jumps out of the physics; 1/10 s lets the show keep real time even at ~10 fps
  const dt = Math.min(raw, 1 / 10); time += dt;
  if (!low && fpsChecks < 8 && raw < .25 && !FULL) { // ignore one-off stalls (shader compile, tab switch)
    fpsT += raw; fpsN++;
    if (fpsT > 1.5) { if (fpsN / fpsT < 24) goLow(); fpsT = 0; fpsN = 0; fpsChecks++; }
  }
  if (low && renderer.shadowMap.autoUpdate === false) renderer.shadowMap.needsUpdate = (fpsFrame++ % 3 === 0);

  if (state === 'opening' && !window.__freeze) tOpen += dt;
  if (state === 'closing') {
    closeT += dt; const k = easeIO(clamp01(closeT / TL.close));
    applyTimeline(closeFrom * (1 - k));
    if (k >= 1) { state = 'closed'; tOpen = 0; setTimeout(openCard, 350); }
  } else applyTimeline(state === 'opening' ? tOpen : 0);

  if (state === 'opening') {
    if (tOpen > TL.count && tOpen < MIDNIGHT) showCount(String(5 - Math.floor((tOpen - TL.count) / TL.step)));
    if (tOpen >= MIDNIGHT && !midnightDone) {
      midnightDone = true; showCount('Happy New Year!', true);
      for (const x of [-1.6, 0, 1.6]) burst(x, 3.0 + Math.random() * .6, -2 - Math.random() * .6);
      if (!reduceMotion) for (let i = 0; i < (low ? 70 : mobile ? 160 : 240); i++) {
        const a = Math.random() * Math.PI * 2, s = .4 + Math.random() * 1.3;
        cfSpawn((Math.random() - .5) * .6, 2.4, .6, Math.cos(a) * s, 1.2 + Math.random() * 1.4, Math.sin(a) * s + .4);
      }
      nextLaunch = tOpen + .7;
    }
    if (midnightDone && tOpen > nextLaunch && !reduceMotion) { launchRandom(); nextLaunch = tOpen + (low ? 1.1 : .6) + Math.random() * 1.1; }
    if (tOpen > TL.ui && !uiShown) {
      uiShown = true; $('after').hidden = false; $('after').classList.add('fade-in');
      $('tapHint').hidden = false; $('tapHint').classList.add('fade-in');
      clearTimeout(scrollHintTimer); scrollHintTimer = setTimeout(showScrollHint, 2500);
    }
  }

  // ambient confetti drift
  const rate = reduceMotion ? 0 : (midnightDone ? 10 : 4) * (low ? .5 : 1);
  ambientAcc += dt * rate;
  while (ambientAcc > 1) { ambientAcc--; cfSpawn((Math.random() - .5) * 6, 4 + Math.random() * 1.5, (Math.random() - .5) * 5 + .4, 0, -.3, 0); }
  updateConfetti(dt, time);
  updateFireworks(dt);

  // marquee bulbs: a wave of light runs round the arch, each bulb fading right down and coming back; all light up at midnight
  const flash = midnightDone ? Math.max(0, 1 - (tOpen - MIDNIGHT) / 1.5) : 0;
  const col = new THREE.Color();
  for (let i = 0; i < bulbPos.length; i++) {
    const wave = reduceMotion ? .7 : (Math.sin(time * BULB_SPEED - i * BULB_STEP) + 1) / 2;
    const k = Math.max(.22 + 2.3 * wave * wave, flash * 2.8); // low peak: bright bulbs washed out the stage
    const warm = Math.min(1, k / 1.6); // fades through amber, like a real filament
    bulbs.setColorAt(i, col.setRGB(k, (.42 + .36 * warm) * k, (.1 + .35 * warm) * k));
    halos.setColorAt(i, col.multiplyScalar(low ? .22 : .1));
  }
  bulbs.instanceColor.needsUpdate = halos.instanceColor.needsUpdate = true;

  // paper breathes a little once open; camera follows the finger a touch
  if (state === 'opening' && tOpen > TL.layer0 + NL * TL.layerGap + TL.layerDur) LAYERS.forEach((L, i) => { L.pivot.rotation.x += Math.sin(time * 1.3 + i) * .006; });
  pointerS.lerp(pointer, .05);
  camera.position.copy(camPos).add(new THREE.Vector3(pointerS.x * .35 + Math.sin(time * .35) * .08, -pointerS.y * .2 + Math.sin(time * .5) * .05, 0));
  camera.lookAt(camTgt);

  composer.render();
}

/* ---------------- boot ---------------- */
function boot() {
  resize(); scatterConfetti(); applyTimeline(0); camera.position.copy(camPos); camera.lookAt(camTgt);
  frame();
  setTimeout(() => $('loading').classList.add('gone'), 300);
  const at = new URLSearchParams(location.search).get('at'); // preview helper: ?at=8 jumps into the timeline
  if (at !== null) { openCard(); tOpen = +at; if (tOpen > MIDNIGHT) { midnightDone = false; tOpen = Math.max(tOpen, MIDNIGHT); } }
  if (new URLSearchParams(location.search).has('freeze')) window.__freeze = true;
}
boot();
