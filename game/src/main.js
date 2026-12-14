// Lantern Tide — game loop, input, cast/bite/fight state machine, audio.
import { VIEW, DAY_SECONDS, ZONES, GEAR, FIGHT, zoneAtX, ratingFor } from './config.js';
import { SPECIES, pickSpecies, rollWeight, catchCoins } from './species.js';
import { drawScene } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);

// Deterministic seeded RNG so screenshots and tests reproduce exactly.
let seed = parseInt(params.get('seed') || '7', 10) >>> 0;
function rng() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}
const rand = (lo, hi) => lo + rng() * (hi - lo);

const g = {
  phase: 'title', time: 0, dayLeft: DAY_SECONDS,
  coins: 0, catchCount: 0, combo: 1, bestCombo: 1,
  power: 0, previewZone: ZONES[0],
  bobber: { active: false, x: 0, y: 0, vx: 0, vy: 0 },
  hooked: null, tension: 0, tensionCap: 100, surging: false,
  biteTimer: 0, biteWindow: 0, waitFish: null,
  gear: { rod: 0, line: 0, lure: 0 }, shopOpen: false,
  log: [], logCounts: {}, speciesCaught: 0, bestWeight: 0,
  caughtGolden: false, lastCatch: null, rating: '',
  particles: [], floaters: [], toast: null, muted: false,
  ambient: [],
};
window.__game = g; // playtest hook

for (let i = 0; i < 14; i++) {
  const zone = ZONES[i % 3];
  const pool = SPECIES.filter((s) => s.zone === zone.id);
  g.ambient.push({
    species: pool[Math.floor(rng() * pool.length)],
    x: rand(zone.x0 + 40, zone.x1 - 40),
    y: rand(zone.top + 46, zone.bottom - 26),
    dir: rng() < 0.5 ? 1 : -1,
    speed: rand(14, 34), phase: rand(0, 6.28), zone,
  });
}

// ---------- audio: everything synthesized, no files ----------
let audioCtx = null;
function audio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (g.muted) return;
  try {
    const ac = audio(), t0 = ac.currentTime + delay;
    const osc = ac.createOscillator(), gain = ac.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  } catch { /* audio is decoration */ }
}
const sfx = {
  cast: () => tone(900, 0.28, 'sine', 0.05, 240),
  splash: () => tone(300, 0.22, 'triangle', 0.14, 90),
  bite: () => { tone(880, 0.12, 'square', 0.07); tone(1320, 0.16, 'square', 0.07, null, 0.1); },
  hook: () => tone(520, 0.18, 'triangle', 0.16, 980),
  reel: () => tone(1900, 0.03, 'square', 0.025),
  snap: () => tone(1400, 0.3, 'sawtooth', 0.12, 160),
  coin: () => { tone(1180, 0.1, 'square', 0.06); tone(1560, 0.18, 'square', 0.06, null, 0.08); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.32, 'triangle', 0.13, null, i * 0.13)),
  buy: () => tone(740, 0.14, 'triangle', 0.12, 1180),
};

// ---------- helpers ----------
function toast(text) { g.toast = { text, life: 2.6 }; }
function splash(x, y, n = 16, color = 'rgba(220,242,255,0.95)') {
  for (let i = 0; i < n; i++) {
    g.particles.push({
      x, y, vx: rand(-90, 90), vy: rand(-190, -40),
      r: rand(1.6, 3.6), life: rand(0.4, 0.85), maxLife: 0.85, color,
    });
  }
}
function floater(text, x, y, color = '#ffd75e', size = 26) {
  g.floaters.push({ text, x, y, color, size, life: 1.6, maxLife: 1.6 });
}
function castDistance() {
  return 120 + (g.power / 100) * GEAR.rod[g.gear.rod].range;
}
function resetToAim() {
  g.phase = 'aim'; g.power = 0; g.hooked = null; g.tension = 0;
  g.bobber.active = false; g.surging = false;
}

