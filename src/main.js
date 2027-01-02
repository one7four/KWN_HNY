import './style.css';
document.documentElement.classList.add('js');
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import * as T from './textures.js';
import { MusicBox } from './music.js';
import { SHOP } from './shop.js';
import { startDeco } from './deco2d.js';
import * as S from './street.js';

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

/* ---------------- visitor counts ---------------- */
// Each step is sent to GoatCounter once per page load. If its script is blocked or slow, the card carries on without it.
const counted = new Set(), PREVIEW = new URLSearchParams(location.search).has('at');
function countStep(path, title) {
  if (counted.has(path) || PREVIEW) return; counted.add(path);
  const send = () => window.goatcounter?.count?.({ path, title, event: true });
  if (window.goatcounter?.count) send();
  else document.querySelector('script[data-goatcounter]')?.addEventListener('load', send, { once: true });
}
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
// "read on" = the section reaches the middle of the screen; the page's own small glide after the show is too short for that.
// While the letter is typing it is folded short and the holidays sit right under it, so they only count once it is finished.
if ('IntersectionObserver' in window) {
  const letter = $('letter'), notice = $('notice');
  const reached = el => el.getBoundingClientRect().top < innerHeight / 2;
  const check = () => {
    if (reached(letter)) countStep('3-read-letter', '3. เลื่อนอ่านจดหมาย');
    if (reached(notice) && !letter.classList.contains('writing')) countStep('4-see-holidays', '4. ดูวันหยุดและที่ติดต่อร้าน');
  };
  const io = new IntersectionObserver(check, { rootMargin: '0px 0px -50% 0px' });
  io.observe(letter); io.observe(notice);
  new MutationObserver(check).observe(letter, { attributes: true, attributeFilter: ['class'] });
}

// draw paper art only after the fonts are in (Thai + deco fonts)
// the font stylesheet must be in first: until then the browser knows no such fonts and load() returns at once, empty-handed
const fontSheet = document.querySelector('link[rel="stylesheet"]');
await Promise.race([
  new Promise(r => { if (!fontSheet || fontSheet.sheet) return r(); fontSheet.addEventListener('load', r); fontSheet.addEventListener('error', r); })
    .then(() => Promise.all(['400 20px Limelight', '700 20px Sarabun', '600 20px "Josefin Sans"', '400 20px Sarabun', '600 20px Sarabun', '400 20px "Josefin Sans"'].map(f => document.fonts.load(f, 'Aกข')))),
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
renderer.debug.checkShaderErrors = false; // asking for errors makes the browser stop and wait for every shader
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

// What the gold foil mirrors. The sheets stand upright and are seen from a little above, so they reflect what is in front
// of and below them: a dark room with a few soft warm panels there. Turned slowly, a band of light glides over the gold.
function glowRoom() {
  const room = new THREE.Scene();
  room.background = new THREE.Color(0x1a0d12);
  const panel = (lon, lat, w, h, col, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.setFromSphericalCoords(10, Math.PI / 2 - lat, lon); m.lookAt(0, 0, 0); room.add(m);
  };
  panel(0, -.3, 24, 9, 0xb06a30, .55);                                           // warm glow all along the front
  for (const [lon, w, k] of [[-.62, 1.5, 3.2], [-.2, .8, 2.2], [.24, 1.7, 3.4], [.7, .9, 2.4]]) panel(lon, -.26, w, 11, 0xffd49a, k); // bright strips
  panel(0, 1.25, 9, 7, 0xffe6c4, 1.5); panel(Math.PI, .5, 14, 5, 0x5a3a7a, .7);  // ceiling light for the table, violet sky behind
  panel(Math.PI, .98, 16, 9, 0xe8a860, 1.1);                                     // lights the gold on the cover while the card lies shut
  return room;
}

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x150d10);
scene.fog = new THREE.Fog(0x150d10, 12, 26);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(glowRoom(), .015).texture;
scene.environmentIntensity = .8;

const camera = new THREE.PerspectiveCamera(36, 1, .1, 80);

/* ---------------- lights ---------------- */
scene.add(new THREE.HemisphereLight(0xd9d2ff, 0x3a1a24, .75));
const key = new THREE.DirectionalLight(0xffe9d2, 1.5);
key.position.set(3.2, 7.5, 5.5); key.castShadow = true;
key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
Object.assign(key.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 20 });
key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 4;
scene.add(key);
const stageLight = new THREE.SpotLight(0xffdcb4, 0, 0, .5, .75, 1.3);
stageLight.position.set(0, 3.4, 3.2); stageLight.target.position.set(0, .9, -.6);
scene.add(stageLight, stageLight.target);
const glow = new THREE.PointLight(0xffb36b, 0, 4, 1.6); glow.position.set(0, 1.6, 1.25); scene.add(glow);

