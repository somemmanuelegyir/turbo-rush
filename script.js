/* =====================================================================
   TURBO RUSH - Ultimate Racing Game
   Plain JavaScript + Canvas 2D + Web Audio. No libraries, works offline.
   ===================================================================== */
(function () {
'use strict';

/* ---------- 1. HELPERS ---------- */
const $ = id => document.getElementById(id);
const $$ = sel => Array.from(document.querySelectorAll(sel));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const TAU = Math.PI * 2;
function seeded(seed) { return function () { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }; }
function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { const x = hexRgb(a), y = hexRgb(b); return 'rgb(' + x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',') + ')'; }
function makeCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
function fmtTime(s) { const m = Math.floor(s / 60), r = s - m * 60; return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1); }
function ordinal(n) { return n + (['th', 'st', 'nd', 'rd'][n % 10 < 4 && (n % 100 < 11 || n % 100 > 13) ? n % 10 : 0]); }

/* ---------- 2. GAME DATA ---------- */
const CARS = [
  { id: 'falcon', name: 'Falcon GT', price: 0, color: '#e0262f', top: 235, accel: 62, handling: 2.35, brake: 170, nitro: 1.28, w: 1.0, h: 1.0, wing: 1, desc: 'A balanced starter coupe that forgives mistakes.' },
  { id: 'viper', name: 'Viper RS', price: 1500, color: '#1769e8', top: 255, accel: 72, handling: 2.55, brake: 185, nitro: 1.3, w: 1.02, h: 0.95, wing: 0, desc: 'Light and sharp. Loves tight bends.' },
  { id: 'thunder', name: 'Thunder X', price: 3500, color: '#f2b705', top: 280, accel: 80, handling: 2.45, brake: 200, nitro: 1.32, w: 1.06, h: 0.98, wing: 2, desc: 'Muscle power with a tall racing wing.' },
  { id: 'phantom', name: 'Phantom V8', price: 7000, color: '#5b2bb5', top: 300, accel: 90, handling: 2.8, brake: 220, nitro: 1.33, w: 1.05, h: 0.9, wing: 1, desc: 'Low, wide and planted at high speed.' },
  { id: 'aurora', name: 'Aurora S', price: 12000, color: '#e9eef5', top: 322, accel: 100, handling: 3.05, brake: 245, nitro: 1.34, w: 1.04, h: 0.88, wing: 0, desc: 'Precision machine with superb brakes.' },
  { id: 'inferno', name: 'Inferno Hyper', price: 20000, color: '#ff6a00', top: 350, accel: 116, handling: 3.2, brake: 265, nitro: 1.36, w: 1.1, h: 0.86, wing: 2, desc: 'The fastest car in the garage.' }
];

const TRACKS = [
  { id: 'neon', name: 'Neon City', desc: 'Night streets, towers and streetlights.', seed: 11, curve: 3.2, hill: 14, night: true, weather: ['clear', 'rain', 'clear', 'fog'],
    sky: ['#050719', '#17123f', '#4a2270'], sky2: ['#02030d', '#0a0b28', '#1d1650'], fog: '#1c1446', grass: ['#141a2c', '#171e33'], road: ['#2b2d38', '#30323e'], rumble: ['#27d9ff', '#ff2e88'], far: '#171040', barrier: 'concrete',
    props: ['building', 'building', 'building', 'tree', 'billboard'] },
  { id: 'coast', name: 'Palm Coast', desc: 'Sunny seaside highway with palms.', seed: 23, curve: 3.8, hill: 18, night: false, weather: ['clear', 'clear', 'rain', 'clear'],
    sky: ['#1273d6', '#58b4f0', '#cdeefe'], sky2: ['#2a3f93', '#e5788a', '#ffd197'], fog: '#bfe3f2', grass: ['#d9be7c', '#d1b470'], water: ['#1b8fc4', '#1883b6'], road: ['#55585f', '#5b5e66'], rumble: ['#ffffff', '#d62d35'], far: '#4f8fa8', barrier: 'rail',
    props: ['palm', 'palm', 'palm', 'house', 'billboard', 'tree'] },
  { id: 'desert', name: 'Desert Sunset', desc: 'Long fast straights through red rock.', seed: 37, curve: 2.8, hill: 28, night: false, weather: ['clear', 'dust', 'clear', 'clear'],
    sky: ['#3b2a78', '#e2605a', '#ffc56e'], sky2: ['#120d38', '#6b2b66', '#e0704f'], fog: '#e59a6b', grass: ['#c4713d', '#ba6936'], road: ['#4d4448', '#534a4e'], rumble: ['#f5e6c8', '#8c2f23'], far: '#8b3d49', barrier: 'rail',
    props: ['cactus', 'cactus', 'rock', 'rock', 'billboard'] },
  { id: 'alpine', name: 'Alpine Pass', desc: 'Snowy mountains, hills and sharp turns.', seed: 51, curve: 4.4, hill: 40, night: false, weather: ['snow', 'clear', 'fog', 'snow'],
    sky: ['#4a6f9e', '#93b6d6', '#e4eef7'], sky2: ['#25375f', '#6f7fa8', '#d3c6d8'], fog: '#d5e2ee', grass: ['#e9f0f7', '#dde7f1'], road: ['#50545d', '#565a64'], rumble: ['#ffffff', '#1c5fb0'], far: '#7d96b3', barrier: 'rail',
    props: ['pine', 'pine', 'pine', 'rock', 'billboard'] }
];

const CAREER = [];
(function () {
  const names = ['Rookie Run', 'City Sprint', 'Coast Clash', 'Dune Dash', 'Frost Duel', 'Midnight Cup', 'Tide Masters', 'Canyon Fury', 'Summit Chase', 'Neon Elite', 'Sunset Showdown', 'Grand Final'];
  const order = [0, 0, 1, 2, 3, 0, 1, 2, 3, 0, 2, 3];
  names.forEach((n, i) => CAREER.push({ name: n, track: order[i], km: +(2 + i * 0.3).toFixed(1), rivals: Math.min(7, 3 + Math.floor(i / 2)),
    speed: 188 + i * 12.5, traffic: 3 + Math.floor(i * 0.8), hazard: 0.2 + i * 0.07, reward: 700 + i * 220 }));
})();

const KM = 144000;          // road units in one kilometre
const KMH = KM / 3600;      // km/h  -> road units per second
const SEG = 200;            // segment length
const ROAD = 2000;          // half road width
const CAM_H = 1000;
const CAM_D = 0.84;
const PLAYER_Z = CAM_H * CAM_D;
const CAR_LEN = 360;

/* ---------- 3. SAVE DATA ---------- */
const SAVE_KEY = 'turboRush.save.v1';
const DEFAULTS = {
  coins: 500, owned: ['falcon'], car: 'falcon', track: 0, weather: 'auto', career: 0, stars: [], medals: {}, ghosts: {},
  set: { music: true, sfx: true, volMusic: 55, volSfx: 80, gyro: false, sens: 100, auto: false, vibrate: true, fullscreen: true, quality: 'auto' },
  stats: { races: 0, wins: 0, dist: 0, earned: 0, topSpeed: 0, nearMiss: 0, crashes: 0, bestEndless: 0, bestScore: 0, bestTraffic: 0, time: 0, best: {} }
};
let save = load();
function load() {
  const d = JSON.parse(JSON.stringify(DEFAULTS));
  try {
    const s = JSON.parse(localStorage.getItem(SAVE_KEY));
    if (s) { Object.assign(d.set, s.set); Object.assign(d.stats, s.stats); for (const k in s) if (k !== 'set' && k !== 'stats') d[k] = s[k]; }
  } catch (e) { /* storage unavailable: play without saving */ }
  return d;
}
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }
const carById = id => CARS.find(c => c.id === id) || CARS[0];

/* ---------- 4. AUDIO (everything is synthesised) ---------- */
const Sound = {
  ctx: null, gear: 1, step: 0, nextNote: 0, racing: false,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const c = this.ctx = new AC();
    this.master = c.createDynamicsCompressor(); this.master.connect(c.destination);
    this.sfx = c.createGain(); this.sfx.connect(this.master);
    this.music = c.createGain(); this.music.connect(this.master);
    const len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.noise = buf;
    // engine: three oscillators -> distortion -> low-pass filter
    this.engGain = c.createGain(); this.engGain.gain.value = 0;
    this.engFilter = c.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 500;
    const shaper = c.createWaveShaper(), curve = new Float32Array(256);
    for (let i = 0; i < 256; i++) { const x = i / 128 - 1; curve[i] = Math.tanh(x * 2.5); }
    shaper.curve = curve;
    shaper.connect(this.engFilter); this.engFilter.connect(this.engGain); this.engGain.connect(this.sfx);
    this.osc = [['sawtooth', 1, .35], ['square', .5, .3], ['sawtooth', 1.51, .15]].map(a => {
      const o = c.createOscillator(), g = c.createGain(); o.type = a[0]; g.gain.value = a[2];
      o.connect(g); g.connect(shaper); o.start(); return { o: o, m: a[1] };
    });
    this.screech = this.loop('bandpass', 2300, 9);
    this.boost = this.loop('bandpass', 900, 1.2);
    this.wind = this.loop('lowpass', 600, .7);
    this.rain = this.loop('highpass', 2500, .5);
    this.volumes();
    setInterval(() => this.schedule(), 30);
  },
  loop(type, freq, q) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; f.Q.value = q; g.gain.value = 0;
    s.connect(f); f.connect(g); g.connect(this.sfx); s.start();
    return { f: f, g: g };
  },
  volumes() {
    if (!this.ctx) return;
    const s = save.set;
    this.sfx.gain.value = s.sfx ? s.volSfx / 100 : 0;
    this.music.gain.value = s.music ? s.volMusic / 100 * .5 : 0;
  },
  set(param, v, t) { param.setTargetAtTime(v, this.ctx.currentTime, t || .05); },
  engine(speedPct, throttle, nitro, screech, rainAmt) {
    if (!this.ctx) return;
    const gears = [0, .16, .3, .45, .62, .8, 1.5];
    let g = 1; while (g < 6 && speedPct > gears[g]) g++;
    const rpm = clamp(.25 + .75 * (speedPct - gears[g - 1]) / (gears[g] - gears[g - 1]), .22, 1.15);
    if (g !== this.gear) { if (g > this.gear && this.racing) this.shift(); this.gear = g; }
    const f = 42 + rpm * 120 + g * 7;
    this.osc.forEach(o => this.set(o.o.frequency, f * o.m, .04));
    this.set(this.engFilter.frequency, 350 + rpm * 1500 + (throttle ? 900 : 0));
    this.set(this.engGain.gain, this.racing ? .11 + rpm * .09 + (throttle ? .07 : 0) : 0, .08);
    this.set(this.screech.g.gain, this.racing ? screech * .22 : 0, .04);
    this.set(this.boost.g.gain, this.racing && nitro ? .45 : 0, .08);
    this.set(this.boost.f.frequency, nitro ? 1700 : 500, .5);
    this.set(this.wind.g.gain, this.racing ? speedPct * speedPct * .16 : 0, .1);
    this.set(this.rain.g.gain, this.racing ? rainAmt * .12 : 0, .3);
  },
  silence() {
    if (!this.ctx) return;
    this.racing = false;
    [this.engGain, this.screech.g, this.boost.g, this.wind.g, this.rain.g].forEach(g => this.set(g.gain, 0, .04));
  },
  tone(freq, dur, type, vol, end, dest, when) {
    if (!this.ctx) return;
    const c = this.ctx, t = when || c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (end) o.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(vol || .2, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(dest || this.sfx); o.start(t); o.stop(t + dur + .02);
  },
  burst(dur, type, freq, vol, end, dest, when) {
    if (!this.ctx) return;
    const c = this.ctx, t = when || c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, t);
    if (end) f.frequency.exponentialRampToValueAtTime(end, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.sfx); s.start(t, Math.random()); s.stop(t + dur + .02);
  },
  shift() { this.burst(.13, 'bandpass', 1800, .22, 500); this.tone(150, .09, 'square', .09, 60); },
  crash(power) { this.burst(.55, 'lowpass', 2600, .7 * power, 100); this.tone(120, .35, 'sawtooth', .35 * power, 30); this.burst(.15, 'highpass', 3000, .3 * power); },
  boostStart() { this.burst(.8, 'bandpass', 300, .6, 4000); this.tone(90, .6, 'sawtooth', .2, 380); },
  coin() { this.tone(988, .08, 'square', .09); if (this.ctx) this.tone(1319, .18, 'square', .09, 0, null, this.ctx.currentTime + .07); },
  beep(go) { this.tone(go ? 880 : 440, go ? .6 : .22, 'square', .2); },
  whoosh() { this.burst(.3, 'bandpass', 500, .35, 2200); },
  click() { this.tone(700, .05, 'triangle', .15, 400); },
  fanfare(win) {
    if (!this.ctx) return;
    (win ? [523, 659, 784, 1047, 784, 1047] : [392, 330, 262]).forEach((f, i) => this.tone(f, .35, 'square', .14, 0, null, this.ctx.currentTime + i * .14));
  },
  // background music: 4-chord synth loop scheduled a little ahead of time
  schedule() {
    const c = this.ctx;
    if (!c || c.state !== 'running' || !save.set.music) return;
    if (this.nextNote < c.currentTime) this.nextNote = c.currentTime + .05;
    const spb = 60 / (this.racing ? 138 : 108) / 4;
    while (this.nextNote < c.currentTime + .15) {
      const s = this.step % 16, bar = Math.floor(this.step / 16) % 8, t = this.nextNote, m = this.music;
      const root = [110, 87.31, 130.81, 98][bar % 4];
      const chord = [[1, 1.189, 1.498], [1, 1.26, 1.498], [1, 1.26, 1.498], [1, 1.26, 1.498]][bar % 4];
      if (s % 4 === 0) this.tone(150, .18, 'sine', .55, 40, m, t);
      if (this.racing && (s === 4 || s === 12)) this.burst(.15, 'bandpass', 1900, .35, 0, m, t);
      if (s % 2 === 1 || (this.racing && s % 4 === 2)) this.burst(.04, 'highpass', 7000, .14, 0, m, t);
      if (s % 4 !== 0) this.tone(root / (s % 8 === 6 ? .5 : 1), spb * .9, 'sawtooth', .13, 0, m, t);
      if (s % 2 === 0 && (this.racing ? bar > 1 : true)) this.tone(root * 4 * chord[[0, 1, 2, 1, 2, 0, 1, 2][s / 2]], spb * 1.7, this.racing ? 'square' : 'triangle', .05, 0, m, t);
      if (s === 0) chord.forEach(k => this.tone(root * 2 * k, spb * 15, 'triangle', .06, 0, m, t));
      this.nextNote += spb; this.step++;
    }
  }
};