// ---------- flow ----------
function startDay() {
  g.coins = 0; g.catchCount = 0; g.combo = 1; g.bestCombo = 1;
  g.dayLeft = DAY_SECONDS; g.log = []; g.logCounts = {};
  g.speciesCaught = 0; g.bestWeight = 0; g.caughtGolden = false;
  g.gear = { rod: 0, line: 0, lure: 0 }; g.shopOpen = false;
  resetToAim();
}
function releaseCast() {
  const dist = castDistance();
  const targetX = Math.min(VIEW.w - 40, VIEW.rodTipX + dist);
  g.bobber = { active: true, x: VIEW.rodTipX, y: VIEW.rodTipY, tx: targetX, t: 0, dur: 0.55 + g.power / 160 };
  g.phase = 'cast';
  sfx.cast();
}
function bobberLands() {
  const zone = zoneAtX(g.bobber.x);
  g.bobber.y = VIEW.waterY + 2;
  splash(g.bobber.x, VIEW.waterY, 20);
  sfx.splash();
  const lure = GEAR.lure[g.gear.lure];
  const species = pickSpecies(rng, zone.id, lure.rareBonus);
  g.waitFish = {
    species, zone,
    x: g.bobber.x + rand(120, 220) * (rng() < 0.5 ? 1 : -1),
    y: rand(zone.top + 60, zone.bottom - 30),
  };
  g.biteTimer = rand(1.6, 4.2) * lure.biteMul;
  g.phase = 'wait';
  floater(`${zone.name} · ${zone.depth}`, g.bobber.x, VIEW.waterY - 34, '#cfe9ff', 19);
}
function startBite() {
  g.phase = 'bite';
  g.biteWindow = g.waitFish.species.rarity === 'legendary' ? 0.75 : 1.0;
  g.bobber.y = VIEW.waterY + 9;
  splash(g.bobber.x, VIEW.waterY, 12);
  sfx.bite();
}
function hookFish() {
  const { species, zone } = g.waitFish;
  const weight = rollWeight(rng, species);
  g.hooked = {
    species, zone, weight,
    x: g.bobber.x, y: g.waitFish.y,
    dist: Math.max(60, g.bobber.x - VIEW.rodTipX),
    surgeTimer: rand(...FIGHT.surgeEvery), surgeLeft: 0, clean: true,
  };
  g.tension = 30;
  g.tensionCap = GEAR.line[g.gear.line].tensionCap;
  g.phase = 'fight';
  splash(g.bobber.x, VIEW.waterY, 26);
  sfx.hook();
  floater('HOOKED!', g.bobber.x, VIEW.waterY - 60, '#ffd75e', 30);
}
function loseFish(reason) {
  toast(reason);
  g.combo = 1;
  sfx.snap();
  resetToAim();
}
function landFish() {
  const f = g.hooked;
  const comboUsed = g.combo;
  const coins = catchCoins(f.species, f.weight, comboUsed);
  g.coins += coins; g.catchCount++;
  if (!g.logCounts[f.species.id]) g.speciesCaught++;
  g.logCounts[f.species.id] = (g.logCounts[f.species.id] || 0) + 1;
  g.log.push({ species: f.species, weight: f.weight, coins });
  g.bestWeight = Math.max(g.bestWeight, f.weight);
  if (f.species.id === 'golden') g.caughtGolden = true;
  g.lastCatch = { species: f.species, weight: f.weight, coins, comboUsed, clean: f.clean, zoneName: f.zone.name };
  if (f.clean) {
    g.combo = Math.min(4, g.combo + 0.5);
    g.bestCombo = Math.max(g.bestCombo, g.combo);
  }
  splash(300, VIEW.waterY, 34, 'rgba(255,224,150,0.95)');
  if (f.species.rarity === 'rare' || f.species.rarity === 'legendary') sfx.fanfare(); else sfx.coin();
  g.phase = 'caught';
  g.hooked = null; g.bobber.active = false; g.tension = 0;
}
function buyGear(slot) {
  const tier = g.gear[slot];
  const next = GEAR[slot][tier + 1];
  if (!next) { toast('Already the best gear'); return; }
  if (g.coins < next.price) { toast(`Need ${next.price - g.coins} more coins`); return; }
  g.coins -= next.price;
  g.gear[slot]++;
  sfx.buy();
  toast(`${next.name} equipped!`);
}