/* ---------------- textures ---------------- */
// Sharpness of the drawings. A phone shows about 180-220 pixels per world unit and the art has 340 (S.U), so phones
// get 70% (still more than the screen shows) and low-power phones 50%. Drawing and uploading it is most of the wait.
const ART = low ? .5 : mobile ? .7 : 1;
// The card's inside is built in small steps while the cover is already on screen: rest() lets the browser
// draw and react to taps once a step has used up its time.
let restAt = 0;
async function rest() {
  if (performance.now() - restAt < 24) return;
  await new Promise(r => setTimeout(r)); restAt = performance.now();
}
const maxAniso = renderer.capabilities.getMaxAnisotropy();
function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = Math.min(8, maxAniso);
  return t;
}
// hand a drawing to the graphics chip now, in its own step, instead of all of them together in the first frame
const upload = t => { renderer.initTexture(t); return t; };
function paperPair(draw, w = T.PX, h = T.PH) {
  // the print stays at full size, it is there to be read; the foil map does not need it
  const a = T.makeCanvas(w, h), b = T.makeCanvas(Math.round(w * .5), Math.round(h * .5)), g = b.getContext('2d'); g.scale(.5, .5);
  const extra = draw(a.getContext('2d'), 'color'); draw(g, 'mask');
  return { map: upload(canvasTex(a)), mask: upload(canvasTex(b, false)), extra };
}
function paperMat({ map, mask, glow }) {
  return new THREE.MeshStandardMaterial({ map, metalnessMap: mask, roughnessMap: mask, metalness: 1, roughness: 1, alphaTest: .5, ...(glow && { emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: .8 }) });
}
const EDGE = new THREE.Color(0xe2c07a);
// Front and paper edge in one mesh (one draw call): the same outline is repeated just behind the print in plain card colour,
// which shows as a cut edge from the side and as the bare back while the piece is still folding up.
function paperMesh(pair, w, h, thick = .014) {
  const planes = [0, 1].slice(0, thick ? 2 : 1).map((k, i) => {
    const g = new THREE.PlaneGeometry(w, h); g.translate(0, 0, -k * thick);
    g.setAttribute('aEdge', new THREE.BufferAttribute(new Float32Array(4).fill(i ? 1 : 0), 1)); return g;
  });
  const mat = paperMat(pair);
  if (thick) {
    mat.side = THREE.DoubleSide;
    mat.onBeforeCompile = sh => {
      sh.uniforms.uEdge = { value: EDGE };
      sh.vertexShader = 'attribute float aEdge; varying float vEdge;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvEdge = aEdge;');
      sh.fragmentShader = 'uniform vec3 uEdge; varying float vEdge;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = mix(diffuseColor.rgb, uEdge, step(.5, vEdge));')
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .9, step(.5, vEdge));')
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - step(.5, vEdge);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 1. - step(.5, vEdge);');
    };
  }
  const m = new THREE.Mesh(planes.length > 1 ? mergeGeometries(planes) : planes[0], mat);
  m.castShadow = m.receiveShadow = true; return m;
}

// one flat sheet, w × h world units, with its own glow map. trim: width of the gold foil border round its outline, in canvas pixels
function piece(draw, w, h, { trim = 0, thick = .014, glow = true } = {}) { // glow: false for sheets where nothing lights up
  const W = Math.round(w * S.U), H = Math.round(h * S.U), make = (mode, k = 1) => {
    const c = T.makeCanvas(Math.round(W * k), Math.round(H * k)), g = c.getContext('2d'); g.scale(k, k);
    const extra = draw(g, mode, W, H);
    return [trim ? S.foilTrim(c, mode, trim * k) : c, extra];
  };
  const [color, extra] = make('color', ART), [mask] = make('mask', ART * .5), [glowC] = glow ? make('glow', ART * .5) : [];
  const mesh = paperMesh({ map: upload(canvasTex(color)), mask: upload(canvasTex(mask, false)), glow: glowC && upload(canvasTex(glowC)) }, w, h, thick);
  mesh.userData = { extra, W, H, w, h };
  return mesh;
}
/* ---------------- table ---------------- */
{
  const c = T.makeCanvas(1024, 1024); T.drawWood(c.getContext('2d'));
  const tex = canvasTex(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 3);
  const table = new THREE.Mesh(new THREE.PlaneGeometry(36, 36), new THREE.MeshStandardMaterial({ map: tex, roughness: .62, metalness: 0 }));
  table.rotation.x = -Math.PI / 2; table.receiveShadow = true; scene.add(table);
}