/* ---------- 5. 3D CAR MODELS (small software renderer) ---------- */
function carModel(opt) {
  const faces = [], W = opt.w || 1, H = opt.h || 1, type = opt.type || 'sport', paint = opt.color;
  function face(pts, color, kind, bias) { faces.push({ p: pts, c: color, k: kind || 'matte', b: bias || 0 }); }
  function box(x, y, z, w, h, d, color, kind, bias) {
    const a = x - w / 2, b = x + w / 2, c = y, e = y + h, f = z - d / 2, g = z + d / 2;
    face([[a, c, f], [a, e, f], [b, e, f], [b, c, f]], color, kind, bias);
    face([[b, c, g], [b, e, g], [a, e, g], [a, c, g]], color, kind, bias);
    face([[a, c, g], [a, e, g], [a, e, f], [a, c, f]], color, kind, bias);
    face([[b, c, f], [b, e, f], [b, e, g], [b, c, g]], color, kind, bias);
    face([[a, e, f], [a, e, g], [b, e, g], [b, e, f]], color, kind, bias);
  }
  // lofted shell: every station is [z, halfBottom, halfMiddle, halfTop, yBottom, yMiddle, yTop]
  function loft(st, colors, kinds, caps) {
    const ring = s => [[-s[1] * W, s[4], s[0]], [-s[2] * W, s[5], s[0]], [-s[3] * W, s[6], s[0]], [s[3] * W, s[6], s[0]], [s[2] * W, s[5], s[0]], [s[1] * W, s[4], s[0]]];
    for (let i = 0; i < st.length - 1; i++) {
      const a = ring(st[i]), b = ring(st[i + 1]);
      for (let j = 0; j < 5; j++) {
        const col = typeof colors === 'function' ? colors(i, j) : colors, kd = typeof kinds === 'function' ? kinds(i, j) : kinds;
        face([a[j], b[j], b[j + 1], a[j + 1]], col, kd);
      }
    }
    if (caps) { face(ring(st[0]), caps, 'paint'); face(ring(st[st.length - 1]).reverse(), caps, 'paint'); }
  }
  let rearZ = -2.15, frontZ = 2.2, lampY = .68, noseY = .5, wheelR = .39;
  if (type === 'sport') {
    loft([[-2.15, .82, .94, .80, .34, .62, .84 * H], [-1.75, .90, 1.04, .82, .24, .62, .90 * H], [-1.0, .92, 1.06, .78, .22, .62, .88 * H],
      [0, .90, .96, .76, .22, .56, .78 * H], [.9, .92, 1.00, .74, .22, .54, .74 * H], [1.55, .90, 1.03, .70, .23, .54, .70], [2.2, .74, .84, .56, .28, .44, .54]], paint, 'paint', paint);
    loft([[-1.5, .74, .74, .60, .84 * H, .86 * H, .88 * H], [-.75, .76, .70, .54, .84 * H, 1.08 * H, 1.28 * H], [.15, .76, .70, .54, .76 * H, 1.04 * H, 1.26 * H], [1.0, .70, .68, .60, .72 * H, .73 * H, .75 * H]],
      (i, j) => (i === 1 && j === 2) ? paint : (j === 2 ? '#14304d' : '#101d30'), (i, j) => (i === 1 && j === 2) ? 'paint' : 'glass');
  } else if (type === 'sedan') {
    loft([[-2.1, .86, .92, .84, .38, .7, .95], [-1.4, .9, .98, .84, .28, .68, .96], [1.1, .9, .98, .8, .28, .64, .9], [2.15, .8, .86, .66, .32, .52, .68]], paint, 'paint', paint);
    loft([[-1.5, .8, .78, .64, .95, .98, .99], [-.9, .82, .76, .62, .95, 1.25, 1.5], [.5, .82, .76, .62, .9, 1.22, 1.48], [1.2, .78, .74, .66, .88, .9, .91]],
      (i, j) => (i === 1 && j === 2) ? paint : '#16283f', (i, j) => (i === 1 && j === 2) ? 'paint' : 'glass');
    lampY = .76; noseY = .6;
  } else if (type === 'van') {
    loft([[-2.2, .94, 1.0, .9, .4, 1.0, 1.2], [1.4, .94, 1.0, .9, .4, 1.0, 1.2], [2.2, .88, .94, .8, .4, .8, 1.0]], paint, 'paint', paint);
    loft([[-2.19, .9, .88, .76, 1.2, 1.75, 2.0], [1.1, .9, .88, .76, 1.2, 1.75, 2.0], [1.75, .86, .84, .76, 1.1, 1.15, 1.2]], (i, j) => j === 2 ? paint : (i === 0 && j % 4 === 0 ? paint : '#1a2c45'), (i, j) => j === 2 ? 'paint' : 'glass', '#d8dde6');
    box(0, 1.35, -2.22, 1.4, .45, .03, '#152238', 'glass', .15);
    box(0, .95, -2.23, 1.9, .12, .02, '#ffb020', 'matte', .2);
    rearZ = -2.2; lampY = .82; noseY = .65;
  } else { // truck
    box(0, .75, -.7, 2.2, 1.9, 4.0, paint, 'paint');
    box(0, .55, -.6, 1.9, .22, 4.2, '#22252d');
    box(0, .55, 2.25, 2.15, 1.7, 1.3, '#c9ced8', 'paint');
    box(0, 1.45, 2.92, 1.8, .6, .04, '#16283f', 'glass', .1);
    box(0, .8, -2.72, .06, 1.8, .02, '#222', 'matte', .2);
    box(0, 1.55, -2.72, 1.9, .14, .02, '#ffffff', 'matte', .2);
    rearZ = -2.7; frontZ = 2.9; lampY = .66; noseY = .75; wheelR = .46;
  }
  // rear details
  const rz = rearZ - .03;
  [-1, 1].forEach(s => {
    box(s * .6 * W, lampY, rz, .38 * W, .13, .05, '#ff1830', 'light', .35);
    box(s * .6 * W, lampY + .035, rz - .03, .22 * W, .05, .02, '#ff9aa5', 'light', .4);
    box(s * .55 * W, .34, rz, .22, .15, .08, '#c3c9d4', 'paint', .35);
    box(s * .55 * W, .37, rz - .05, .14, .09, .02, '#07080a', 'matte', .45);
    // headlights, grille side vents and mirrors
    box(s * .55 * W, noseY - .05, frontZ + .01, .34, .1, .05, '#fff6cf', 'light', .35);
    box(s * (type === 'sport' ? .88 : 1.04) * W, type === 'sport' ? .72 * H : 1.05, .8, .22, .1, .14, paint, 'paint', .1);
  });
  box(0, .27, rearZ, 1.1 * W, .2, .1, '#15171d', 'matte', .25);
  box(0, lampY - .2, rz, .56, .15, .02, '#f2f4f8', 'light', .4);
  box(0, noseY - .22, frontZ, .9, .14, .05, '#0b0d12', 'matte', .3);
  if (type === 'sport') {
    box(0, lampY + .04, rz + .01, .7 * W, .04, .02, '#7d0d18', 'light', .3);
    if (opt.wing === 2) { [-1, 1].forEach(s => box(s * .6, .85 * H, -1.9, .07, .35, .14, '#15171d')); box(0, 1.2 * H, -1.95, 2.0 * W, .07, .42, paint, 'paint', .2); [-1, 1].forEach(s => box(s * 1.0 * W, 1.1 * H, -1.95, .06, .24, .5, '#15171d', 'matte', .2)); }
    else if (opt.wing === 1) box(0, .9 * H, -2.0, 1.6 * W, .08, .3, '#15171d', 'paint', .15);
    else box(0, .84 * H, -2.1, 1.6 * W, .07, .16, paint, 'paint', .15);
  }
  // wheels
  const N = 14, zs = type === 'truck' ? [-2.0, -.9, 2.2] : [-1.38, 1.42];
  zs.forEach(z => [-1, 1].forEach(s => {
    const xo = s * 1.1 * W, xi = s * .7 * W, r = wheelR;
    const pt = (x, i, rad) => [x, r + Math.sin(i / N * TAU) * rad, z + Math.cos(i / N * TAU) * rad];
    for (let i = 0; i < N; i++) face([pt(xi, i, r), pt(xo, i, r), pt(xo, i + 1, r), pt(xi, i + 1, r)], i % 2 ? '#0d0e11' : '#16181d', 'tyre');
    const ring = (x, rad) => { const a = []; for (let i = 0; i < N; i++) a.push(pt(x, i, rad)); return a; };
    face(ring(xo, r), '#101116', 'tyre', .02);
    face(ring(xo + s * .005, r * .66), '#c7ced9', 'chrome', .1);
    for (let i = 0; i < 5; i++) { const a = i / 5 * N; face([pt(xo + s * .01, a - .7, r * .55), pt(xo + s * .01, a + .7, r * .55), pt(xo + s * .01, a, r * .1)], '#2a2f3a', 'matte', .15); }
    face(ring(xo + s * .015, r * .14), opt.color, 'paint', .2);
  }));
  return { faces: faces, w: W, type: type };
}

// project and paint a model; cam = {yaw, pitch, dist, f, cx, cy}
function drawModel(g, model, cam) {
  const cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const L = [-.4, .82, -.42];
  const tf = p => { const x = p[0] * cy + p[2] * sy, z = -p[0] * sy + p[2] * cy, y = p[1] - .6; return [x, y * cp + z * sp, z * cp - y * sp + cam.dist]; };
  const list = [];
  for (const f of model.faces) {
    const v = f.p.map(tf);
    // face normal (Newell method, works for any polygon)
    let nx = 0, ny = 0, nz = 0, mx = 0, my = 0, mz = 0;
    for (let i = 0; i < v.length; i++) {
      const a = v[i], b = v[(i + 1) % v.length];
      nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]);
      mx += a[0]; my += a[1]; mz += a[2];
    }
    mx /= v.length; my /= v.length; mz /= v.length;
    const len = Math.hypot(nx, ny, nz) || 1; nx /= len; ny /= len; nz /= len;
    if (nx * mx + ny * my + nz * mz > 0) { nx = -nx; ny = -ny; nz = -nz; }  // turn towards the camera
    list.push({ v: v, n: [nx, ny, nz], d: Math.hypot(mx, my, mz) - f.b, f: f });
  }
  list.sort((a, b) => b.d - a.d);
  for (const it of list) {
    const f = it.f, n = it.n, base = hexRgb(f.c);
    let lit = 1, spec = 0, sky = 0;
    if (f.k !== 'light') {
      const diff = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
      lit = .42 + diff * .75;
      const hz = L[2] - 1, hl = Math.hypot(L[0], L[1], hz);
      const s = Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * hz) / hl);
      if (f.k === 'paint' || f.k === 'chrome') { spec = Math.pow(s, 18) * 190; sky = Math.max(0, n[1]) * 38; }
      if (f.k === 'glass') { spec = Math.pow(s, 8) * 110; sky = Math.max(0, n[1]) * 95; lit = .8; }
    }
    const col = 'rgb(' + [0, 1, 2].map(i => Math.round(clamp(base[i] * lit + spec + sky * [.55, .75, 1][i], 0, 255))).join(',') + ')';
    g.beginPath();
    it.v.forEach((p, i) => { const k = cam.f / p[2], x = cam.cx + p[0] * k, y = cam.cy - p[1] * k; i ? g.lineTo(x, y) : g.moveTo(x, y); });
    g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = col; g.lineWidth = .8; g.stroke();
  }
}