// ---------- input ----------
const keys = {};
let pressHeld = false;
function pressDown() {
  if (g.shopOpen) return;
  if (g.phase === 'title') { startDay(); return; }
  if (g.phase === 'dayend') return;
  if (g.phase === 'aim') { g.phase = 'charge'; g.power = 0; }
  else if (g.phase === 'bite') hookFish();
  else if (g.phase === 'caught') resetToAim();
}
function pressUp() {
  if (g.phase === 'charge') releaseCast();
}
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'Space') { e.preventDefault(); if (!pressHeld) { pressHeld = true; pressDown(); } }
  if (e.code === 'Tab') { e.preventDefault(); if (g.phase !== 'title' && g.phase !== 'dayend') g.shopOpen = !g.shopOpen; }
  if (e.code === 'Escape') g.shopOpen = false;
  if (e.code === 'KeyM') g.muted = !g.muted;
  if (e.code === 'KeyR' && g.phase === 'dayend') startDay();
  if (g.shopOpen) {
    if (e.code === 'Digit1') buyGear('rod');
    if (e.code === 'Digit2') buyGear('line');
    if (e.code === 'Digit3') buyGear('lure');
  }
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
  if (e.code === 'Space') { pressHeld = false; pressUp(); }
});
canvas.addEventListener('pointerdown', () => { if (!pressHeld) { pressHeld = true; pressDown(); } });
addEventListener('pointerup', () => { if (pressHeld) { pressHeld = false; pressUp(); } });

// ---------- update ----------
let reelClick = 0;
function update(dt) {
  g.time += dt;
  for (const f of g.ambient) {
    f.x += f.dir * f.speed * dt;
    if (f.x > f.zone.x1 - 30) f.dir = -1;
    if (f.x < f.zone.x0 + 30) f.dir = 1;
  }
  g.particles = g.particles.filter((p) => {
    p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    return p.life > 0;
  });
  g.floaters = g.floaters.filter((f) => { f.life -= dt; f.y -= 34 * dt; return f.life > 0; });
  if (g.toast) { g.toast.life -= dt; if (g.toast.life <= 0) g.toast = null; }

  if (g.phase !== 'title' && g.phase !== 'dayend') {
    g.dayLeft -= dt;
    if (g.dayLeft <= 0) {
      g.dayLeft = 0;
      g.rating = ratingFor(g.coins, g.caughtGolden);
      g.phase = 'dayend'; g.shopOpen = false; g.bobber.active = false;
      sfx.fanfare();
      return;
    }
  }
  if (g.shopOpen) return;

  if (g.phase === 'charge') {
    g.power = Math.min(100, g.power + dt * 62);
    g.previewZone = zoneAtX(Math.min(VIEW.w - 40, VIEW.rodTipX + castDistance()));
  } else if (g.phase === 'cast') {
    const b = g.bobber;
    b.t += dt / b.dur;
    const t = Math.min(1, b.t);
    b.x = VIEW.rodTipX + (b.tx - VIEW.rodTipX) * t;
    b.y = VIEW.rodTipY + (VIEW.waterY - VIEW.rodTipY) * t - Math.sin(t * Math.PI) * 130;
    if (t >= 1) bobberLands();
  } else if (g.phase === 'wait') {
    g.bobber.y = VIEW.waterY + 2 + Math.sin(g.time * 2.4) * 2;
    const f = g.waitFish;
    f.x += (g.bobber.x - f.x) * Math.min(1, dt * 0.9);
    if (Math.random() < dt * 2.2) splash(g.bobber.x + rand(-16, 16), VIEW.waterY, 3);
    g.biteTimer -= dt;
    if (g.biteTimer <= 0) startBite();
  } else if (g.phase === 'bite') {
    g.biteWindow -= dt;
    if (g.biteWindow <= 0) loseFish('It slipped the hook… cast again');
  } else if (g.phase === 'fight') {
    const f = g.hooked;
    f.surgeTimer -= dt;
    if (f.surgeTimer <= 0 && f.surgeLeft <= 0) {
      f.surgeLeft = 0.85;
      f.surgeTimer = rand(...FIGHT.surgeEvery);
      floater('SURGE!', f.x, f.y - 78, '#ff9a7a', 26);
      splash(f.x, VIEW.waterY, 18);
    }
    g.surging = f.surgeLeft > 0;
    if (g.surging) {
      f.surgeLeft -= dt;
      f.dist += FIGHT.surgePull * dt;
      if (pressHeld) g.tension += 26 * dt; // holding through a surge is how lines snap
    }
    if (pressHeld) {
      const sweet = g.tension >= FIGHT.sweetLo && g.tension <= FIGHT.sweetHi;
      f.dist -= FIGHT.reelSpeed * (sweet ? 1.35 : 1) * dt;
      g.tension += FIGHT.tensionRise * f.species.strength * dt;
      reelClick -= dt;
      if (reelClick <= 0) { sfx.reel(); reelClick = 0.09; }
    } else {
      g.tension -= FIGHT.tensionFall * dt;
      f.dist += 12 * dt; // a resting fish drifts back out a little
    }
    g.tension = Math.max(0, g.tension);
    if (g.tension > g.tensionCap * 0.9) f.clean = false;
    f.x = VIEW.rodTipX + Math.max(24, f.dist);
    f.y += ((VIEW.waterY + 46) - f.y) * Math.min(1, dt * (f.dist < 220 ? 1.6 : 0.35));
    if (f.dist < 260 && Math.random() < dt * 7) splash(f.x, VIEW.waterY, 6);
    if (g.tension >= g.tensionCap) { loseFish('💥 The line snapped! Ease off in the red'); return; }
    if (f.dist <= 26) landFish();
  }
}

