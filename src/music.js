// Music-box "Auld Lang Syne" (traditional, public domain), synthesised with Web Audio.
// No samples, no vocals. On by default; starts with the visitor's first tap (browsers block sound before that).

const N = { G3: 196, A3: 220, B3: 246.94, C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25 };
// [note, beats]  (time signature 4/4, pickup on "Should")
const MELODY = [
  ['G3', 1],
  ['C4', 1.5], ['C4', .5], ['C4', 1], ['E4', 1],
  ['D4', 1.5], ['C4', .5], ['D4', 1], ['E4', 1],
  ['C4', 1.5], ['C4', .5], ['E4', 1], ['G4', 1],
  ['A4', 3], ['A4', 1],
  ['G4', 1.5], ['E4', .5], ['E4', 1], ['C4', 1],
  ['D4', 1.5], ['C4', .5], ['D4', 1], ['E4', 1],
  ['C4', 1.5], ['A3', .5], ['A3', 1], ['G3', 1],
  ['C4', 3], ['A4', 1],
  ['G4', 1.5], ['E4', .5], ['E4', 1], ['C4', 1],
  ['D4', 1.5], ['C4', .5], ['D4', 1], ['A4', 1],
  ['G4', 1.5], ['E4', .5], ['E4', 1], ['G4', 1],
  ['A4', 3], ['C5', 1],
  ['G4', 1.5], ['E4', .5], ['E4', 1], ['C4', 1],
  ['D4', 1.5], ['C4', .5], ['D4', 1], ['E4', 1],
  ['C4', 1.5], ['A3', .5], ['A3', 1], ['G3', 1],
  ['C4', 4],
];
// one bass note per bar (C major, F, G)
const BASS = [null, 'C', 'G', 'C', 'F', 'C', 'G', 'F', 'C', 'C', 'G', 'C', 'F', 'C', 'G', 'F', 'C'];
const BASS_HZ = { C: 130.81, F: 174.61, G: 98.0 };
const BPM = 80;
const FULL = 1.2; // master gain with the slider at 100%; the default 50% gives .6

export class MusicBox {
  constructor() { this.ctx = null; this.on = false; this.timer = null; this.level = .5; }
  ensure() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.master = this.ctx.createGain(); this.master.gain.value = .0;
      const rev = this.ctx.createConvolver(); rev.buffer = this.impulse(1.8);
      const wet = this.ctx.createGain(); wet.gain.value = .28;
      this.master.connect(this.ctx.destination); this.master.connect(rev); rev.connect(wet); wet.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  }
  impulse(sec) {
    const len = this.ctx.sampleRate * sec, b = this.ctx.createBuffer(2, len, this.ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    return b;
  }
  tine(freq, t, dur, vol = .22) { // music-box tine: sine + bright partial, fast attack, long decay
    const c = this.ctx, g = c.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .005); g.gain.exponentialRampToValueAtTime(.0008, t + Math.max(.9, dur * 1.6));
    for (const [mul, v] of [[1, 1], [2, .28], [5.4, .09]]) {
      const o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.value = freq * mul; og.gain.value = v;
      o.connect(og); og.connect(g); o.start(t); o.stop(t + Math.max(1, dur * 1.7));
    }
    g.connect(this.bus || this.master);
  }
  schedule() {
    if (this.bus) this.bus.disconnect();
    this.bus = this.ctx.createGain(); this.bus.connect(this.master);
    const c = this.ctx, beat = 60 / BPM; let t = c.currentTime + .15, bar = 0, inBar = 0;
    for (const [n, b] of MELODY) {
      this.tine(N[n] * 2, t, b * beat);
      if (inBar === 0 && BASS[bar]) this.tine(BASS_HZ[BASS[bar]], t, 4 * beat, .12);
      t += b * beat; inBar += b;
      if (bar === 0 && inBar >= 1) { bar = 1; inBar = 0; } else if (inBar >= 4) { bar++; inBar -= 4; }
    }
    const total = (t - c.currentTime) * 1000;
    this.timer = setTimeout(() => this.on && this.schedule(), total + 1200);
  }
  chime(count = 3) { // midnight bell
    if (!this.on) return;
    const t0 = this.ctx.currentTime;
    for (let i = 0; i < count; i++) { this.tine(523.25, t0 + i * .7, 2.5, .25); this.tine(659.25, t0 + i * .7 + .01, 2.5, .12); }
  }
  pop() { // soft firework pop
    if (!this.on) return;
    const c = this.ctx, t = c.currentTime, len = c.sampleRate * .5, b = c.createBuffer(1, len, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = 900 + Math.random() * 600; g.gain.value = .35;
    s.connect(f); f.connect(g); g.connect(this.master); s.start(t);
  }
  fade(to, tau) { this.master.gain.setTargetAtTime(to, this.ctx.currentTime, tau); }
  setLevel(v) { // 0..1, the slider
    this.level = v;
    if (this.on) this.fade(FULL * v, .03);
  }
  start() {
    this.ensure(); this.on = true;
    this.fade(FULL * this.level, .2);
    clearTimeout(this.timer); this.schedule();
  }
  stop() {
    this.on = false; clearTimeout(this.timer); if (this.bus) { this.bus.disconnect(); this.bus = null; }
    if (this.ctx) { this.fade(0, .1); setTimeout(() => !this.on && this.ctx.suspend(), 600); }
  }
}