// pre-rendered vehicle sprites, cached by model + viewing angle
const modelCache = {}, spriteCache = {};
function getModel(o) { const k = o.type + o.color + (o.w || 1) + (o.h || 1) + (o.wing || 0); return modelCache[k] || (modelCache[k] = { key: k, m: carModel(o) }); }
const SPR = { w: 400, h: 340, f: 1150, dist: 10.5, pitch: .19, cx: 200, cy: 165 };
SPR.anchor = SPR.cy + (.6 * Math.cos(SPR.pitch) + 1.4 * Math.sin(SPR.pitch)) / (SPR.dist - 1.6) * SPR.f;  // ground line
SPR.unit = SPR.f / (SPR.dist - 1.9);                                                                        // pixels per car unit
function vehicleSprite(o, angle, front) {
  const md = getModel(o), a = Math.round(angle * 20) / 20, k = md.key + '|' + a + (front ? 'f' : '');
  if (spriteCache[k]) return spriteCache[k];
  const c = makeCanvas(SPR.w, SPR.h), g = c.getContext('2d');
  const sh = g.createRadialGradient(200, SPR.anchor - 8, 10, 200, SPR.anchor - 8, 150);
  sh.addColorStop(0, 'rgba(0,0,0,.65)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
  g.save(); g.translate(0, SPR.anchor - 8); g.scale(1, .24); g.translate(0, -(SPR.anchor - 8)); g.fillStyle = sh; g.fillRect(0, SPR.anchor - 170, 400, 340); g.restore();
  drawModel(g, md.m, { yaw: a + (front ? Math.PI : 0), pitch: SPR.pitch, dist: SPR.dist, f: SPR.f, cx: SPR.cx, cy: SPR.cy });
  return (spriteCache[k] = c);
}

/* ---------- 6. SCENERY SPRITES ---------- */
const props = {};
function prop(w, h, worldW, draw) { const c = makeCanvas(w, h); draw(c.getContext('2d'), w, h); return { img: c, w: worldW }; }
function poly(g, pts, color) { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); g.fillStyle = color; g.fill(); }
function disc(g, x, y, rx, ry, color) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, TAU); g.fillStyle = color; g.fill(); }
function shadow(g, w, h) { disc(g, w / 2, h - 7, w * .32, 7, 'rgba(0,0,0,.3)'); }
function buildProps() {
  const r = seeded(99);
  props.building = [0, 1, 2, 3, 4].map(i => prop(200, 420, 2100, (g, w, h) => {
    const top = 20 + r() * 150, base = ['#1d2447', '#2a1c4a', '#142f45', '#262a38', '#301b3c'][i];
    g.fillStyle = base; g.fillRect(10, top, 150, h - top);
    poly(g, [[160, top], [190, top + 20], [190, h], [160, h]], '#0c0f20');
    g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(10, top, 150, 4);
    for (let y = top + 14; y < h - 40; y += 19) for (let x = 20; x < 148; x += 22) {
      g.fillStyle = r() < .5 ? pick(['#ffd876', '#8be9ff', '#fff3c4']) : 'rgba(120,140,200,.18)'; g.fillRect(x, y, 13, 10);
    }
    g.fillStyle = ['#27d9ff', '#ff2e88', '#ffb020', '#35e08a', '#b57bff'][i];
    g.fillRect(14, h - 34, 142, 5); g.fillRect(155, top, 4, h - top); g.fillRect(80, top - 18, 3, 18);
  }));
  props.house = [0, 1].map(i => prop(220, 180, 1400, (g, w, h) => {
    shadow(g, w, h); g.fillStyle = i ? '#f2e3c6' : '#e8f0f2'; g.fillRect(30, 75, 160, 100);
    poly(g, [[15, 80], [110, 20], [205, 80]], i ? '#b8442f' : '#2d6c8c');
    g.fillStyle = '#35597a'; [45, 90, 150].forEach(x => g.fillRect(x, 100, 25, 28)); g.fillStyle = '#6b432b'; g.fillRect(100, 135, 28, 40);
  }));
  props.palm = [0, 1].map(i => prop(240, 340, 1100, (g, w, h) => {
    shadow(g, w, h); const tx = 120 + (i ? 22 : -22);
    g.strokeStyle = '#7a4f2c'; g.lineWidth = 18; g.lineCap = 'round'; g.beginPath(); g.moveTo(120, h - 10); g.quadraticCurveTo(122, 200, tx, 90); g.stroke();
    g.strokeStyle = '#a5774a'; g.lineWidth = 5; for (let y = h - 25; y > 130; y -= 22) { g.beginPath(); g.moveTo(112 + (tx - 120) * (1 - y / h) * .6, y); g.lineTo(130 + (tx - 120) * (1 - y / h) * .6, y - 4); g.stroke(); }
    for (let k = 0; k < 8; k++) {
      const a = k / 8 * TAU, ex = tx + Math.cos(a) * 105, ey = 90 + Math.sin(a) * 55 + 22;
      g.beginPath(); g.moveTo(tx, 90); g.quadraticCurveTo(tx + Math.cos(a) * 60, 35 + Math.sin(a) * 45, ex, ey); g.quadraticCurveTo(tx + Math.cos(a) * 45, 75 + Math.sin(a) * 40, tx, 98);
      g.fillStyle = k % 2 ? '#1f8a4c' : '#2fae5a'; g.fill();
    }
    disc(g, tx - 8, 102, 9, 10, '#6b3f1d'); disc(g, tx + 10, 104, 9, 10, '#84501f');
  }));
  props.tree = [0, 1].map(i => prop(220, 260, 1000, (g, w, h) => {
    shadow(g, w, h); g.fillStyle = '#5d3c24'; g.fillRect(100, 160, 20, 92);
    [[110, 130, 70, '#1d6b38'], [70, 150, 48, '#237a3f'], [150, 145, 52, '#237a3f'], [110, 80, 55, '#2f934c'], [80, 100, 40, '#45ab5c'], [130, 105, 35, '#3a9e55']].forEach(c => disc(g, c[0] + i * 6, c[1], c[2], c[2] * .85, c[3]));
  }));
  props.pine = [0, 1].map(i => prop(180, 320, 900, (g, w, h) => {
    shadow(g, w, h); g.fillStyle = '#4a3020'; g.fillRect(80, 270, 20, 42);
    for (let k = 0; k < 4; k++) {
      const y = 20 + k * 62, s = 40 + k * 14;
      poly(g, [[90, y], [90 + s, y + 95], [90 - s, y + 95]], i ? '#1d5446' : '#175040');
      poly(g, [[90, y], [90, y + 95], [90 - s, y + 95]], '#26705a');
      poly(g, [[90, y], [90 + s * .45, y + 43], [90 + 8, y + 32], [90 - 10, y + 45], [90 - s * .45, y + 43]], '#f4f9ff');
    }
  }));
  props.cactus = [0, 1].map(i => prop(160, 250, 650, (g, w, h) => {
    shadow(g, w, h); g.lineCap = 'round';
    const arm = (c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(80, h - 20); g.lineTo(80, 35); g.moveTo(80, 160); g.lineTo(32, 160); g.lineTo(32, i ? 80 : 105); g.moveTo(80, 125); g.lineTo(126, 125); g.lineTo(126, i ? 85 : 55); g.stroke(); };
    arm('#1f5c33', 30); arm('#34864a', 18); arm('#69ae66', 3);
  }));
  props.rock = [0, 1, 2].map(i => prop(260, 170, 1100 + i * 300, (g, w, h) => {
    shadow(g, w, h); const top = 20 + i * 18;
    poly(g, [[10, h - 8], [40, 80], [95, top], [150, 55 + i * 8], [200, 45], [250, h - 8]], '#8a4a3a');
    poly(g, [[95, top], [150, 55 + i * 8], [130, h - 8], [80, h - 8]], '#b3664a');
    poly(g, [[200, 45], [250, h - 8], [180, h - 8]], '#5f302c');
  }));
  props.billboard = [['TURBO RUSH', '#ff3d2e'], ['NITRO FUEL', '#1767ff'], ['ACCRA GP', '#0a8f55'], ['APEX TYRES', '#7b2fd0']].map(a => prop(320, 220, 1600, (g, w, h) => {
    shadow(g, w, h); g.fillStyle = '#555c6b'; g.fillRect(60, 110, 14, 104); g.fillRect(246, 110, 14, 104);
    g.fillStyle = '#e9edf5'; g.fillRect(6, 8, 308, 126); g.fillStyle = a[1]; g.fillRect(13, 15, 294, 112);
    g.fillStyle = '#fff'; g.font = 'italic 900 40px Arial'; g.textAlign = 'center'; g.fillText(a[0], 160, 85, 275); g.fillRect(40, 98, 240, 5);
  }));
  [-1, 1].forEach(side => {
    props['lamp' + side] = prop(240, 400, 1150, (g, w, h) => {
      const px = side < 0 ? 40 : 200, hx = side < 0 ? 180 : 60;
      g.strokeStyle = '#8d97aa'; g.lineWidth = 9; g.beginPath(); g.moveTo(px, h - 4); g.lineTo(px, 70); g.quadraticCurveTo(px, 40, hx, 40); g.stroke();
      const gl = g.createRadialGradient(hx, 50, 2, hx, 50, 58); gl.addColorStop(0, 'rgba(255,240,180,.95)'); gl.addColorStop(1, 'rgba(255,200,80,0)');
      g.fillStyle = gl; g.fillRect(hx - 60, 0, 120, 120); disc(g, hx, 46, 18, 8, '#fff7d6');
    });
  });
  props.cone = prop(80, 100, 230, (g, w, h) => { shadow(g, w, h); poly(g, [[40, 6], [64, 86], [16, 86]], '#ff6a13'); poly(g, [[32, 34], [48, 34], [53, 52], [27, 52]], '#fff'); g.fillStyle = '#c8480a'; g.fillRect(6, 84, 68, 10); });
  props.block = prop(200, 100, 620, (g, w, h) => { shadow(g, w, h); g.fillStyle = '#d9dde4'; g.fillRect(10, 25, 180, 55); for (let x = 10; x < 180; x += 46) poly(g, [[x, 80], [x + 24, 25], [x + 44, 25], [x + 20, 80]], '#e32636'); g.fillStyle = '#3c414c'; g.fillRect(20, 78, 20, 18); g.fillRect(160, 78, 20, 18); disc(g, 30, 20, 9, 9, '#ffc21c'); disc(g, 170, 20, 9, 9, '#ffc21c'); });
  props.oil = prop(200, 40, 640, g => { disc(g, 100, 20, 95, 17, 'rgba(8,8,14,.9)'); disc(g, 75, 16, 40, 6, 'rgba(90,70,160,.6)'); disc(g, 130, 24, 28, 4, 'rgba(60,150,150,.55)'); });
  props.can = prop(90, 130, 260, g => { const gl = g.createRadialGradient(45, 65, 5, 45, 65, 45); gl.addColorStop(0, 'rgba(39,217,255,.8)'); gl.addColorStop(1, 'rgba(39,217,255,0)'); g.fillStyle = gl; g.fillRect(0, 15, 90, 100); g.fillStyle = '#1565e0'; g.fillRect(27, 35, 36, 70); g.fillStyle = '#cfd8e8'; g.fillRect(36, 22, 18, 15); g.fillStyle = '#fff'; g.font = 'italic 900 38px Arial'; g.textAlign = 'center'; g.fillText('N', 45, 84); });
}

/* ---------- 7. TRACK BUILDER ---------- */
let segments = [];
function buildTrack(track, length, hazard) {
  const r = seeded(track.seed * 1000 + 7);
  segments = [];
  let y = 0;
  const ease = (a, b, t) => a + (b - a) * (-Math.cos(t * Math.PI) / 2 + .5);
  function add(curve, ny) { segments.push({ curve: curve, y1: y, y2: ny, sprites: [], items: [], cars: [], p1: {}, p2: {}, clip: 0 }); y = ny; }
  function section(enter, hold, leave, curve, hill) {
    const start = y, end = start + hill * SEG, total = enter + hold + leave;
    for (let i = 0; i < enter; i++) add(curve * Math.pow(i / enter, 2), ease(start, end, i / total));
    for (let i = 0; i < hold; i++) add(curve, ease(start, end, (enter + i) / total));
    for (let i = 0; i < leave; i++) add(ease(curve, 0, i / leave), ease(start, end, (enter + hold + i + 1) / total));
  }
  section(30, 60, 30, 0, 0);
  while (segments.length < length - 200) {
    const type = r(), len = 30 + Math.floor(r() * 50), dir = r() < .5 ? -1 : 1;
    const hill = r() < .5 ? clamp((r() - .5) * 2 * track.hill - y / SEG * .5, -track.hill, track.hill) : 0;
    if (type < .22) section(len, len, len, 0, hill);
    else if (type < .8) section(len, len, len, dir * (1 + r() * (track.curve - 1)), hill);
    else { section(30, 30, 30, dir * track.curve * .7, hill / 2); section(30, 30, 30, -dir * track.curve * .7, hill / 2); }
  }
  section(60, 60, 60, 0, -y / SEG);             // return to ground level so the loop closes
  while (segments.length < length) add(0, 0);
  // scenery
  const N = segments.length;
  for (let i = 0; i < N; i++) {
    const s = segments[i];
    if (track.night && i % 14 === 0) { s.sprites.push({ s: props['lamp-1'], x: -1.4 }, { s: props.lamp1, x: 1.4 }); }
    else if (!track.night && i % 70 === 0) s.sprites.push({ s: props.lamp1, x: 1.4 });
    if (i % 5 === 0) [-1, 1].forEach(side => {
      if (r() < .24 || (side > 0 && track.water && r() < .8)) return;
      let type = track.props[Math.floor(r() * track.props.length)];
      if (type === 'billboard' && r() < .65) type = track.props[0];
      const set = props[type], sp = set[Math.floor(r() * set.length)];
      const near = type === 'building' ? 2.1 : 1.65;
      s.sprites.push({ s: sp, x: side * (near + r() * (type === 'building' ? .8 : 1.6)) });
      if (r() < .35 && !(side > 0 && track.water)) s.sprites.push({ s: set[Math.floor(r() * set.length)], x: side * (3.6 + r() * 3) });
    });
  }
  // coins, nitro canisters, obstacles
  const lanes = [-.66, 0, .66];
  for (let i = 120; i < N - 60; i += 16) {
    const k = r(), x = lanes[Math.floor(r() * 3)];
    if (k < .2) for (let j = 0; j < 6; j++) segments[i + j * 2].items.push({ t: 'coin', x: x, lap: -1 });
    else if (k < .25) segments[i].items.push({ t: 'can', x: x, lap: -1 });
    else if (k < .25 + hazard * .22 && i % 32 === 8) {
      const t = ['cone', 'block', 'oil'][Math.floor(r() * 3)];
      segments[i].items.push({ t: t, x: x, lap: -1 });
    }
  }
}