// ---------- screenshot staging (?shot=cover|start|catch|shop|end&seed=7) ----------
function stageShot(name) {
  startDay();
  g.coins = 342; g.catchCount = 7; g.combo = 2.5; g.bestCombo = 2.5;
  g.dayLeft = 96;
  const caught = ['perch', 'bass', 'darter', 'pike', 'minnow', 'eel', 'perch'];
  for (const id of caught) {
    const species = SPECIES.find((s) => s.id === id);
    g.log.push({ species, weight: 1.4, coins: 30 });
    if (!g.logCounts[id]) g.speciesCaught++;
    g.logCounts[id] = (g.logCounts[id] || 0) + 1;
  }
  g.bestWeight = 3.1;
  if (name === 'start') { g.phase = 'title'; return; }
  if (name === 'shop') {
    g.gear = { rod: 1, line: 1, lure: 0 };
    g.shopOpen = true; g.phase = 'aim';
    return;
  }
  if (name === 'catch') {
    const golden = SPECIES.find((s) => s.id === 'golden');
    g.lastCatch = { species: golden, weight: 4.2, coins: 780, comboUsed: 2.5, clean: true, zoneName: 'The Deep' };
    g.phase = 'caught';
    return;
  }
  if (name === 'end') {
    g.coins = 812; g.catchCount = 14; g.speciesCaught = 9; g.bestWeight = 4.2;
    g.bestCombo = 3.5; g.caughtGolden = true; g.dayLeft = 0;
    g.rating = ratingFor(g.coins, true);
    g.phase = 'dayend';
    return;
  }
  // cover: mid-fight with an Ember Koi near the surface, tension in the green
  const ember = SPECIES.find((s) => s.id === 'ember');
  g.hooked = {
    species: ember, zone: ZONES[2], weight: 3.8,
    x: 760, y: VIEW.waterY + 58, dist: 460,
    surgeTimer: 9, surgeLeft: 0, clean: true,
  };
  g.tension = 62; g.tensionCap = GEAR.line[1].tensionCap; g.gear.line = 1;
  g.bobber = { active: true, x: 760, y: VIEW.waterY };
  g.phase = 'fight';
  for (let i = 0; i < 26; i++) splash(760 + rand(-46, 46), VIEW.waterY, 1);
}
const shot = params.get('shot');
if (shot) stageShot(shot);

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot || params.get('live')) update(dt);
  else g.time += dt; // staged shots still shimmer
  drawScene(ctx, g, g.time);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