/* ---------------- card base ---------------- */
const CW = 3.2, CH = 2.2;              // lid (= backdrop) size
const BASE_T = .09, BX = CW / 2 + .04, BZ0 = -1.2, BZ1 = 1.02;
const LID_Y = BASE_T + .075;           // height of the shut lid; the folded pieces lie flat under it
{
  const cols = [0xc9ac7a, 0xb21c23, 0xf1e2c4, 0xd4a648, 0xb21c23];
  const h = BASE_T / cols.length;
  cols.forEach((col, i) => {
    const inset = (i % 2) * .006;
    const m = new THREE.Mesh(new THREE.BoxGeometry(BX * 2 - inset * 2, h, BZ1 - BZ0 - inset * 2),
      new THREE.MeshStandardMaterial({ color: col, roughness: col === 0xd4a648 ? .35 : .85, metalness: col === 0xd4a648 ? 1 : 0 }));
    m.position.set(0, h * (i + .5), (BZ0 + BZ1) / 2); m.castShadow = m.receiveShadow = true; scene.add(m);
  });
}
function buildFloor() { // under the shut lid, so it belongs to the inside
  const fc = T.makeCanvas(1024, 704); S.floor(fc.getContext('2d'));
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(BX * 2 - .04, BZ1 - BZ0 - .04), new THREE.MeshStandardMaterial({ map: canvasTex(fc), roughness: .5 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, BASE_T + .0008, (BZ0 + BZ1) / 2); floor.receiveShadow = true; scene.add(floor);
}
// polished tiles: a soft mirror image of the scene laid over the floor. It only adds light, and stays faint so it can't glare.
const shine = new Reflector(new THREE.PlaneGeometry(BX * 2 - .12, BZ1 - BZ0 - .12), {
  textureWidth: 384, textureHeight: 384, multisample: 0,
  shader: {
    name: 'FloorShine',
    uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uAmt: { value: 0 } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 vP; varying vec2 vUv; void main(){ vUv=uv; vP=textureMatrix*vec4(position,1.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    // blurred a little, more towards the viewer, like waxed tiles rather than glass; capped so no highlight comes back white
    fragmentShader: `uniform sampler2D tDiffuse; uniform float uAmt; varying vec4 vP; varying vec2 vUv;
      void main(){ vec2 p=vP.xy/vP.w; float r=mix(.007,.002,vUv.y); vec3 c=vec3(0.);
        for(int i=0;i<12;i++){ float a=float(i)*2.4, q=sqrt(float(i)/12.); c+=min(texture2D(tDiffuse,p+vec2(cos(a),sin(a)*1.6)*q*r).rgb,vec3(1.)); }
        vec2 e=smoothstep(0.,.04,vUv)*smoothstep(0.,.04,1.-vUv);
        gl_FragColor=vec4(c/12.*uAmt*e.x*e.y,1.); }`,
  },
});
shine.material.transparent = true; shine.material.blending = THREE.AdditiveBlending; shine.material.depthWrite = false;
shine.rotation.x = -Math.PI / 2; shine.position.set(0, BASE_T + .0016, (BZ0 + BZ1) / 2); scene.add(shine);
{ // the scene moves slowly, so the mirror image is redrawn every fourth frame only
  const draw = shine.onBeforeRender; let n = 0;
  shine.onBeforeRender = (...a) => { if (n++ % 4 === 0) draw.apply(shine, a); };
}

/* ---------------- greeting note (slides out, unfolds) ---------------- */
const NW = 2.5, NH = NW * T.NOTE_PX[1] / T.NOTE_PX[0];
const note = new THREE.Group(); scene.add(note);
const NOTE_Z0 = -.4, NOTE_Z1 = 1.12;
const notePanelB = new THREE.Group(); notePanelB.position.set(0, .006, NH); note.add(notePanelB);
async function buildNote() {
  const A = paperPair(T.drawNoteA, ...T.NOTE_PX), B = paperPair(T.drawNoteB, ...T.NOTE_PX);
  const a = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), paperMat(A));
  a.rotation.x = -Math.PI / 2; a.position.set(0, .003, NH / 2); a.receiveShadow = true; a.castShadow = true; note.add(a);
  await rest();
  const b = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), paperMat(B));
  b.rotation.x = -Math.PI / 2; b.position.set(0, -.003, NH / 2); b.castShadow = true; b.receiveShadow = true;
  const bBack = new THREE.Mesh(new THREE.PlaneGeometry(NW, NH), paperMat(paperPair(T.drawNoteBack, ...T.NOTE_PX)));
  bBack.rotation.x = Math.PI / 2; bBack.position.set(0, -.0045, NH / 2);
  notePanelB.add(b, bBack);
  await rest();
  // a snapshot of the shop, taped beside the greeting
  const ph = piece(S.photo, .74, .5, { thick: 0 }), tape = new THREE.Mesh(new THREE.PlaneGeometry(.2, .065), new THREE.MeshStandardMaterial({ color: 0xf2a0a8, roughness: .7, transparent: true, opacity: .85 }));
  ph.rotation.set(-Math.PI / 2, 0, -.07); ph.position.set(.76, .011, NH * .54); note.add(ph);
  tape.position.set(0, .25, .003); tape.rotation.z = .12; ph.add(tape);
}