/* ---------- 8. CANVAS, SKY AND INPUT ---------- */
const canvas = $('game'), ctx = canvas.getContext('2d', { alpha: false });
let W = 800, H = 400, U = 200, horizon = 180, playerY = 360, scaleQ = 1, autoDrop = 0;
function quality() { const q = save.set.quality; return q === 'auto' ? ['high', 'medium', 'low'][autoDrop] : q; }
function resize() {
  const vw = window.innerWidth || 800, vh = window.innerHeight || 400, q = quality();
  const cap = q === 'high' ? 1500 : q === 'medium' ? 1100 : 800;
  scaleQ = Math.min(window.devicePixelRatio || 1, cap / Math.max(vw, vh));
  W = canvas.width = Math.round(vw * scaleQ); H = canvas.height = Math.round(vh * scaleQ);
  playerY = H * (W >= H ? .94 : .70);
  U = Math.min(H * .50, W * .56);
  horizon = playerY - U;
  skyCache = null;
  if (state === 'pause' && race) render();
}
let skyCache = null;
function buildSky(track) {
  const r = seeded(track.seed + 5), h = Math.ceil(horizon + H * .25), tw = Math.max(W, 700);
  const grad = cols => { const c = makeCanvas(W, h), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, horizon + 10); gr.addColorStop(0, cols[0]); gr.addColorStop(.6, cols[1]); gr.addColorStop(1, cols[2]); g.fillStyle = gr; g.fillRect(0, 0, W, h); return { c: c, g: g }; };
  const a = grad(track.sky), b = grad(track.sky2);
  [a, b].forEach((s, idx) => {
    const g = s.g;
    if (track.night || idx === 1) for (let i = 0; i < (track.night ? 130 : 30); i++) { g.fillStyle = 'rgba(255,255,255,' + (.2 + r() * .7) + ')'; g.fillRect(r() * W, r() * horizon * .75, 1.5, 1.5); }
    const sx = W * .72, sy = horizon * (idx ? .75 : track.id === 'desert' ? .66 : .35), rad = H * (track.night ? .04 : .06);
    const gl = g.createRadialGradient(sx, sy, rad * .5, sx, sy, rad * 5);
    gl.addColorStop(0, track.night ? 'rgba(180,200,255,.45)' : 'rgba(255,235,170,.8)'); gl.addColorStop(1, 'rgba(255,200,120,0)');
    g.fillStyle = gl; g.fillRect(0, 0, W, h); disc(g, sx, sy, rad, rad, track.night ? '#e8eeff' : idx ? '#ffc477' : '#fff6d0');
  });
  const layer = (color, amp, base, kind) => {
    const c = makeCanvas(tw, h), g = c.getContext('2d');
    if (kind === 'city') {
      for (let x = 0; x < tw; ) { const bw = 24 + r() * 40, bh = amp * (.3 + r()); g.fillStyle = color; g.fillRect(x, base - bh, bw - 3, h); if (track.night) for (let k = 0; k < 14; k++) { g.fillStyle = r() < .5 ? '#ffd27a' : '#6fd8ff'; g.fillRect(x + 4 + r() * (bw - 14), base - bh + 5 + r() * bh * .8, 2.5, 2.5); } x += bw; }
    } else {
      const pts = [[0, h], [0, base - amp * .4]], n = kind === 'peaks' ? 12 : 8;
      for (let i = 1; i < n; i++) pts.push([i / n * tw, base - amp * (i % 2 ? .6 + r() * .6 : .15 + r() * .3)]);
      pts.push([tw, base - amp * .4], [tw, h]); poly(g, pts, color);
      if (track.id === 'alpine') for (let i = 2; i < pts.length - 2; i += 2) { const p = pts[i]; poly(g, [[p[0], p[1]], [p[0] + amp * .25, p[1] + amp * .28], [p[0], p[1] + amp * .18], [p[0] - amp * .25, p[1] + amp * .28]], '#f6fbff'); }
    }
    return c;
  };
  const city = track.id === 'neon', peaks = track.id === 'alpine' ? 'peaks' : 'hills';
  const clouds = makeCanvas(tw, h), cg = clouds.getContext('2d');
  for (let i = 0; i < 11; i++) { const x = 80 + r() * (tw - 160), y = horizon * (.1 + r() * .5); for (let k = 0; k < 6; k++) disc(cg, x + (r() - .5) * 90, y + (r() - .5) * 14, 18 + r() * 30, 7 + r() * 10, track.night ? 'rgba(130,120,190,.09)' : 'rgba(255,255,255,.28)'); }
  skyCache = { id: track.id, a: a.c, b: b.c, clouds: clouds, tw: tw,
    far: layer(track.far, H * (city ? .2 : .17), horizon + 4, city ? 'city' : peaks),
    near: layer(mix(track.far, track.grass[0], .55), H * (city ? .1 : .06), horizon + 8, city ? 'city' : 'hills') };
}

const keys = {}, touch = {};
const input = k => !!(keys[k] || touch[k]);
const pointers = new Map();
function refreshTouch() {
  const btns = $$('.ctl');
  btns.forEach(b => {
    const rc = b.getBoundingClientRect(); let on = false;
    pointers.forEach(p => { if (p.x > rc.left - 7 && p.x < rc.right + 7 && p.y > rc.top - 7 && p.y < rc.bottom + 7) on = true; });
    touch[b.dataset.key] = on; b.classList.toggle('pressed', on);
  });
}
window.addEventListener('pointerdown', e => { Sound.init(); if ($('controls').classList.contains('hidden')) return; pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); refreshTouch(); });
window.addEventListener('pointermove', e => { if (pointers.has(e.pointerId)) { pointers.set(e.pointerId, { x: e.clientX, y: e.clientY }); refreshTouch(); } });
['pointerup', 'pointercancel'].forEach(t => window.addEventListener(t, e => { Sound.init(); if (pointers.delete(e.pointerId)) refreshTouch(); }));
function clearInput() { pointers.clear(); for (const k in keys) keys[k] = false; refreshTouch(); }
window.addEventListener('contextmenu', e => e.preventDefault());
const KEYMAP = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'gas', ArrowDown: 'brake', a: 'left', d: 'right', w: 'gas', s: 'brake', ' ': 'nitro', n: 'nitro' };
window.addEventListener('keydown', e => { const k = KEYMAP[e.key]; if (k) { keys[k] = true; if (race) e.preventDefault(); } if ((e.key === 'p' || e.key === 'Escape') && race) togglePause(); Sound.init(); });
window.addEventListener('keyup', e => { const k = KEYMAP[e.key]; if (k) keys[k] = false; });

// gyroscope steering
const tilt = { raw: 0, zero: null, seen: false };
function onTilt(e) {
  if (e.gamma === null || e.beta === null) return;
  const angle = (screen.orientation && screen.orientation.angle !== undefined) ? screen.orientation.angle : (window.orientation || 0);
  tilt.raw = angle === 90 ? e.beta : (angle === 270 || angle === -90) ? -e.beta : angle === 180 ? -e.gamma : e.gamma;
  tilt.seen = true;
  if (tilt.zero === null) tilt.zero = 0;
}
function enableTilt() {
  const start = () => {
    window.addEventListener('deviceorientation', onTilt);
    setTimeout(() => { if (!tilt.seen && save.set.gyro) toast('No tilt sensor data here. Use the arrow buttons, or try Chrome.'); }, 1800);
  };
  try {
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function') DeviceOrientationEvent.requestPermission().then(p => p === 'granted' ? start() : toast('Tilt permission denied')).catch(() => toast('Tilt permission denied'));
    else start();
  } catch (e) { toast('Tilt steering is not available'); }
}

/* ---------- 9. RACE LOGIC ---------- */
let race = null, state = 'menu', menuDist = 4000, clock = 0, shake = 0, flash = 0;
const TRAFFIC_COLORS = ['#d7dde8', '#2f8f6b', '#c2412d', '#3a62b8', '#d99a17', '#5d6475', '#7b3fa0'];
const RIVAL_NAMES = [0, 1, 2, 3, 4, 5, 1];
function vibrate(ms) { if (save.set.vibrate && navigator.vibrate) navigator.vibrate(ms); }

function startRace(mode, level) {
  const ev = mode === 'career' ? CAREER[level] : null;
  const ti = ev ? ev.track : save.track, track = TRACKS[ti], car = carById(save.car);
  const km = ev ? ev.km : mode === 'trial' ? 3 : mode === 'traffic' ? 4 : 0;
  const hazard = ev ? ev.hazard : mode === 'endless' ? .5 : mode === 'traffic' ? .15 : .25;
  const raceUnits = km * KM, start = SEG * 20;
  buildTrack(track, km ? Math.ceil(raceUnits / SEG) + 600 : 2600, hazard);
  skyCache = null;
  race = {
    mode: mode, level: level, ev: ev, track: track, ti: ti, car: car, km: km, start: start, finish: km ? start + raceUnits : Infinity,
    time: 0, count: 3.9, lastCount: 4, started: false, done: false, doneTimer: 0, score: 0, bonus: 0, coins: 0, near: 0, combo: 0, comboT: 0, overtakes: 0, crashes: 0,
    health: 100, timeLeft: 45, nextCp: start + KM, cps: 0, traffic: [], rivals: [], gasAt: -1, topSpeed: 0, place: 1,
    ghost: mode === 'trial' ? save.ghosts[track.id] || null : null, rec: [], recT: 0,
    weatherPick: mode === 'career' ? 'auto' : save.weather, weather: 'clear', wAmt: 0, wTimer: 0, wIndex: 0, trafficTimer: 0,
    p: { dist: start, x: 0, speed: 0, nitro: 60, boost: false, steer: 0, hit: 0, spin: 0, braking: false, off: false }, camX: 0, skyX: 0
  };
  if (race.weatherPick !== 'auto') race.weather = race.weatherPick;
  else if (mode !== 'career' || level > 0) race.weather = track.weather[0];
  const nRivals = ev ? ev.rivals : mode === 'endless' ? 4 : 0;
  for (let i = 0; i < nRivals; i++) {
    const base = ev ? ev.speed : 195, c = CARS[RIVAL_NAMES[(i + 1) % 7]];
    race.rivals.push({ rival: true, dist: start + 350 + i * 420, x: [-.66, .66, 0][i % 3], tx: [-.66, .66, 0][i % 3], speed: 0,
      max: (base + (i - nRivals / 2) * 4.5 + rnd(-3, 3)) * KMH, accel: (52 + (base - 188) * .33 + rnd(-4, 6)) * KMH, think: 0, finished: 0,
      look: { type: 'sport', color: c.id === car.id ? '#2fbf71' : c.color, w: c.w, h: c.h, wing: c.wing }, width: .38, len: CAR_LEN });
  }
  const initial = trafficTarget();
  for (let i = 0; i < initial; i++) spawnTraffic(race.p.dist + 5000 + i * (30000 / Math.max(1, initial)));
  state = 'race'; clearInput(); showScreen(null);
  $('hud').classList.remove('hidden'); $('controls').classList.remove('hidden');
  $('health').classList.toggle('hidden', mode !== 'traffic');
  $('controls').classList.toggle('tilt', save.set.gyro);
  $('progress').classList.toggle('hidden', !km);
  $('progress-dots').innerHTML = '';
  race.dots = race.rivals.map(() => $('progress-dots').appendChild(document.createElement('i')));
  race.meDot = $('progress-dots').appendChild(document.createElement('i')); race.meDot.className = 'me';
  $('countdown').textContent = ''; $('popup').className = ''; $('hud-time').classList.remove('low');
  Sound.init(); Sound.racing = true; Sound.gear = 1;
  if (save.set.fullscreen) goFullscreen(false);
  if (save.set.gyro) { tilt.zero = null; enableTilt(); }
  updateHud();
}

function trafficTarget() {
  const r = race, prog = (r.p.dist - r.start) / KM;
  if (r.mode === 'trial') return 0;
  if (r.mode === 'career') return Math.round(r.ev.traffic * .8);
  if (r.mode === 'traffic') return Math.round(11 + prog * 3);
  return Math.round(clamp(4 + prog * 1.6, 4, 18));
}
function spawnTraffic(dist) {
  const r = race, two = r.mode === 'traffic';
  const lane = two ? pick([-.75, -.25, .25, .75]) : pick([-.66, 0, .66]);
  const dir = two && lane < 0 ? -1 : 1;
  if (dist > r.finish - 3000) return;
  if (r.traffic.some(t => Math.abs(t.dist - dist) < 1800)) return;
  const type = pick(['sedan', 'sedan', 'sedan', 'van', 'truck']);
  const color = type === 'van' ? pick(['#eef0f4', '#f2c230', '#3a62b8']) : pick(TRAFFIC_COLORS);
  r.traffic.push({ dist: dist, x: lane, tx: lane, dir: dir, speed: dir * rnd(75, 135) * KMH * (dir < 0 ? .65 : 1), look: { type: type, color: color }, width: type === 'truck' ? .42 : .38, len: type === 'truck' ? 520 : CAR_LEN, think: rnd(1, 5) });
}

function popup(text) { const el = $('popup'); el.textContent = text; el.className = ''; void el.offsetWidth; el.className = 'show'; }
function segAt(d) { const N = segments.length; return segments[((Math.floor(d / SEG) % N) + N) % N]; }

function crash(power, text) {
  const r = race;
  r.crashes++; r.combo = 0; shake = Math.max(shake, power); flash = power * .5; r.p.hit = .7;
  Sound.crash(power); vibrate(120 * power);
  if (r.mode === 'traffic') { r.health = Math.max(0, r.health - Math.round(34 * power)); }
  if (text) popup(text);
}

function updateWeather(dt) {
  const r = race;
  if (r.weatherPick === 'auto') {
    r.wTimer += dt;
    if (r.wTimer > 28) {
      r.wAmt -= dt * .5;
      if (r.wAmt <= 0) { r.wTimer = 0; r.wIndex++; r.weather = r.track.weather[r.wIndex % 4]; r.wAmt = 0; }
      return;
    }
  }
  r.wAmt = Math.min(1, r.wAmt + dt * .35);
}

function update(dt) {
  const r = race, p = r.p, car = r.car;
  updateWeather(dt);
  if (!r.started) {
    r.count -= dt;
    if (input('gas')) { if (r.gasAt < 0) r.gasAt = r.count; } else r.gasAt = -1;
    const n = Math.ceil(r.count - .9);
    if (n !== r.lastCount && n >= 0 && n <= 3) {
      r.lastCount = n; const el = $('countdown');
      el.textContent = n || 'GO!'; el.className = ''; void el.offsetWidth; el.className = 'tick'; Sound.beep(n === 0);
      if (n === 0) {
        r.started = true;
        if (r.gasAt >= 0 && r.gasAt < 1.9) { p.speed = 80 * KMH; popup('PERFECT START!'); Sound.whoosh(); }
        setTimeout(() => { if (race === r) $('countdown').textContent = ''; }, 800);
      }
    }
    Sound.engine(input('gas') ? .12 : .02, input('gas'), false, 0, 0);
    r.camX = lerp(r.camX, p.x * .82, Math.min(1, dt * 8));
    return;
  }
  if (!r.done) r.time += dt;
  const wet = (r.weather === 'rain' ? .22 : r.weather === 'snow' ? .3 : 0) * r.wAmt;
  const max = car.top * KMH;
  const gas = !r.done && (input('gas') || (save.set.auto && !input('brake')));
  const brake = r.done || input('brake');
  const wantBoost = !r.done && input('nitro') && p.nitro > (p.boost ? 0 : 8);
  if (wantBoost && !p.boost) { Sound.boostStart(); shake = Math.max(shake, .35); }
  p.boost = wantBoost;
  if (p.boost) p.nitro = Math.max(0, p.nitro - 26 * dt); else p.nitro = Math.min(100, p.nitro + 4.5 * dt);
  const cap = p.boost ? max * car.nitro : max;
  const ratio = p.speed / cap;
  if (p.boost) p.speed += car.accel * KMH * 2.2 * dt * Math.max(0, 1 - ratio * ratio * .6);
  else if (gas && p.speed <= max) p.speed += car.accel * KMH * dt * Math.max(.06, 1 - ratio * ratio * .85);
  else p.speed -= 16 * KMH * dt;
  if (brake) p.speed -= car.brake * KMH * dt * (r.done ? .6 : 1 - wet * .5);
  if (p.speed > cap) p.speed = Math.max(cap, p.speed - 55 * KMH * dt);
  p.braking = brake;
  p.speed = clamp(p.speed, 0, car.top * car.nitro * KMH);

  // steering
  let steer = (input('right') ? 1 : 0) - (input('left') ? 1 : 0);
  if (save.set.gyro && tilt.seen && !steer) { const t = tilt.raw - (tilt.zero || 0); steer = clamp((Math.abs(t) < 1.5 ? 0 : t) / 22 * save.set.sens / 100, -1, 1); }
  if (r.done) steer = clamp(-p.x * 2, -1, 1);
  const grip = (p.spin > 0 ? .25 : 1) * (1 - wet);
  p.steer = lerp(p.steer, steer, Math.min(1, dt * (6 + 5 * grip)));
  const sp = p.speed / max, seg = segAt(p.dist);
  p.x += p.steer * car.handling * (.35 + .65 * grip) * Math.min(1, sp * 2.6) * dt;
  p.x -= seg.curve * sp * sp * .27 * (1 + wet) * dt * (r.done ? 0 : 1);
  if (p.spin > 0) { p.spin -= dt; p.x += Math.sin(clock * 17) * 1.2 * dt; }
  p.off = Math.abs(p.x) > 1.0;
  if (p.off) { if (p.speed > max * .45) p.speed -= 110 * KMH * dt; shake = Math.max(shake, sp * .22); }
  if (Math.abs(p.x) > 1.1) {
    const side = Math.sign(p.x); p.x = side * 1.1;
    if (p.hit <= 0 && sp > .35) { p.speed *= .74; p.x = side * .96; crash(.55, 'BARRIER HIT'); }
  }
  p.hit -= dt;

  const oldDist = p.dist;
  p.dist += p.speed * dt;
  r.skyX += seg.curve * sp * dt * 22;
  r.camX = lerp(r.camX, p.x * .82, Math.min(1, dt * 8));
  r.topSpeed = Math.max(r.topSpeed, p.speed / KMH);

  // items on the road (checked for every segment passed this frame)
  const N = segments.length;
  for (let i = Math.floor((oldDist + 100) / SEG); i < Math.floor((p.dist + 100) / SEG); i++) {
    const s = segments[i % N], lap = Math.floor(i / N);
    for (const it of s.items) {
      if (it.lap === lap || r.done) continue;
      const reach = it.t === 'coin' || it.t === 'can' ? .27 : it.t === 'cone' ? .24 : .34;
      if (Math.abs(it.x - p.x) > reach) continue;
      it.lap = lap;
      if (it.t === 'coin') { r.coins += 10; r.bonus += 50; Sound.coin(); }
      else if (it.t === 'can') { p.nitro = Math.min(100, p.nitro + 35); popup('+ NITRO'); Sound.whoosh(); }
      else if (it.t === 'oil') { p.spin = 1.1; popup('OIL SPILL!'); }
      else { p.speed *= it.t === 'cone' ? .82 : .55; crash(it.t === 'cone' ? .4 : .85, it.t === 'cone' ? 'CONE HIT' : 'CRASH!'); }
    }
  }

  // rivals
  const everyone = r.traffic.concat(r.rivals);
  for (const a of r.rivals) {
    a.think -= dt;
    if (a.think <= 0) {
      a.think = .22;
      const blocked = x => everyone.some(o => o !== a && o.dist > a.dist - 200 && o.dist - a.dist < 2600 && Math.abs(o.x - x) < .4 && o.speed < a.speed) ||
        (p.dist > a.dist && p.dist - a.dist < 1300 && Math.abs(p.x - x) < .4 && p.speed < a.speed) ||
        [2, 5, 8, 11, 14].some(k => segAt(a.dist + k * SEG).items.some(it => it.t !== 'coin' && it.t !== 'can' && Math.abs(it.x - x) < .35));
      if (blocked(a.tx)) { const free = [-.66, 0, .66].filter(x => !blocked(x)); if (free.length) a.tx = free.sort((m, n) => Math.abs(m - a.x) - Math.abs(n - a.x))[0]; }
    }
    a.x += clamp(a.tx - a.x, -1.3 * dt, 1.3 * dt);
    const gap = a.dist - p.dist;
    let goal = a.max * (gap > 14000 ? .93 : gap < -9000 ? 1.08 : 1) * (1 - wet * .2) * (1 - Math.abs(segAt(a.dist).curve) * .012);
    if (r.mode === 'endless') goal = a.max * (1 + Math.min(.35, (p.dist - r.start) / KM * .035)) * (gap > 12000 ? .85 : 1);
    for (const o of everyone) if (o !== a && o.dist > a.dist && o.dist - a.dist < 650 && Math.abs(o.x - a.x) < .34) goal = Math.min(goal, Math.max(0, o.speed) * .97);
    if (a.finished) goal = a.max * .4;
    a.speed += clamp(goal - a.speed, -a.accel * 3 * dt, a.accel * dt);
    a.prevRel = a.dist - oldDist;
    a.dist += a.speed * dt;
    if (!a.finished && a.dist >= r.finish) a.finished = r.time;
    if (r.mode === 'endless' && a.dist < p.dist - 14000) { a.dist = p.dist + rnd(24000, 38000); a.speed = a.max * .8; a.x = a.tx = pick([-.66, 0, .66]); a.prevRel = a.dist - p.dist; }
  }
  // traffic
  for (const t of r.traffic) {
    t.prevRel = t.dist - oldDist;
    if (r.mode !== 'traffic') { t.think -= dt; if (t.think <= 0) { t.think = rnd(3, 8); if (Math.abs(t.dist - p.dist) > 3500 && Math.random() < .35) t.tx = pick([-.66, 0, .66]); } }
    if (!r.traffic.some(o => o !== t && Math.abs(o.dist - t.dist) < 700 && Math.abs(o.x - t.tx) < .35)) t.x += clamp(t.tx - t.x, -.45 * dt, .45 * dt);
    for (const o of r.traffic) if (o !== t && t.dir > 0 && o.dir > 0 && o.dist > t.dist && o.dist - t.dist < 800 && Math.abs(o.x - t.x) < .3) t.speed = Math.min(t.speed, o.speed);
    t.dist += t.speed * dt;
  }
  r.traffic = r.traffic.filter(t => t.dist > p.dist - 5000 && t.dist < p.dist + 60000 && t.dist < r.finish + 4000);
  r.trafficTimer -= dt;
  if (r.trafficTimer <= 0 && r.traffic.length < trafficTarget()) { r.trafficTimer = .25; spawnTraffic(p.dist + rnd(24000, 40000)); }

  // vehicle collisions and near misses
  for (const o of r.rivals.concat(r.traffic)) {
    const rel = o.dist - p.dist, prev = o.prevRel === undefined ? rel : o.prevRel;
    const len = (o.len + CAR_LEN) / 2, dx = p.x - o.x, wid = (o.width + .36) / 2;
    const swept = Math.min(prev, rel) < len && Math.max(prev, rel) > -len;
    if (swept && Math.abs(dx) < wid && !r.done) {
      const away = dx >= 0 ? 1 : -1;
      if (Math.abs(rel) < len * .55 && Math.abs(dx) > wid * .6) { p.x = o.x + away * (wid + .02); p.speed *= .985; if (p.hit <= 0) crash(.35, 'SIDE SWIPE'); }
      else if (prev > 0 || o.dir < 0) {
        const head = o.dir < 0;
        if (p.hit <= 0) crash(head ? 1 : .7, head ? 'HEAD-ON CRASH!' : 'CRASH!');
        p.speed = head ? p.speed * .2 : Math.min(p.speed, Math.max(0, o.speed) * .8);
        if (head) { o.dist = p.dist - len - 300; } else { p.dist = o.dist - len - 20; }
        p.x = clamp(o.x + away * (wid + .06), -1, 1);
      } else { o.dist = p.dist - len - 10; o.speed = Math.min(o.speed, p.speed * .85); }
    } else if (prev > 0 && rel <= 0 && !r.done) {
      r.overtakes++; r.bonus += 100;
      if (Math.abs(dx) < wid + .24 && p.speed > max * .45) {
        r.near++; r.combo = r.comboT > 0 ? r.combo + 1 : 1; r.comboT = 3.5;
        const pts = 150 * r.combo; r.bonus += pts; p.nitro = Math.min(100, p.nitro + 9);
        if (r.mode === 'traffic') r.coins += 5 * Math.min(r.combo, 5);
        popup('NEAR MISS x' + r.combo + '  +' + pts); Sound.whoosh();
      }
    }
  }
  r.comboT -= dt;
  r.score = Math.floor((p.dist - r.start) / KM * 1000) + r.bonus;
  r.place = 1 + r.rivals.filter(a => r.mode === 'career' && a.finished ? true : a.dist > p.dist).length;

  // ghost recording
  if (r.mode === 'trial' && !r.done) { r.recT -= dt; if (r.recT <= 0) { r.recT += .2; r.rec.push([Math.round(p.dist), +p.x.toFixed(2)]); } }

  const drift = Math.abs(p.steer) > .55 && Math.abs(seg.curve) > 1.5 && sp > .6 ? 1 : 0;
  Sound.engine(p.speed / (car.top * KMH), gas, p.boost, Math.max(drift * .8, brake && sp > .35 && !r.done ? 1 : 0, p.spin > 0 ? 1 : 0), r.weather === 'rain' ? r.wAmt : 0);

  // mode rules
  if (!r.done) {
    if (r.mode === 'endless') {
      r.timeLeft -= dt;
      if (p.dist >= r.nextCp) { r.cps++; const add = Math.max(14, 26 - r.cps); r.timeLeft += add; r.nextCp += KM; r.coins += 50; popup('CHECKPOINT +' + add + 's'); Sound.beep(true); }
      if (r.timeLeft <= 0) { r.timeLeft = 0; endRace('TIME UP'); }
    }
    if (r.mode === 'traffic' && r.health <= 0) endRace('WRECKED');
    else if (p.dist >= r.finish) endRace('FINISH!');
  } else { r.doneTimer -= dt; if (r.doneTimer <= 0) showResults(); }
}