/* ---------------- pop-up pieces ---------------- */
// Works like a real 90° pop-up card: the lid is hinged at the back edge, and every piece inside
// is hinged on its own fold line and stands up in parallel with the lid.
const FOLDS = []; // { pivot, delay, z }
function standUp(mesh, x, z, delay) { // hinge a sheet on the floor
  const pivot = new THREE.Group(); mesh.position.set(x, mesh.userData.h / 2, 0); pivot.add(mesh);
  pivot.position.set(0, BASE_T + .001, z); scene.add(pivot); FOLDS.push({ pivot, delay, z }); return pivot;
}
const onSheet = (mesh, px, py) => { const u = mesh.userData; return new THREE.Vector3((px / u.W - .5) * u.w, (.5 - py / u.H) * u.h, 0); };

/* a string of bulbs: used on the cover, the sign, the wheel, the houses and the garland */
const haloTex = (() => {
  const c = T.makeCanvas(64, 64), g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return canvasTex(c);
})();
const haloMat = () => new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const BULB_SPEED = Math.PI * 2 / 2.4, BULB_STEP = Math.PI * 2 / 9; // one fade every 2.4 s, a wave every 9 bulbs
function bulbString(parent, pts, size, tints) { // pts: Vector3[]; a wave of light runs along them in order
  const n = pts.length, m = new THREE.Matrix4(), one = new THREE.Color(1, .8, .5);
  const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
  const halos = new THREE.InstancedMesh(new THREE.PlaneGeometry(size * 9, size * 9), haloMat(), n); halos.renderOrder = 10;
  pts.forEach((p, i) => { dots.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z)); halos.setMatrixAt(i, m.makeTranslation(p.x, p.y, p.z + .004)); dots.setColorAt(i, one); halos.setColorAt(i, one); });
  parent.add(dots, halos);
  const col = new THREE.Color();
  return (flash, dim = 1) => {
    for (let i = 0; i < n; i++) {
      const wave = reduceMotion ? .7 : (Math.sin(time * BULB_SPEED - i * BULB_STEP) + 1) / 2;
      const k = dim * Math.max(.22 + 2.3 * wave * wave, flash * 2.8); // low peak: bright bulbs washed out the stage
      const warm = Math.min(1, k / 1.6); // fades through amber, like a real filament
      if (tints) { const t = tints[i % tints.length], q = .6 + k * .7; col.setRGB(t[0] * q, t[1] * q, t[2] * q); }
      else col.setRGB(k, (.42 + .36 * warm) * k, (.1 + .35 * warm) * k);
      dots.setColorAt(i, col); halos.setColorAt(i, col.multiplyScalar(low ? .22 : .1));
    }
    dots.instanceColor.needsUpdate = halos.instanceColor.needsUpdate = true;
  };
}