function endRace(title) {
  const r = race, p = r.p, s = save.stats;
  r.done = true; r.doneTimer = 2.4; r.title = title; p.boost = false;
  const won = title === 'FINISH!';
  popup(title); Sound.fanfare(won || r.mode === 'endless');
  const km = (p.dist - r.start) / KM, lines = [['Time', fmtTime(r.time)], ['Distance', km.toFixed(2) + ' km'], ['Top speed', Math.round(r.topSpeed) + ' km/h'], ['Near misses', r.near]];
  let reward = r.coins + Math.floor(km * 60), sub = '', stars = 0;
  if (r.mode === 'career') {
    r.place = 1 + r.rivals.filter(a => a.finished).length;
    stars = r.place <= 3 ? 4 - r.place : 0;
    if (stars) { const prize = Math.round(r.ev.reward * [0, .4, .65, 1][stars]); reward += prize; r.bonus += stars * 1000; if (r.place === 1) s.wins++;
      save.stars[r.level] = Math.max(save.stars[r.level] || 0, stars); save.career = Math.max(save.career, Math.min(CAREER.length - 1, r.level + 1)); }
    sub = stars ? '★'.repeat(stars) + '  ' + ordinal(r.place) + ' place' + (r.level === CAREER.length - 1 && r.place === 1 ? ' - CHAMPION!' : '') : ordinal(r.place) + ' place. Finish top 3 to advance.';
    lines.unshift(['Position', ordinal(r.place) + ' / ' + (r.rivals.length + 1)]);
  } else if (r.mode === 'trial') {
    const gold = r.km * 3600 / 220 + 3, times = [gold, gold * 1.1, gold * 1.24];
    const m = times.findIndex(t => r.time <= t), key = r.track.id, old = s.best[key];
    if (m >= 0) { const prev = save.medals[key] === undefined ? 3 : save.medals[key]; reward += [600, 350, 200][m]; if (m < prev) { save.medals[key] = m; reward += 400; } if (m === 0) s.wins++; }
    if (!old || r.time < old) { s.best[key] = r.time; save.ghosts[key] = r.rec; sub = 'NEW BEST TIME! '; }
    sub += m >= 0 ? ['GOLD', 'SILVER', 'BRONZE'][m] + ' medal' : 'No medal. Bronze needs ' + fmtTime(times[2]);
    lines.push(['Gold target', fmtTime(gold)], ['Best', fmtTime(s.best[key])]);
  } else if (r.mode === 'endless') {
    sub = km > s.bestEndless ? 'NEW DISTANCE RECORD!' : 'Record: ' + s.bestEndless.toFixed(2) + ' km';
    s.bestEndless = Math.max(s.bestEndless, km); lines.push(['Checkpoints', r.cps]);
  } else {
    if (won) { reward += 800 + r.health * 4; r.bonus += r.health * 20; s.wins++; sub = 'You survived with ' + r.health + '% health!'; } else sub = 'Your car is too damaged to continue.';
    lines.push(['Overtakes', r.overtakes]);
  }
  r.score = Math.floor(km * 1000) + r.bonus;
  if (r.mode === 'traffic') s.bestTraffic = Math.max(s.bestTraffic, r.score);
  save.coins += reward; s.earned += reward; s.races++; s.dist += km; s.time += r.time; s.nearMiss += r.near; s.crashes += r.crashes;
  s.topSpeed = Math.max(s.topSpeed, Math.round(r.topSpeed)); s.bestScore = Math.max(s.bestScore, r.score);
  lines.push(['Score', r.score], ['Coins earned', '+' + reward]);
  r.result = { title: title, sub: sub, lines: lines, next: r.mode === 'career' && stars > 0 && r.level < CAREER.length - 1 };
  persist();
}

function showResults() {
  const res = race.result;
  state = 'results'; Sound.silence();
  $('hud').classList.add('hidden'); $('controls').classList.add('hidden');
  $('res-title').textContent = res.title; $('res-sub').textContent = res.sub;
  $('res-grid').innerHTML = res.lines.map(l => '<div class="tile"><small>' + l[0] + '</small><b>' + l[1] + '</b></div>').join('');
  $('res-next').classList.toggle('hidden', !res.next);
  showScreen('results'); refreshWallet();
}

let hudTimer = 0;
function updateHud() {
  const r = race, p = r.p, set = (id, v) => { const el = $(id); if (el.textContent !== String(v)) el.textContent = v; };
  set('hud-speed', Math.round(p.speed / KMH)); set('hud-gear', Sound.gear);
  $('nitro-fill').style.width = p.nitro + '%'; $('health-fill').style.width = r.health + '%';
  set('hud-score', r.score); set('hud-coins', r.coins);
  const covered = Math.max(0, (p.dist - r.start) / KM);
  if (r.mode === 'career') { set('hud-main', ordinal(r.place) + ' / ' + (r.rivals.length + 1)); set('hud-sub', covered.toFixed(2) + ' / ' + r.km + ' km'); }
  else { set('hud-main', covered.toFixed(2) + ' km'); set('hud-sub', r.mode === 'endless' ? 'Position ' + ordinal(r.place) : r.mode === 'trial' ? r.track.name : 'of ' + r.km + ' km'); }
  if (r.mode === 'endless') { set('hud-time', Math.ceil(r.timeLeft) + 's'); set('hud-time-sub', 'Next checkpoint ' + Math.max(0, (r.nextCp - p.dist) / KM).toFixed(2) + ' km'); $('hud-time').classList.toggle('low', r.timeLeft < 10); }
  else { set('hud-time', fmtTime(r.time)); set('hud-time-sub', r.mode === 'trial' && save.stats.best[r.track.id] ? 'Best ' + fmtTime(save.stats.best[r.track.id]) : r.mode === 'career' ? r.ev.name : ''); }
  if (r.km) { const pos = d => clamp((d - r.start) / (r.finish - r.start), 0, 1) * 100 + '%'; r.meDot.style.left = pos(p.dist); r.rivals.forEach((a, i) => r.dots[i].style.left = pos(a.dist)); }
}

/* ---------- 10. RENDERING ---------- */
function quad(x1, y1, x2, y2, x3, y3, x4, y4, color) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4); ctx.fill(); }
const particles = [];
for (let i = 0; i < 170; i++) particles.push({ x: Math.random(), y: Math.random(), z: Math.random() });

function drawSky(track, progress, offset) {
  if (!skyCache || skyCache.id !== track.id) buildSky(track);
  const s = skyCache;
  ctx.fillStyle = track.grass[0]; ctx.fillRect(0, 0, W, H);
  ctx.drawImage(s.a, 0, 0);
  if (progress > 0) { ctx.globalAlpha = progress; ctx.drawImage(s.b, 0, 0); ctx.globalAlpha = 1; }
  const tile = (img, off) => { let x = -((off % s.tw) + s.tw) % s.tw; for (; x < W; x += s.tw) ctx.drawImage(img, x, 0); };
  tile(s.clouds, clock * 7 + offset * .5); tile(s.far, offset); tile(s.near, offset * 2);
}

function drawSprite(spr, x, y, scale, clip, alpha) {
  const w = spr.w * scale * U, h = w * spr.img.height / spr.img.width, top = y - h;
  if (w < 1.5 || x + w / 2 < 0 || x - w / 2 > W || top >= clip) return;
  const vis = Math.min(h, clip - top);
  ctx.globalAlpha = alpha;
  ctx.drawImage(spr.img, 0, 0, spr.img.width, spr.img.height * vis / h, x - w / 2, top, w, vis);
  ctx.globalAlpha = 1;
}

function drawVehicle(o, x, y, scale, clip, alpha, angle, front) {
  const spr = vehicleSprite(o.look, angle, front);
  const k = 360 * (o.look.type === 'truck' ? 1.02 : 1) * scale * U / SPR.unit, w = SPR.w * k, top = y - SPR.anchor * k;
  if (w < 3 || x + w / 2 < 0 || x - w / 2 > W || top >= clip) return;
  const vis = Math.min(SPR.h, (clip - top) / k);
  ctx.globalAlpha = alpha;
  ctx.drawImage(spr, 0, 0, SPR.w, vis, x - w / 2, top, w, vis * k);
  ctx.globalAlpha = 1;
}

function drawGantry(p, text, color, clip) {
  const x = p.x, y = p.y, w = p.w * 1.28, h = p.scale * 1700 * U, pw = Math.max(2, p.w * .06), bh = h * .3;
  if (y - h > clip || w < 6) return;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, clip); ctx.clip();
  ctx.fillStyle = '#c8cfdc'; ctx.fillRect(x - w, y - h, pw, h); ctx.fillRect(x + w - pw, y - h, pw, h);
  ctx.fillStyle = color; ctx.fillRect(x - w, y - h, w * 2, bh);
  const sq = w * 2 / 24; for (let i = 0; i < 24; i++) { ctx.fillStyle = i % 2 ? '#fff' : '#111'; ctx.fillRect(x - w + i * sq, y - h + bh, sq + 1, sq * .6); }
  ctx.fillStyle = '#fff'; ctx.font = 'italic 900 ' + Math.max(4, bh * .68) + 'px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y - h + bh * .54, w * 1.7);
  ctx.restore();
}

function drawCoin(x, y, scale, phase) {
  const r = 115 * scale * U; if (r < 1) return;
  const rx = r * Math.max(.15, Math.abs(Math.cos(clock * 4 + phase)));
  disc(ctx, x, y - r * 1.5, rx, r, '#b97400'); disc(ctx, x, y - r * 1.5, rx * .84, r * .84, '#ffc828'); disc(ctx, x - rx * .2, y - r * 1.75, rx * .3, r * .35, '#fff2ae');
}

function project(pt, camX, camY, camZ, depth) {
  pt.z = camZ;
  const sc = depth / Math.max(1, camZ);
  pt.scale = sc; pt.x = W / 2 - sc * camX * U; pt.y = horizon + sc * camY * U; pt.w = sc * ROAD * U;
}

function render() {
  const attract = !race;
  const r = race, track = r ? r.track : TRACKS[save.track];
  const dist = r ? r.p.dist : menuDist, N = segments.length;
  const speedPct = r ? r.p.speed / (r.car.top * KMH) : .22;
  const boost = r && r.p.boost;
  const q = quality(), draw = q === 'high' ? 200 : q === 'medium' ? 150 : 110;
  const camDist = dist - PLAYER_Z, baseI = Math.floor(camDist / SEG), basePct = camDist / SEG - baseI;
  const base = segments[((baseI % N) + N) % N], pSeg = segAt(dist), pPct = (dist % SEG) / SEG;
  const camY = CAM_H + lerp(pSeg.y1, pSeg.y2, pPct);
  const camX = r ? r.camX : Math.sin(clock * .2) * .15;
  const depth = CAM_D * (boost ? .9 : 1);
  const night = track.night;
  const progress = r ? clamp((r.p.dist - r.start) / (r.km ? r.finish - r.start : 6 * KM), 0, 1) : 0;
  const weather = r ? r.weather : 'clear', wAmt = r ? r.wAmt : 0;
  const fogDensity = weather === 'fog' ? 3 + wAmt * 9 : weather === 'dust' ? 3 + wAmt * 4 : weather === 'rain' || weather === 'snow' ? 3.4 : 2.4;

  ctx.save();
  if (shake > .01) ctx.translate(rnd(-1, 1) * shake * H * .022, rnd(-1, 1) * shake * H * .018);
  if (boost) ctx.translate(rnd(-1, 1) * H * .0035, rnd(-1, 1) * H * .0035);
  if (r) { const lean = -r.p.steer * Math.min(1, speedPct) * .012; ctx.translate(W / 2, H * .7); ctx.rotate(lean); ctx.scale(1.045, 1.045); ctx.translate(-W / 2, -H * .7); }
  drawSky(track, progress, r ? r.skyX : clock * 6);

  // road, far-to-near projection pass with hill clipping
  let maxY = H * 1.1, x = 0, dx = -base.curve * basePct;
  for (let n = 0; n < draw; n++) {
    const i = baseI + n, s = segments[((i % N) + N) % N];
    s.clip = maxY; s.cars.length = 0; s.abs = i;
    const z1 = (n - basePct) * SEG;
    project(s.p1, camX * ROAD + x, camY - s.y1, z1, depth);
    project(s.p2, camX * ROAD + x + dx, camY - s.y2, z1 + SEG, depth);
    x += dx; dx += s.curve;
    const a = s.p1, b = s.p2;
    if (a.z <= 60 || b.y >= a.y || b.y >= maxY) continue;
    const band = Math.floor(i / 3) & 1, y1 = a.y, y2 = b.y;
    ctx.fillStyle = track.grass[band]; ctx.fillRect(-60, y2, W + 120, y1 - y2 + 1.5);
    if (track.water) quad(a.x + a.w * 2.1, y1 + 1, b.x + b.w * 2.1, y2, W + 60, y2, W + 60, y1 + 1, track.water[band]);
    quad(a.x - a.w * 1.16, y1 + 1, b.x - b.w * 1.16, y2, b.x + b.w * 1.16, y2, a.x + a.w * 1.16, y1 + 1, track.rumble[band]);
    quad(a.x - a.w * 1.04, y1 + 1, b.x - b.w * 1.04, y2, b.x + b.w * 1.04, y2, a.x + a.w * 1.04, y1 + 1, track.road[band]);
    const line = (off, wid, col) => quad(a.x + a.w * (off - wid), y1 + 1, b.x + b.w * (off - wid), y2, b.x + b.w * (off + wid), y2, a.x + a.w * (off + wid), y1 + 1, col);
    line(-.97, .012, '#f4f4f4'); line(.97, .012, '#f4f4f4');
    if (r && r.mode === 'traffic') { line(-.015, .007, '#ffc21c'); line(.015, .007, '#ffc21c'); if (band) { line(-.5, .008, '#e8e8e8'); line(.5, .008, '#e8e8e8'); } }
    else if (band) { line(-.33, .01, '#e8e8e8'); line(.33, .01, '#e8e8e8'); }
    const startI = r ? Math.floor(r.start / SEG) + 3 : -1, finI = r && r.km ? Math.floor(r.finish / SEG) : -1;
    if (i === startI || i === finI || i === finI + 1) for (let c = 0; c < 12; c++) line(-.917 + c * .1667, .0835, (c + i) & 1 ? '#fff' : '#111');
    if (weather === 'rain') quad(a.x - a.w, y1 + 1, b.x - b.w, y2, b.x + b.w, y2, a.x + a.w, y1 + 1, 'rgba(90,130,190,' + (.17 * wAmt) + ')');
    if (weather === 'snow' && band) { line(-.92, .06, 'rgba(240,248,255,' + (.5 * wAmt) + ')'); line(.92, .06, 'rgba(240,248,255,' + (.5 * wAmt) + ')'); }
    const fog = 1 - 1 / Math.exp(Math.pow(n / draw, 2) * fogDensity);
    if (fog > .02) { ctx.globalAlpha = fog; ctx.fillStyle = track.fog; ctx.fillRect(-60, y2, W + 120, y1 - y2 + 1.5); ctx.globalAlpha = 1; }
    maxY = y2;
  }

  // collect vehicles into segments
  if (r) {
    const addCar = o => { const i = Math.floor(o.dist / SEG), n = i - baseI; if (n > 0 && n < draw) segments[i % N].cars.push(o); };
    r.rivals.forEach(addCar); r.traffic.forEach(addCar);
    if (r.ghost) {
      const k = r.time / .2, a = r.ghost[Math.floor(k)], b = r.ghost[Math.floor(k) + 1];
      if (a && b) addCar({ ghost: true, dist: lerp(a[0], b[0], k % 1), x: lerp(a[1], b[1], k % 1), look: { type: 'sport', color: '#9fdcff', w: 1, h: 1, wing: 0 } });
    }
  }
  const playerN = Math.floor(dist / SEG) - baseI;

  // sprites, vehicles and barriers: far to near
  for (let n = draw - 1; n > 0; n--) {
    const i = baseI + n, s = segments[((i % N) + N) % N], a = s.p1, b = s.p2;
    const fade = clamp(1.25 - Math.pow(n / draw, 2) * fogDensity * .42, 0, 1);
    if (a.z > 120 && b.y < s.clip) {
      [-1, 1].forEach(side => {
        const x1 = a.x + a.w * 1.2 * side, x2 = b.x + b.w * 1.2 * side, h1 = a.scale * U, h2 = b.scale * U;
        const ya = Math.min(a.y, s.clip), yb = Math.min(b.y, s.clip);
        ctx.globalAlpha = fade;
        if (track.barrier === 'concrete') {
          quad(x1, ya, x2, yb, x2, yb - h2 * 170, x1, ya - h1 * 170, (Math.floor(i / 4) & 1) ? '#8c93a8' : '#767d92');
          quad(x1, ya - h1 * 140, x2, yb - h2 * 140, x2, yb - h2 * 170, x1, ya - h1 * 170, side < 0 ? '#27d9ff' : '#ff2e88');
        } else {
          quad(x1, ya - h1 * 90, x2, yb - h2 * 90, x2, yb - h2 * 175, x1, ya - h1 * 175, Math.abs(s.curve) > 2 && (Math.floor(i / 3) & 1) ? '#d6303a' : '#b9c2d1');
          if (i % 3 === 0) { ctx.fillStyle = '#59606e'; ctx.fillRect(x1 - h1 * 15, ya - h1 * 150, h1 * 30, h1 * 150); }
        }
        ctx.globalAlpha = 1;
      });
    }
    if (a.z > 150) for (const sp of s.sprites) drawSprite(sp.s, a.x + a.w * sp.x, a.y, a.scale, s.clip, fade);
    if (r && a.z > 150) {
      const si = Math.floor(r.start / SEG) + 3;
      if (i === si) drawGantry(a, 'START', '#17223f', s.clip);
      if (r.km && i === Math.floor(r.finish / SEG)) drawGantry(a, 'FINISH', '#d0202f', s.clip);
      if (r.mode === 'endless' && i === Math.floor(r.nextCp / SEG)) drawGantry(a, 'CHECKPOINT', '#0b7d58', s.clip);
    }
    const lap = Math.floor(i / N);
    if (r && n > 1) for (const it of s.items) {
      if (it.lap === lap) continue;
      const ix = a.x + a.w * it.x;
      if (a.z < 300) continue;
      if (it.t === 'coin') { if (a.y - 200 * a.scale * U < s.clip) { ctx.globalAlpha = fade; drawCoin(ix, a.y, a.scale, i * .3); ctx.globalAlpha = 1; } }
      else drawSprite(props[it.t], ix, a.y + (it.t === 'oil' ? a.scale * U * 40 : 0), a.scale, it.t === 'oil' ? s.clip + a.scale * U * 40 : s.clip, fade);
    }
    // vehicles in this segment, with the player drawn at the correct depth
    if (s.cars.length) s.cars.sort((m, o) => o.dist - m.dist);
    let drawn = false;
    for (const o of s.cars) {
      if (n === playerN && !drawn && o.dist < dist) { drawPlayer(); drawn = true; }
      const pct = (o.dist % SEG) / SEG, sc = lerp(a.scale, b.scale, pct), ox = lerp(a.x, b.x, pct) + lerp(a.w, b.w, pct) * o.x, oy = lerp(a.y, b.y, pct);
      if (a.z + pct * SEG < 380) continue;
      const angle = clamp((W / 2 - ox) / W * .55, -.3, .3);
      drawVehicle(o, ox, oy, sc, s.clip, o.ghost ? .4 : fade, angle, o.dir < 0);
      if (night && o.dir < 0) { ctx.globalCompositeOperation = 'lighter'; disc(ctx, ox, oy - sc * U * 210, sc * U * 330, sc * U * 90, 'rgba(255,240,180,.22)'); ctx.globalCompositeOperation = 'source-over'; }
    }
    if (r && n === playerN && !drawn) drawPlayer();
  }

  function drawPlayer() {
    const p = r.p, sc = lerp(pSeg.p1.scale, pSeg.p2.scale, pPct) || depth / PLAYER_Z;
    const scale = depth / PLAYER_Z, px = W / 2 + (p.x - r.camX) * ROAD * scale * U;
    const bounce = Math.sin(clock * 38) * Math.min(1, speedPct) * (p.off ? H * .008 : H * .0012);
    const py = horizon + scale * CAM_H * U + bounce;
    const unit = 360 * scale * U;                  // screen pixels per car unit
    const angle = p.steer * .22 + pSeg.curve * .012 + (p.spin > 0 ? Math.sin(clock * 15) * .5 : 0);
    if (night || weather === 'fog') {              // headlight beams
      ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(0, py - unit * .5, 0, horizon + U * .28);
      g.addColorStop(0, 'rgba(255,238,190,.22)'); g.addColorStop(1, 'rgba(255,238,190,0)');
      [-1, 1].forEach(s => quad(px + s * unit * .75, py - unit * .5, px + s * unit * .25, py - unit * .5, px + s * unit * .05 + angle * unit * 4, horizon + U * .28, px + s * unit * 2.1 + angle * unit * 4, horizon + U * .28, g));
      ctx.globalCompositeOperation = 'source-over';
    }
    const look = { type: 'sport', color: r.car.color, w: r.car.w, h: r.car.h, wing: r.car.wing };
    if (weather === 'rain' || night) {             // reflection on the road
      ctx.save(); ctx.translate(0, py * 2 - unit * .05); ctx.scale(1, -1); drawVehicle({ look: look }, px, py, scale * 1, H * 2, weather === 'rain' ? .25 * wAmt : .1, angle); ctx.restore();
    }
    if (!(p.hit > 0 && Math.floor(clock * 14) % 2)) drawVehicle({ look: look }, px, py, scale, H * 2, 1, angle);
    else drawVehicle({ look: look }, px, py, scale, H * 2, .55, angle);
    const k = unit / SPR.unit, oy = py - SPR.anchor * k;
    const at = (lx, ly, lz) => {                    // model point -> screen
      const cy = Math.cos(Math.round(angle * 20) / 20), sy = Math.sin(Math.round(angle * 20) / 20), cp = Math.cos(SPR.pitch), spt = Math.sin(SPR.pitch);
      const mx = lx * cy + lz * sy, mz = -lx * sy + lz * cy, my = ly - .6, vy = my * cp + mz * spt, vz = mz * cp - my * spt + SPR.dist;
      return [px + mx * SPR.f / vz * k, oy + (SPR.cy - vy * SPR.f / vz) * k];
    };
    ctx.globalCompositeOperation = 'lighter';
    if (p.braking && !r.done) [-1, 1].forEach(s => { const q2 = at(s * .6 * r.car.w, .74, -2.22); disc(ctx, q2[0], q2[1], unit * .34, unit * .17, 'rgba(255,20,40,.35)'); disc(ctx, q2[0], q2[1], unit * .17, unit * .07, 'rgba(255,90,100,.8)'); });
    if (p.boost) [-1, 1].forEach(s => {             // blue exhaust flames
      const e = at(s * .55 * r.car.w, .41, -2.25), len = unit * rnd(.7, 1.15);
      [[.2, 1, 'rgba(20,90,255,.65)'], [.13, .72, 'rgba(40,200,255,.8)'], [.07, .45, 'rgba(230,250,255,.95)']].forEach(f => {
        ctx.fillStyle = f[2]; ctx.beginPath(); ctx.moveTo(e[0] - unit * f[0], e[1]); ctx.quadraticCurveTo(e[0] - unit * f[0] * .7, e[1] + len * f[1] * .6, e[0] + rnd(-.05, .05) * unit, e[1] + len * f[1]);
        ctx.quadraticCurveTo(e[0] + unit * f[0] * .7, e[1] + len * f[1] * .6, e[0] + unit * f[0], e[1]); ctx.quadraticCurveTo(e[0], e[1] - unit * f[0] * .7, e[0] - unit * f[0], e[1]); ctx.fill();
      });
    });
    ctx.globalCompositeOperation = 'source-over';
    if (speedPct > .25 && (p.off || p.spin > 0 || (p.braking && !r.done) || weather === 'rain' || weather === 'snow')) {   // smoke, dust and spray
      const col = p.off ? track.grass[0] : weather === 'rain' ? '#b9d0ee' : '#e8e8ee';
      ctx.globalAlpha = .28; for (let i = 0; i < 8; i++) disc(ctx, px + (i % 2 ? 1 : -1) * unit * rnd(.7, 1.15), py - unit * rnd(0, .4), unit * rnd(.08, .24), unit * rnd(.06, .16), col); ctx.globalAlpha = 1;
    }
  }
  ctx.restore();
  if (attract) return;

  // time of day tint, weather
  if (progress > .35 && !night) { ctx.fillStyle = 'rgba(40,20,70,' + (progress - .35) * .28 + ')'; ctx.fillRect(0, 0, W, H); }
  const count = q === 'low' ? 60 : q === 'medium' ? 110 : 170;
  if (weather === 'rain' && wAmt > .05) {
    ctx.fillStyle = 'rgba(15,25,50,' + .25 * wAmt + ')'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(190,215,255,' + .55 * wAmt + ')'; ctx.lineWidth = Math.max(1, H * .0025); ctx.beginPath();
    for (let i = 0; i < count; i++) { const p = particles[i], y = ((p.y + clock * (1.6 + p.z)) % 1) * H, px = ((p.x - y / H * .08 + 2) % 1) * W; ctx.moveTo(px, y); ctx.lineTo(px - H * .012 - (px - W / 2) * speedPct * .02, y + H * (.03 + .04 * p.z)); }
    ctx.stroke();
    if (Math.random() < .0025 * wAmt) { flash = .45; Sound.burst(1.4, 'lowpass', 400, .35, 60); }
  } else if (weather === 'snow' && wAmt > .05) {
    ctx.fillStyle = 'rgba(255,255,255,' + .85 * wAmt + ')'; ctx.beginPath();
    for (let i = 0; i < count; i++) { const p = particles[i], t = (clock * (.12 + p.z * .2) + p.y) % 1, spread = 1 + t * speedPct * 1.2, sx = W / 2 + ((p.x + Math.sin(clock + i) * .02) - .5) * W * spread, sy = horizon * .2 + (t - .1) * H * spread * .95, rad = H * .002 + p.z * t * H * .006; ctx.moveTo(sx + rad, sy); ctx.arc(sx, sy, rad, 0, TAU); }
    ctx.fill();
  } else if ((weather === 'fog' || weather === 'dust') && wAmt > .05) {
    const g = ctx.createLinearGradient(0, horizon - H * .25, 0, horizon + H * .3), c = hexRgb(track.fog).join(',');
    g.addColorStop(0, 'rgba(' + c + ',0)'); g.addColorStop(.5, 'rgba(' + c + ',' + .6 * wAmt + ')'); g.addColorStop(1, 'rgba(' + c + ',0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }

  // motion blur (radial zoom), speed lines and vignette
  if (boost && q === 'high') {
    ctx.globalAlpha = .16; const z = 1.035;
    ctx.drawImage(canvas, W / 2 - W * z / 2, horizon - horizon * z, W * z, H * z); ctx.globalAlpha = 1;
  }
  if (speedPct > .78 || boost) {
    const n = boost ? 46 : Math.floor((speedPct - .78) * 60);
    ctx.strokeStyle = boost ? 'rgba(170,225,255,.6)' : 'rgba(255,255,255,.28)'; ctx.lineWidth = Math.max(1, H * .0028); ctx.beginPath();
    for (let i = 0; i < n; i++) { const a = Math.random() * TAU, d = rnd(.52, .85), l = rnd(.08, .2), c = Math.cos(a) * W * .75, s = Math.sin(a) * H * .85; ctx.moveTo(W / 2 + c * d, horizon + s * d); ctx.lineTo(W / 2 + c * (d + l), horizon + s * (d + l)); }
    ctx.stroke();
  }
  const vg = ctx.createRadialGradient(W / 2, H * .55, H * .35, W / 2, H * .55, Math.max(W, H) * .75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, boost ? 'rgba(0,30,90,.6)' : 'rgba(0,0,0,.38)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  if (flash > .01) { ctx.fillStyle = 'rgba(255,240,230,' + Math.min(.55, flash) + ')'; ctx.fillRect(0, 0, W, H); }
}

// rotating 3D car used in the main menu and garage
let garageIndex = 0;
function renderShowroom(garage) {
  const car = garage ? CARS[garageIndex] : carById(save.car), land = W >= H;
  let cx, cy, size;
  if (garage) {
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#060815'); g.addColorStop(.62, '#1c2347'); g.addColorStop(.63, '#10142a'); g.addColorStop(1, '#05060d'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    for (let i = -4; i <= 4; i++) quad(W * .5 + i * W * .13, 0, W * .5 + i * W * .13 + W * .018, 0, W * .5 + i * W * .08 + W * .01, H * .22, W * .5 + i * W * .08, H * .22, 'rgba(120,200,255,.16)');
    const panel = Math.min(300 * scaleQ, W * .44);
    cx = land ? (W - panel) / 2 : W / 2; cy = land ? H * .56 : H * .32; size = land ? Math.min(W - panel, H * 1.35) : Math.min(W, H * .6);
  } else { cx = land ? W * .73 : W / 2; cy = land ? H * .64 : H * .24; size = land ? Math.min(W * .52, H * 1.2) : Math.min(W * .95, H * .5); }
  const py = cy + size * .13;
  const gl = ctx.createRadialGradient(cx, py, size * .1, cx, py, size * .52);
  gl.addColorStop(0, 'rgba(39,217,255,.35)'); gl.addColorStop(1, 'rgba(39,217,255,0)');
  ctx.save(); ctx.translate(cx, py); ctx.scale(1, .32);
  ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(0, 0, size * .52, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(9,12,26,.9)'; ctx.beginPath(); ctx.arc(0, 0, size * .4, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#ff5a2e'; ctx.lineWidth = size * .012; ctx.beginPath(); ctx.arc(0, 0, size * .4, 0, TAU); ctx.stroke();
  disc(ctx, 0, 0, size * .27, size * .27, 'rgba(0,0,0,.45)'); ctx.restore();
  const md = getModel({ type: 'sport', color: car.color, w: car.w, h: car.h, wing: car.wing });
  drawModel(ctx, md.m, { yaw: clock * .55 + .7, pitch: .27, dist: 10, f: size * 1.55, cx: cx, cy: cy });
}

/* ---------- 11. MENUS ---------- */
function showScreen(name) {
  $$('.screen').forEach(s => s.classList.toggle('show', s.id === 'scr-' + name));
}
function refreshWallet() { $$('.js-coins').forEach(e => e.textContent = save.coins); }
let toastT = 0;
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 3000); }

function go(name) {
  state = name;
  if (race) { race = null; menuSetup(); }
  Sound.silence(); clearInput();
  $('hud').classList.add('hidden'); $('controls').classList.add('hidden');
  if (name === 'garage') { garageIndex = CARS.findIndex(c => c.id === save.car); fillGarage(); }
  if (name === 'tracks') fillTracks();
  if (name === 'career') fillCareer();
  if (name === 'stats') fillStats();
  if (name === 'settings') fillSettings();
  if (name === 'modes') { $('mode-track').textContent = TRACKS[save.track].name; $('mode-car').textContent = carById(save.car).name; }
  $('menu-car-name').textContent = carById(save.car).name;
  refreshWallet(); syncSound(); showScreen(name);
}
function menuSetup() { buildTrack(TRACKS[save.track], 1500, 0); skyCache = null; menuDist = 4000; }

function fillGarage() {
  const c = CARS[garageIndex], owned = save.owned.includes(c.id);
  $('car-name').textContent = c.name; $('car-desc').textContent = c.desc;
  const rows = [['Top speed', c.top / 350, c.top], ['Acceleration', c.accel / 116, c.accel], ['Handling', c.handling / 3.2, Math.round(c.handling * 31)], ['Braking', c.brake / 265, c.brake], ['Nitro', (c.nitro - 1.2) / .16, Math.round((c.nitro - 1) * 100) + '%']];
  $('car-stats').innerHTML = rows.map(s => '<div class="stat"><span>' + s[0] + '</span><div><i style="width:' + Math.round(s[1] * 100) + '%"></i></div><b>' + s[2] + '</b></div>').join('');
  const b = $('car-action');
  b.disabled = save.car === c.id || (!owned && save.coins < c.price);
  b.textContent = save.car === c.id ? 'Selected ✓' : owned ? 'Select car' : save.coins >= c.price ? 'Unlock for ' + c.price + ' coins' : 'Need ' + c.price + ' coins';
}
function fillTracks() {
  const list = $('track-list'); list.innerHTML = '';
  TRACKS.forEach((t, i) => {
    const b = document.createElement('button'); b.className = 'card' + (i === save.track ? ' selected' : '');
    const c = makeCanvas(240, 110), g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 65);
    gr.addColorStop(0, t.sky[0]); gr.addColorStop(1, t.sky[2]); g.fillStyle = gr; g.fillRect(0, 0, 240, 65);
    g.fillStyle = t.grass[0]; g.fillRect(0, 60, 240, 50);
    if (t.water) { g.fillStyle = t.water[0]; g.fillRect(150, 60, 90, 50); }
    poly(g, [[112, 60], [128, 60], [215, 110], [25, 110]], t.road[0]); poly(g, [[119, 62], [121, 62], [125, 110], [115, 110]], '#fff');
    [[8, 20, 70], [170, 20, 70], [55, 38, 38], [150, 38, 38]].forEach((p, k) => { const set = props[t.props[k % 2]], sp = set[k % set.length], w = p[2] * sp.img.width / sp.img.height * 1.1; g.drawImage(sp.img, p[0], p[1], w, w * sp.img.height / sp.img.width); });
    const best = save.stats.best[t.id], medal = save.medals[t.id];
    b.appendChild(c);
    b.insertAdjacentHTML('beforeend', '<strong>' + t.name + '</strong><span>' + t.desc + (best ? '<br>Best: ' + fmtTime(best) + (medal !== undefined ? ' · ' + ['Gold', 'Silver', 'Bronze'][medal] : '') : '') + '</span>');
    b.onclick = () => { Sound.click(); save.track = i; persist(); menuSetup(); fillTracks(); toast(t.name + ' selected'); };
    list.appendChild(b);
  });
  $$('#seg-weather button').forEach(b => b.classList.toggle('on', b.dataset.v === save.weather));
}
function fillCareer() {
  const list = $('career-list'); list.innerHTML = '';
  CAREER.forEach((ev, i) => {
    const locked = i > save.career, st = save.stars[i] || 0, b = document.createElement('button');
    b.className = 'card' + (locked ? ' locked' : i === save.career ? ' selected' : '');
    b.innerHTML = '<strong>' + (i + 1) + '. ' + ev.name + '</strong><span>' + TRACKS[ev.track].name + ' · ' + ev.km + ' km · ' + ev.rivals + ' rivals<br>Prize: ' + ev.reward + ' coins</span><div class="stars">' + (locked ? '🔒' : '★'.repeat(st) + '☆'.repeat(3 - st)) + '</div>';
    b.onclick = () => { if (locked) toast('Finish the previous event in the top 3'); else { Sound.click(); startRace('career', i); } };
    list.appendChild(b);
  });
}
function fillStats() {
  const s = save.stats;
  const rows = [['Races', s.races], ['Wins', s.wins], ['Distance', s.dist.toFixed(1) + ' km'], ['Time raced', Math.floor(s.time / 60) + ' min'], ['Top speed', s.topSpeed + ' km/h'], ['Best score', s.bestScore],
    ['Best endless', s.bestEndless.toFixed(2) + ' km'], ['Best traffic score', s.bestTraffic], ['Near misses', s.nearMiss], ['Crashes', s.crashes], ['Coins earned', s.earned], ['Cars owned', save.owned.length + ' / ' + CARS.length],
    ['Career stars', save.stars.reduce((a, b) => a + (b || 0), 0) + ' / ' + CAREER.length * 3]].concat(TRACKS.map(t => [t.name + ' best', s.best[t.id] ? fmtTime(s.best[t.id]) : '—']));
  $('stat-grid').innerHTML = rows.map(r => '<div class="tile"><small>' + r[0] + '</small><b>' + r[1] + '</b></div>').join('');
}
function fillSettings() {
  $$('.toggle').forEach(b => { const on = !!save.set[b.dataset.set]; b.classList.toggle('on', on); b.textContent = on ? 'ON' : 'OFF'; });
  $('vol-music').value = save.set.volMusic; $('vol-sfx').value = save.set.volSfx; $('gyro-sens').value = save.set.sens;
  $$('#seg-quality button').forEach(b => b.classList.toggle('on', b.dataset.v === save.set.quality));
}
function syncSound() {
  ['tg-music', 'tg-music2'].forEach(id => $(id).classList.toggle('off', !save.set.music));
  ['tg-sfx', 'tg-sfx2'].forEach(id => $(id).classList.toggle('off', !save.set.sfx));
  Sound.volumes();
}
function goFullscreen(toggle) {
  try {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement) { if (toggle) d.exitFullscreen(); return; }
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    if (!req) { if (toggle) toast('Fullscreen is not supported here'); return; }
    const done = req.call(el);
    if (done && done.then) done.then(() => { if (screen.orientation && screen.orientation.lock) screen.orientation.lock('landscape').catch(() => {}); }).catch(() => { if (toggle) toast('Fullscreen was blocked by this browser'); });
  } catch (e) {}
}
function togglePause() {
  if (state === 'race' && race && !race.done) { state = 'pause'; Sound.silence(); clearInput(); showScreen('pause'); syncSound(); }
  else if (state === 'pause') { state = 'race'; Sound.init(); Sound.racing = true; clearInput(); showScreen(null); }
}