const lid = new THREE.Group(); scene.add(lid);
// the cover: sheets stacked with gaps, so the window has real depth and its layers shift as the view moves
const COVER_UP = .115; // height of the red front sheet above the lid
const cover = new THREE.Group(), coverSheets = new THREE.Group(); cover.add(coverSheets); lid.add(cover);
cover.rotation.x = Math.PI; cover.position.set(0, CH / 2, -.012);
const onCover = (px, py) => new THREE.Vector3((px / S.COVER.W - .5) * CW, (.5 - py / S.COVER.H) * CH, 0);
let coverBulbs;
{
  const sheet = (draw, x0, y0, x1, y1, z, opt) => { // only the part of the cover this sheet needs, in pixels
    const m = piece((g, mode) => { g.translate(-x0, -y0); return draw(g, mode); }, (x1 - x0) / S.U, (y1 - y0) / S.U, opt);
    m.position.copy(onCover((x0 + x1) / 2, (y0 + y1) / 2)).setZ(z); coverSheets.add(m);
    m.material.alphaToCoverage = !low; return m; // smooth cut edges; needs the anti-aliasing that low-power mode drops
  };
  sheet(S.coverSky, 116, 56, 972, 590, 0, { thick: 0 });
  sheet(S.coverFar, 116, 300, 972, 580, .032);
  sheet(S.coverStreet, 116, 316, 972, 580, .062);
  sheet(S.coverIcing, 116, 48, 972, 596, .09, { glow: false });
  const front = sheet(S.coverFront, 0, 0, S.COVER.W, S.COVER.H, COVER_UP, { glow: false });
  sheet(S.coverTitle, 200, 110, 888, 360, COVER_UP + .012);
  sheet(S.coverRibbon, 150, 466, 938, 714, COVER_UP + .032, { glow: false });
  coverBulbs = bulbString(coverSheets, front.userData.extra.map(([x, y]) => onCover(x, y).setZ(COVER_UP + .006)), .0125);
  // the box's sides: layers of card, like the base
  const t = .03, h = COVER_UP - .016, bands = [[0, .45, 0xf1e2c4], [.45, .6, 0xc79a3e], [.6, 1, 0xb21c23]], walls = [];
  for (const [a, b, col] of bands) for (const [w, d, x, y] of [[CW, t, 0, (CH - t) / 2], [CW, t, 0, (t - CH) / 2], [t, CH, (CW - t) / 2, 0], [t, CH, (t - CW) / 2, 0]]) {
    const g = new THREE.BoxGeometry(w, d, h * (b - a)); g.translate(x, y, h * (a + b) / 2);
    const c = new THREE.Color(col), n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(Array.from({ length: n }, () => [c.r, c.g, c.b]).flat()), 3)); walls.push(g);
  }
  const box = new THREE.Mesh(mergeGeometries(walls), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 })); box.castShadow = box.receiveShadow = true; cover.add(box);
}
/* ---------------- the inside ---------------- */
// Everything hidden under the shut cover. It is built after the cover is on screen (see boot), so nobody waits for it
// behind the loading text. Until `built` is true the timeline leaves these parts alone.
const CREST_H = .66, WHEEL = { x: 1.08, y: .98, r: .45 }, wheelSpin = new THREE.Group(), gondolas = [], digits = [], hands = {};
let built = false, ornaments, crest, sign, cakeTower, tower, bakers, garland, signBulbs, wheelBulbs, towerBulbs, cakeBulbs, garlandBulbs;
async function buildInside() {
  restAt = 0; await rest();
  buildFloor(); await rest();
  const inside = piece(S.backdrop, CW, CH, { thick: 0 }); inside.position.y = CH / 2; lid.add(inside);
  await rest();
  ornaments = piece(S.ornaments, CW, 1.2); ornaments.position.set(0, CH - .66, .04); ornaments.visible = false; lid.add(ornaments);
  await rest();
  crest = new THREE.Group(); crest.visible = false; lid.add(crest);
  {
    const rays = piece(S.crestRays, 1.56, .78), loaf = piece(S.crest, 1.3, CREST_H);
    rays.position.set(0, .06, -.05); loaf.position.z = -.018; crest.add(rays, loaf);
  }
  await rest();
  sign = piece(S.sign, 1.72, .68, { thick: .03 }); sign.position.set(0, 1.75, .085); sign.visible = false; lid.add(sign);
  await rest();
  { const words = piece(S.signText, 1.72, .68, { thick: .02 }); words.position.z = .032; sign.add(words); }

  // the street, from the back to the front
  await rest();
  standUp(piece(S.skyline, 3.12, 1.22), 0, -1.07, .05);
  await rest();
  standUp(piece(S.street, 3.1, 1.0, { trim: 3 }), 0, -.93, .1);
  await rest();
  cakeTower = piece(S.cakeTower, .66, 1.38, { trim: 3 }); standUp(cakeTower, -1.16, -.76, .18);
  await rest();
  tower = piece(S.tower, S.TOWER.w / S.U, S.TOWER.h / S.U, { trim: 3, thick: .024 }); standUp(tower, 0, -.58, .25);
  await rest();
  standUp(piece(S.shop, .84, .46, { trim: 2 }), 1.12, -.6, .34);
  await rest();
  standUp(piece(S.counter, .86, .5, { trim: 2 }), 0, -.36, .4);
  await rest();
  standUp(piece(S.fence, 3.02, .36), 0, -.24, .45);
  await rest();
  const lampL = piece(S.lamp, .3, .95), lampR = lampL.clone();
  standUp(lampL, -1.47, .08, .5); standUp(lampR, 1.47, .08, .5);
  await rest();
  const bakerL = piece((g, m, W, H) => S.baker(g, m, W, H, 'whisk'), .42, .68, { trim: 2 }), bakerR = piece((g, m, W, H) => S.baker(g, m, W, H, 'cupcake'), .42, .68, { trim: 2 });
  bakers = [bakerL, bakerR]; standUp(bakerL, -.66, .1, .6); standUp(bakerR, .68, .14, .6);
  await rest();
  standUp(piece(S.cornerL, .62, .62, { trim: 3 }), -1.26, .32, .7); standUp(piece(S.cornerR, .58, .58, { trim: 3 }), 1.28, .32, .7);

  // bakery wheel: the legs stand up with the street, the rim turns, the gondolas stay level
  {
    const legs = piece(S.wheelLegs, .86, .98), p = standUp(legs, WHEEL.x, -.7, .3);
    const rim = piece(S.wheel, WHEEL.r * 2 + .06, WHEEL.r * 2 + .06); wheelSpin.add(rim); wheelSpin.position.set(WHEEL.x, WHEEL.y, .03); p.add(wheelSpin);
    await rest();
    const cars = [0, 1, 2, 3].map(i => piece((g, m, W, H) => S.gondola(g, m, W, H, i), .27, .3));
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2, g = i < 4 ? cars[i] : cars[i - 4].clone(), hang = new THREE.Group();
      g.position.y = -.08; g.scale.setScalar(.82); hang.position.set(Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, .025); hang.add(g); wheelSpin.add(hang); gondolas.push(hang);
    }
  }

  // 2027: iced cookies on sticks, they spring up one by one
  {
    const stick = new THREE.MeshStandardMaterial({ color: 0xf1e2c4, roughness: .6 }), root = new THREE.Vector3(.86, BASE_T, -.2);
    for (const [i, [ch, x, y, tilt]] of [['2', .53, .84, .15], ['0', .74, .92, .05], ['2', .96, .92, -.05], ['7', 1.17, .84, -.15]].entries()) {
      await rest();
      const g = new THREE.Group(); g.visible = false; g.position.copy(root); scene.add(g);
      const top = new THREE.Vector3(x - root.x, y - .1, i * .012), s = new THREE.Mesh(new THREE.CylinderGeometry(.007, .007, top.length(), 6), stick);
      s.position.copy(top).multiplyScalar(.5); s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().normalize()); s.castShadow = true;
      const d = piece((c, m, W, H) => S.digit(c, m, W, H, ch), .27, .33, { trim: 3, thick: .02 }); d.position.set(top.x, top.y + .1, top.z + .012); d.rotation.z = tilt;
      g.add(s, d); digits.push(g);
    }
  }

  // clock hands: chocolate, with a cherry-red second hand
  {
    const choc = new THREE.MeshStandardMaterial({ color: 0x3b1d12, roughness: .45 }), centre = onSheet(tower, S.TOWER.cx, S.TOWER.cy), R = S.TOWER.r / S.U;
    const mk = (len, w, mat, z) => {
      const geo = new THREE.BoxGeometry(w, len, .006); geo.translate(0, len / 2 - len * .15, 0);
      const m = new THREE.Mesh(geo, mat); m.position.set(centre.x, centre.y, z); m.castShadow = true; tower.add(m); return m;
    };
    hands.h = mk(R * .6, .026, choc, .012); hands.m = mk(R * .86, .018, choc, .018);
    hands.s = mk(R * .95, .007, new THREE.MeshStandardMaterial({ color: 0xc92127, roughness: .5 }), .024);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .012, 20), choc); cap.rotation.x = Math.PI / 2; cap.position.set(centre.x, centre.y, .03); tower.add(cap);
  }

  await rest();
  // bulbs: the sign, the wheel and a garland across the front
  signBulbs = bulbString(sign, sign.userData.extra.map(([x, y]) => onSheet(sign, x, y).setZ(.014)), .02);
  wheelBulbs = bulbString(wheelSpin, Array.from({ length: 24 }, (_, i) => { const a = i / 24 * Math.PI * 2; return new THREE.Vector3(Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r, .014); }), .0125);
  towerBulbs = bulbString(tower, tower.userData.extra.map(([x, y]) => onSheet(tower, x, y).setZ(.012)), .0135);
  cakeBulbs = bulbString(cakeTower, cakeTower.userData.extra.map(([x, y]) => onSheet(cakeTower, x, y).setZ(.01)), .0115);
  garland = new THREE.Group(); garland.visible = false; garland.position.set(0, BASE_T, .74); scene.add(garland);
  garlandBulbs = (() => {
    const P = [[-1.56, .3], [-.78, .13], [0, .26], [.78, .13], [1.56, .3]].map(([x, y]) => new THREE.Vector3(x, y, 0)), curve = new THREE.CatmullRomCurve3(P);
    garland.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, .005, 5), new THREE.MeshStandardMaterial({ color: 0x2b3a22, roughness: .8 })));
    const post = new THREE.MeshStandardMaterial({ color: 0xc8955a, roughness: .6 });
    for (const [x, h] of [[-1.56, .32], [0, .28], [1.56, .32]]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(.014, .014, h, 8), post); m.position.set(x, h / 2, 0); m.castShadow = true; garland.add(m); }
    return bulbString(garland, curve.getSpacedPoints(30).map(p => p.setY(p.y - .022)), .021, [[1, .16, .12], [1, .62, .2], [1, .3, .42], [.25, .8, .42]]);
  })();
  [lampL, lampR].forEach(l => { const m = new THREE.Mesh(new THREE.PlaneGeometry(.55, .55), haloMat()); m.material.color.setRGB(.34, .22, .1); m.renderOrder = 10; m.position.copy(onSheet(l, 51, 48)).setZ(.02); l.add(m); });
  await rest(); await buildNote(); await rest();
  await compile();
  bloom.enabled = !low; // nothing on the cover is bright enough to bloom, so its shaders can wait until here
  built = true;
}
// prepare the shaders in the background where the browser can (most can), instead of freezing on first use
async function compile() {
  const was = renderer.getRenderTarget(); renderer.setRenderTarget(composer.renderTarget1); // same output settings as the real drawing
  const done = renderer.compileAsync(scene, camera); renderer.setRenderTarget(was);
  await Promise.race([done, new Promise(r => setTimeout(r, 4000))]);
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
  new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, metalness: .3, roughness: .55 }), CF);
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
function coverTop(x, z) { // what a falling piece lands on: the ribbon, the street behind the window or the red sheet
  const px = (x / CW + .5) * S.COVER.W, py = (z - BZ0) / CH * S.COVER.H, { L, R, shoulder, bottom } = S.COVER;
  return .014 + (px > 160 && px < 928 && py > 480 && py < 705 ? COVER_UP + .034 : px > L && px < R && py > shoulder && py < bottom ? .068 : COVER_UP + .002);
}
function groundY(x, z) {
  if (Math.abs(x) < BX && z > BZ0 && z < BZ1) return openAmt < .5 ? LID_Y + coverTop(x, z) : BASE_T + .002;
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
composer.addPass(bloom); bloom.enabled = false; // switched on once the inside is built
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
  bloom.enabled = false; shine.visible = false;
  for (const m of coverSheets.children) if (m.material.alphaToCoverage) { m.material.alphaToCoverage = false; m.material.needsUpdate = true; }
  renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = true;
  resize(); document.documentElement.dataset.low = '1';
}
if (low) queueMicrotask(goLow);