function bindUI() {
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { Sound.init(); Sound.click(); go(b.dataset.go); }));
  $$('[data-mode]').forEach(b => b.addEventListener('click', () => { Sound.init(); Sound.click(); startRace(b.dataset.mode); }));
  const move = d => { Sound.click(); garageIndex = (garageIndex + d + CARS.length) % CARS.length; fillGarage(); };
  $('car-prev').onclick = () => move(-1); $('car-next').onclick = () => move(1);
  $('car-action').onclick = () => {
    const c = CARS[garageIndex];
    if (!save.owned.includes(c.id)) { if (save.coins < c.price) return; save.coins -= c.price; save.owned.push(c.id); Sound.fanfare(true); toast(c.name + ' unlocked!'); } else Sound.click();
    save.car = c.id; persist(); fillGarage(); refreshWallet();
  };
  $$('#seg-weather button').forEach(b => b.onclick = () => { save.weather = b.dataset.v; persist(); fillTracks(); });
  $$('#seg-quality button').forEach(b => b.onclick = () => { save.set.quality = b.dataset.v; autoDrop = 0; persist(); resize(); fillSettings(); });
  $$('.toggle').forEach(b => b.onclick = () => {
    const k = b.dataset.set; save.set[k] = !save.set[k]; persist(); fillSettings(); syncSound(); Sound.click();
    if (k === 'gyro' && save.set.gyro) { tilt.zero = null; enableTilt(); toast('Tilt your phone like a steering wheel'); }
  });
  $('vol-music').oninput = e => { save.set.volMusic = +e.target.value; Sound.volumes(); persist(); };
  $('vol-sfx').oninput = e => { save.set.volSfx = +e.target.value; Sound.volumes(); persist(); };
  $('vol-sfx').onchange = () => Sound.coin();
  $('gyro-sens').oninput = e => { save.set.sens = +e.target.value; persist(); };
  const flip = k => () => { Sound.init(); save.set[k] = !save.set[k]; persist(); syncSound(); };
  $('tg-music').onclick = $('tg-music2').onclick = flip('music');
  $('tg-sfx').onclick = $('tg-sfx2').onclick = flip('sfx');
  let armed = 0;
  $('btn-reset').onclick = () => {
    if (Date.now() - armed > 3000) { armed = Date.now(); toast('Tap Reset again to erase everything'); return; }
    save = JSON.parse(JSON.stringify(DEFAULTS)); persist(); armed = 0; menuSetup(); fillSettings(); syncSound(); refreshWallet(); resize(); toast('Progress erased');
  };
  $('btn-full').onclick = () => goFullscreen(true);
  $('btn-pause').onclick = togglePause; $('btn-resume').onclick = togglePause;
  $('btn-restart').onclick = () => startRace(race.mode, race.level);
  $('btn-quit').onclick = () => go('menu');
  $('res-menu').onclick = () => go('menu');
  $('res-retry').onclick = () => startRace(race.mode, race.level);
  $('res-next').onclick = () => startRace('career', race.level + 1);
  $('btn-calibrate').onclick = () => { if (!save.set.gyro) toast('Turn on tilt steering in Settings first'); else if (!tilt.seen) toast('No tilt sensor data yet'); else { tilt.zero = tilt.raw; toast('Tilt centred'); } };
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (state === 'race') togglePause(); if (Sound.ctx) Sound.ctx.suspend(); }
    else if (Sound.ctx) Sound.ctx.resume();
  });
}

/* ---------- 12. MAIN LOOP ---------- */
let last = 0, slow = 0, frames = 0;
function frame(t) {
  requestAnimationFrame(frame);
  const real = last ? (t - last) / 1000 : .016; last = t;
  const dt = Math.min(.05, real);
  if (state === 'pause') return;
  clock += dt;
  shake = Math.max(0, shake - dt * 2.2); flash = Math.max(0, flash - dt * 2);
  if (race && (state === 'race' || state === 'results')) {
    if (state === 'race') {
      let left = dt; while (left > .0001 && state === 'race') { const step = Math.min(left, 1 / 60); update(step); left -= step; }
      hudTimer -= dt; if (hudTimer <= 0 && state === 'race') { hudTimer = .08; updateHud(); }
      // automatic graphics adjustment when the phone is struggling
      frames++; if (real > .028) slow++;
      if (frames >= 150) { if (save.set.quality === 'auto' && slow > 100 && autoDrop < 2) { autoDrop++; resize(); } frames = slow = 0; }
    }
    render();
  } else if (state === 'garage') renderShowroom(true);
  else { menuDist += dt * 2600; render(); if (state === 'menu') renderShowroom(false); }
}

buildProps(); resize(); menuSetup(); bindUI(); go('menu'); requestAnimationFrame(frame);

// small hook used for testing in the browser console
window.TurboRush = { get race() { return race; }, get state() { return state; } };
})();