/* ---------------- camera framing ---------------- */
const VIEWS = {
  closed: { target: new THREE.Vector3(0, .05, -.1), dir: new THREE.Vector3(.08, 1, .62).normalize(), half: [2.0, 1.7] },
  open: { target: new THREE.Vector3(0, 1.3, 0), dir: new THREE.Vector3(0, .32, 1).normalize(), half: [1.74, 1.9] },
  note: { target: new THREE.Vector3(0, .82, .6), dir: new THREE.Vector3(0, .46, 1).normalize(), half: [1.74, 2.5] },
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
let wantOpen = false, midnightDone = false, uiShown = false, nextLaunch = 0;
const TL = { cam: 4.2, lid: [.5, 3.0], crest: [3.5, .9], digits: 3.9, garland: [3.6, .9], count: 5.6, step: 1.0, slide: [12.2, 1.8], unfold: [14.2, 2.2], ui: 16.8, close: 2.6 };
const MIDNIGHT = TL.count + 5 * TL.step;
const pointer = new THREE.Vector2(), pointerS = new THREE.Vector2();

function foldAt(t) {
  const up = easeIO(win(t, TL.lid[0], TL.lid[1])), settle = t > TL.lid[0] + TL.lid[1] ? Math.sin(time * 1.3) * .005 : 0;
  lid.rotation.x = Math.PI / 2 * (1 - up) + settle;
  lid.position.set(0, lerp(LID_Y, BASE_T + .001, up), BZ0 + .02);
  FOLDS.forEach(({ pivot, delay }, i) => { // each fold follows a little later than the lid, never ahead of it
    const t0 = TL.lid[0] + delay, k = easeIO(win(t, t0, TL.lid[1])) + .035 * Math.sin(Math.PI * win(t, t0 + TL.lid[1] * .86, .7)); // a small bounce at the end
    pivot.rotation.x = Math.PI / 2 * (1 - k) + settle * Math.sin(i * 2.1);
    pivot.visible = up > .01; // tips must not peek out of a shut card
  });
  // draw only the side of the lid that can be seen
  coverSheets.visible = up < .97; if (!built) return;
  sign.visible = ornaments.visible = up > .003;
  // extras that would stick out of a shut card come up afterwards
  const c = easeBack(win(t, ...TL.crest)); crest.visible = c > 0; crest.position.y = lerp(CH - CREST_H / 2 - .1, CH + CREST_H / 2 - .03, c);
  digits.forEach((g, i) => { const k = easeBack(win(t, TL.digits + i * .16, .7)); g.visible = k > 0; g.scale.setScalar(Math.max(k, .001)); g.rotation.z = Math.sin(time * 1.1 + i * 1.3) * .03 * k; });
  const g = easeBack(win(t, ...TL.garland)); garland.visible = g > 0; garland.scale.y = Math.max(g, .001);
  wheelSpin.rotation.z = -time * .22; gondolas.forEach((h, i) => { h.rotation.z = -wheelSpin.rotation.z + Math.sin(time * 1.6 + i) * .06; });
  bakers.forEach((m, i) => { m.rotation.z = Math.sin(time * 1.9 + i * 2) * .035; });
}
function clockAt(t) {
  if (!built) return;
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
  foldAt(t);
  openAmt = easeIO(win(t, TL.lid[0], TL.lid[1]));
  viewAt(easeIO(win(t, 0, TL.cam)), easeIO(win(t, TL.slide[0], TL.unfold[0] + TL.unfold[1] - TL.slide[0])), camPos, camTgt);
  clockAt(t);
  noteAt(t);
  stageLight.intensity = lerp(0, 3.2, easeIO(win(t, 1.2, 3)));
  glow.intensity = lerp(0, .6, win(t, 1.5, 3));
  shine.material.uniforms.uAmt.value = .4 * win(t, 1.6, 2); shine.visible = !low && t > 1.6;
}

function openCard() {
  if (state !== 'closed') return;
  countStep('2-tap-card', '2. แตะเปิดการ์ด');
  if (!built) { // tapped before the inside is ready: say so, and open as soon as it is
    wantOpen = true; $('openBtn').textContent = 'กำลังเปิดการ์ด…'; $('openBtn').setAttribute('aria-busy', 'true'); return;
  }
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
let visible = true, redraw = true; // redraw: the cover needs a new picture (first one, or the screen changed size)
new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: .02 }).observe($('stage'));
document.addEventListener('visibilitychange', () => { if (document.hidden) music.on && music.ctx.suspend(); else music.on && music.ctx.resume(); });

function resize() {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  renderer.setSize(w, h, false); composer.setSize(w, h);
  bloom.resolution.set(w / 2, h / 2);
  camera.aspect = w / h; camera.updateProjectionMatrix();
  VIEWS.note.target.y = camera.aspect < .7 ? .66 : .82; // on phones the scene sits higher, so the letter clears the buttons
  fwMat.uniforms.uScale.value = h * renderer.getPixelRatio() / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  redraw = true;
  const d = fitDist(...VIEWS.open.half); scene.fog.near = d + 3; scene.fog.far = d + 16;
}
// follows the canvas itself, not just the window: Safari can start this script before the stylesheet has given the canvas its size
new ResizeObserver(() => { if (canvas.width !== Math.floor(canvas.clientWidth * renderer.getPixelRatio()) || canvas.height !== Math.floor(canvas.clientHeight * renderer.getPixelRatio())) resize(); }).observe(canvas);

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
  // while the inside is being built the cover stands still: on a slow phone every extra frame makes that wait longer
  if (!built && !redraw) return; redraw = false;
  clock.update(); if (!visible) return;
  const raw = clock.getDelta();
  // the cap keeps big jumps out of the physics; 1/10 s lets the show keep real time even at ~10 fps
  const dt = Math.min(raw, 1 / 10); time += dt;
  if (built && !low && fpsChecks < 8 && raw < .25 && !FULL) { // ignore one-off stalls (shader compile, tab switch)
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

  // marquee bulbs: a wave of light runs round the sign, each bulb fading right down and coming back; all light up at midnight
  const flash = midnightDone ? Math.max(0, 1 - (tOpen - MIDNIGHT) / 1.5) : 0;
  if (coverSheets.visible) coverBulbs(0, .6);
  if (built) { signBulbs(flash); wheelBulbs(flash, .7); garlandBulbs(flash); towerBulbs(flash, .75); cakeBulbs(flash, .75); }

  // a soft band of light glides over the gold, a little more as the finger moves
  if (!reduceMotion) scene.environmentRotation.y = Math.sin(time * .32) * .5 + pointerS.x * .25;

  // the camera follows the finger a touch
  pointerS.lerp(pointer, .05);
  camera.position.copy(camPos).add(new THREE.Vector3(pointerS.x * .35 + Math.sin(time * .35) * .08, -pointerS.y * .2 + Math.sin(time * .5) * .05, 0));
  camera.lookAt(camTgt);

  composer.render();
}

/* ---------------- boot ---------------- */
async function boot() {
  resize(); scatterConfetti(); applyTimeline(0); camera.position.copy(camPos); camera.lookAt(camTgt);
  await compile(); // the loading text keeps moving meanwhile
  frame();
  requestAnimationFrame(() => $('loading').classList.add('gone'));
  await buildInside();
  const q = new URLSearchParams(location.search), at = q.get('at'); // preview helper: ?at=8 jumps into the timeline
  if (at !== null) { openCard(); tOpen = +at; if (tOpen > MIDNIGHT) { midnightDone = false; tOpen = Math.max(tOpen, MIDNIGHT); } }
  else if (wantOpen) openCard();
  if (q.has('freeze')) window.__freeze = true;
}
boot();
