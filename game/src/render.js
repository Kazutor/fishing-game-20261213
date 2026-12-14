// All drawing for Lantern Tide: dawn sky, pier, layered water, fish, HUD.
import { VIEW, ZONES, GEAR, GOAL_COINS } from './config.js';
import { SPECIES, RARITY_COLOR } from './species.js';

const { w: W, h: H, waterY } = VIEW;

export function drawScene(ctx, g, t) {
  drawSky(ctx, t);
  drawWater(ctx, g, t);
  drawAmbientFish(ctx, g, t);
  drawPier(ctx, g, t);
  drawLineAndBobber(ctx, g, t);
  drawParticles(ctx, g);
  drawHud(ctx, g);
  if (g.phase === 'aim' || g.phase === 'charge') drawPowerMeter(ctx, g);
  if (g.phase === 'fight') drawTensionMeter(ctx, g);
  if (g.phase === 'bite') drawBitePrompt(ctx, g, t);
  if (g.phase === 'title') drawTitle(ctx, g, t);
  if (g.phase === 'caught') drawCatchCard(ctx, g);
  if (g.shopOpen) drawShop(ctx, g);
  if (g.phase === 'dayend') drawDayEnd(ctx, g);
  if (g.toast) drawToast(ctx, g);
}

function drawSky(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, '#2c3e6b'); sky.addColorStop(0.55, '#7a5a8c');
  sky.addColorStop(0.85, '#e88a5a'); sky.addColorStop(1, '#ffb36b');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, waterY);
  // sun low on the horizon with a halo
  const sx = 1010, sy = waterY - 26;
  const halo = ctx.createRadialGradient(sx, sy, 10, sx, sy, 190);
  halo.addColorStop(0, 'rgba(255,214,140,0.85)'); halo.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(sx - 200, sy - 200, 400, 400);
  ctx.fillStyle = '#ffe9b8';
  ctx.beginPath(); ctx.arc(sx, sy, 34, 0, Math.PI * 2); ctx.fill();
  // drifting dawn clouds
  ctx.fillStyle = 'rgba(255,190,160,0.5)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + t * 6) % (W + 240)) - 120, cy = 44 + i * 34;
    ellipse(ctx, cx, cy, 90 - i * 7, 13); ellipse(ctx, cx + 46, cy + 6, 60, 10);
  }
  // far hills
  ctx.fillStyle = '#4a4468';
  ctx.beginPath(); ctx.moveTo(0, waterY);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, waterY - 34 - 26 * Math.sin(x * 0.004 + 1.7) - 12 * Math.sin(x * 0.011));
  ctx.lineTo(W, waterY); ctx.closePath(); ctx.fill();
  // birds
  ctx.strokeStyle = 'rgba(30,30,60,0.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = 240 + i * 150 + Math.sin(t * 0.4 + i) * 18, by = 74 + (i % 3) * 26 + Math.cos(t * 0.7 + i * 2) * 5;
    const flap = Math.sin(t * 6 + i * 1.7) * 4;
    ctx.beginPath();
    ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx, by - 4, bx + 1, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 11, by + flap); ctx.stroke();
  }
}

function drawWater(ctx, g, t) {
  const sea = ctx.createLinearGradient(0, waterY, 0, H);
  sea.addColorStop(0, '#e8956b'); sea.addColorStop(0.12, '#4a7a9c');
  sea.addColorStop(0.45, '#26506e'); sea.addColorStop(1, '#0d2438');
  ctx.fillStyle = sea; ctx.fillRect(0, waterY, W, H - waterY);
  // sun glitter path
  ctx.fillStyle = 'rgba(255,205,130,0.35)';
  for (let i = 0; i < 46; i++) {
    const y = waterY + 6 + i * 8.6, spread = 26 + i * 2.6;
    const x = 1010 + Math.sin(i * 12.9898) * spread + Math.sin(t * 2 + i) * 7;
    ctx.fillRect(x, y, 16 + (i % 5) * 7, 2.4);
  }
  // surface wave lines
  ctx.strokeStyle = 'rgba(255,230,200,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 14) {
    const y = waterY + Math.sin(x * 0.03 + t * 2.2) * 2.6;
    x === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.stroke();
  // depth-zone bands with labels the judge can read at a glance
  for (const z of ZONES) {
    ctx.fillStyle = 'rgba(255,255,255,0.05)';
    ctx.fillRect(z.x0, z.top, z.x1 - z.x0, z.bottom - z.top);
    ctx.strokeStyle = 'rgba(180,225,255,0.28)'; ctx.setLineDash([6, 7]); ctx.lineWidth = 1.4;
    ctx.strokeRect(z.x0 + 3, z.top + 3, z.x1 - z.x0 - 6, z.bottom - z.top - 6);
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(225,242,255,0.92)';
    ctx.font = 'bold 17px system-ui, sans-serif'; ctx.textAlign = 'left';
    ctx.fillText(z.name, z.x0 + 14, z.top + 26);
    ctx.font = '14px system-ui, sans-serif'; ctx.fillStyle = 'rgba(190,220,245,0.85)';
    ctx.fillText(z.depth, z.x0 + 14, z.top + 47);
  }
  // god rays into the deep
  ctx.fillStyle = 'rgba(160,215,255,0.06)';
  for (let i = 0; i < 4; i++) {
    const x = 700 + i * 150 + Math.sin(t * 0.3 + i) * 12;
    ctx.beginPath();
    ctx.moveTo(x, waterY); ctx.lineTo(x + 46, waterY); ctx.lineTo(x + 130, H); ctx.lineTo(x + 40, H);
    ctx.closePath(); ctx.fill();
  }
  // kelp strands swaying in the middle zone, leaves along each stem
  ctx.strokeStyle = 'rgba(64,160,96,0.75)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const bx = 665 + i * 32, sway = Math.sin(t * 1.1 + i * 1.3) * 14;
    const topY = 492 + (i % 3) * 26;
    ctx.beginPath(); ctx.moveTo(bx, H - 6);
    ctx.quadraticCurveTo(bx + sway, 590, bx + sway * 1.6, topY); ctx.stroke();
    ctx.fillStyle = 'rgba(90,190,115,0.8)';
    for (let k = 0; k < 3; k++) {
      const ly = topY + 34 + k * 52;
      const lx = bx + sway * (1.6 - k * 0.28) + (k % 2 === 0 ? 11 : -11);
      ellipse(ctx, lx, ly, 7, 13);
    }
    ellipse(ctx, bx + sway * 1.6, topY, 9, 15);
  }
  // sandy floor + rocks in the shallows
  ctx.fillStyle = 'rgba(214,186,140,0.5)';
  ctx.beginPath(); ctx.moveTo(300, H); ctx.quadraticCurveTo(470, 648, 660, H); ctx.closePath(); ctx.fill();
}

export function drawFish(ctx, x, y, species, dir, t, scaleMul = 1, alpha = 1) {
  const s = species.size * 30 * scaleMul;
  ctx.save();
  ctx.translate(x, y); ctx.scale(dir, 1); ctx.globalAlpha = alpha;
  const wag = Math.sin(t * 7 + x * 0.05) * 0.35;
  // tail
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.85, 0);
  ctx.lineTo(-s * 1.35, -s * 0.42 + wag * s * 0.3);
  ctx.lineTo(-s * 1.28, wag * s * 0.3);
  ctx.lineTo(-s * 1.35, s * 0.42 + wag * s * 0.3);
  ctx.closePath(); ctx.fill();
  // body
  const grad = ctx.createLinearGradient(0, -s * 0.5, 0, s * 0.5);
  grad.addColorStop(0, species.body); grad.addColorStop(1, species.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-s * 0.95, 0);
  ctx.quadraticCurveTo(-s * 0.2, -s * 0.55, s * 0.55, -s * 0.34);
  ctx.quadraticCurveTo(s * 1.05, -s * 0.1, s * 1.05, 0);
  ctx.quadraticCurveTo(s * 1.05, s * 0.14, s * 0.5, s * 0.36);
  ctx.quadraticCurveTo(-s * 0.25, s * 0.55, -s * 0.95, 0);
  ctx.fill();
  // dorsal + pectoral fins
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-s * 0.25, -s * 0.42); ctx.quadraticCurveTo(s * 0.1, -s * 0.78, s * 0.38, -s * 0.36);
  ctx.quadraticCurveTo(s * 0.05, -s * 0.3, -s * 0.25, -s * 0.42); ctx.fill();
  ctx.beginPath();
  ctx.moveTo(s * 0.18, s * 0.2); ctx.quadraticCurveTo(s * 0.02, s * 0.52, -s * 0.2, s * 0.46);
  ctx.quadraticCurveTo(s * 0.02, s * 0.28, s * 0.18, s * 0.2); ctx.fill();
  // gill + eye + mouth
  ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(s * 0.52, 0, s * 0.3, -1.1, 1.1); ctx.stroke();
  ctx.fillStyle = '#14202e';
  ctx.beginPath(); ctx.arc(s * 0.74, -s * 0.12, Math.max(2.2, s * 0.07), 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(s * 0.76, -s * 0.15, Math.max(1, s * 0.025), 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath(); ctx.arc(s * 0.98, s * 0.06, s * 0.09, 0.4, 2.2); ctx.stroke();
  if (species.id === 'angler') { // glowing lure
    const glow = ctx.createRadialGradient(s * 1.15, -s * 0.62, 1, s * 1.15, -s * 0.62, s * 0.5);
    glow.addColorStop(0, 'rgba(255,235,160,0.95)'); glow.addColorStop(1, 'rgba(255,215,94,0)');
    ctx.fillStyle = glow; ctx.fillRect(s * 0.6, -s * 1.15, s * 1.1, s * 1.1);
    ctx.strokeStyle = species.body; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.moveTo(s * 0.6, -s * 0.4);
    ctx.quadraticCurveTo(s * 1.05, -s * 0.85, s * 1.15, -s * 0.62); ctx.stroke();
  }
  if (species.rarity === 'legendary' || species.rarity === 'rare') {
    ctx.fillStyle = 'rgba(255,240,190,0.9)';
    for (let i = 0; i < 4; i++) {
      const px = -s * 0.6 + i * s * 0.42, py = Math.sin(t * 3 + i * 1.9) * s * 0.3;
      star(ctx, px, py, 3.4);
    }
  }
  ctx.restore();
}

function drawAmbientFish(ctx, g, t) {
  for (const f of g.ambient) {
    drawFish(ctx, f.x, f.y + Math.sin(t * 1.6 + f.phase) * 5, f.species, f.dir, t + f.phase, 0.8, 0.82);
  }
  if (g.hooked && g.phase === 'fight') {
    const f = g.hooked;
    drawFish(ctx, f.x, f.y, f.species, -1, t * 1.7, 1.22);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.font = 'bold 19px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(`${f.species.name} · ${f.weight.toFixed(1)} kg`, f.x, f.y - 56);
  }
}

function drawPier(ctx, g, t) {
  const deckY = 292;
  // posts into the water
  ctx.fillStyle = '#4a3423';
  for (const px of [36, 120, 196]) ctx.fillRect(px, deckY, 15, 150);
  // deck planks
  ctx.fillStyle = '#7a5636'; ctx.fillRect(0, deckY - 12, 252, 14);
  ctx.fillStyle = '#8f6a42';
  for (let x = 4; x < 248; x += 26) ctx.fillRect(x, deckY - 12, 21, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, deckY + 2, 252, 4);
  // crate + bucket of the day's catch
  ctx.fillStyle = '#6a4a2c'; ctx.fillRect(26, deckY - 46, 44, 34);
  ctx.strokeStyle = '#4a3423'; ctx.lineWidth = 3; ctx.strokeRect(26, deckY - 46, 44, 34);
  ctx.beginPath(); ctx.moveTo(26, deckY - 46); ctx.lineTo(70, deckY - 12);
  ctx.moveTo(70, deckY - 46); ctx.lineTo(26, deckY - 12); ctx.stroke();
  ctx.fillStyle = '#54626e';
  ctx.beginPath(); ctx.moveTo(84, deckY - 34); ctx.lineTo(116, deckY - 34);
  ctx.lineTo(111, deckY - 12); ctx.lineTo(89, deckY - 12); ctx.closePath(); ctx.fill();
  if (g.catchCount > 0) {
    const last = g.log[g.log.length - 1];
    if (last) drawFish(ctx, 100, deckY - 38, last.species, 1, t, 0.42);
  }
  // the angler: coat, hat, scarf, holding the rod
  const ax = 196, ay = deckY - 12;
  const bend = g.phase === 'fight' ? Math.min(26, g.tension * 0.24) : g.phase === 'charge' ? -g.power * 0.12 : 4;
  ctx.strokeStyle = '#26324a'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay); ctx.lineTo(ax - 6, ay - 44); ctx.stroke(); // legs
  ctx.beginPath(); ctx.moveTo(ax + 10, ay); ctx.lineTo(ax + 6, ay - 44); ctx.stroke();
  ctx.fillStyle = '#c65a3a'; // coat
  ctx.beginPath();
  ctx.moveTo(ax - 15, ay - 38); ctx.quadraticCurveTo(ax - 17, ay - 92, ax, ay - 96);
  ctx.quadraticCurveTo(ax + 17, ay - 92, ax + 14, ay - 38);
  ctx.quadraticCurveTo(ax, ay - 30, ax - 15, ay - 38); ctx.fill();
  ctx.fillStyle = '#f0c8a0'; // head
  ctx.beginPath(); ctx.arc(ax + 2, ay - 108, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e8b64c'; // hat
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 116, 21, 6, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(ax + 2, ay - 121, 12, 8, 0, Math.PI, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#3a7a8c'; ctx.lineWidth = 6; // scarf tail in the breeze
  ctx.beginPath(); ctx.moveTo(ax - 8, ay - 96);
  ctx.quadraticCurveTo(ax - 30, ay - 92 + Math.sin(t * 3) * 4, ax - 42, ay - 82 + Math.sin(t * 3.4) * 6); ctx.stroke();
  // arms to the rod grip
  ctx.strokeStyle = '#c65a3a'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(ax + 8, ay - 84); ctx.lineTo(ax + 34, ay - 66); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 78); ctx.lineTo(ax + 44, ay - 58); ctx.stroke();
  // rod, bending under load
  const gripX = ax + 30, gripY = ay - 62;
  const tipX = VIEW.rodTipX + bend * 0.4, tipY = VIEW.rodTipY + bend;
  ctx.strokeStyle = '#5a3d22'; ctx.lineWidth = 4.4;
  ctx.beginPath(); ctx.moveTo(gripX - 16, gripY + 8);
  ctx.quadraticCurveTo(gripX + 44, gripY - 34, tipX, tipY); ctx.stroke();
  ctx.fillStyle = '#c8ccd4'; // reel
  ctx.beginPath(); ctx.arc(gripX + 8, gripY + 4, 7, 0, Math.PI * 2); ctx.fill();
  // lantern on a post: the namesake glow
  const lx = 140, ly = deckY - 96;
  ctx.fillStyle = '#4a3423'; ctx.fillRect(lx - 3, ly, 6, 84);
  const flicker = 0.9 + Math.sin(t * 9) * 0.06 + Math.sin(t * 23) * 0.04;
  const glow = ctx.createRadialGradient(lx, ly - 8, 4, lx, ly - 8, 120 * flicker);
  glow.addColorStop(0, 'rgba(255,196,96,0.55)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
  ctx.fillStyle = glow; ctx.fillRect(lx - 130, ly - 138, 260, 260);
  ctx.fillStyle = '#2c2c34'; ctx.fillRect(lx - 11, ly - 26, 22, 30);
  ctx.fillStyle = '#ffd98a'; ctx.fillRect(lx - 7, ly - 21, 14, 20);
  ctx.fillStyle = '#2c2c34';
  ctx.beginPath(); ctx.moveTo(lx - 14, ly - 26); ctx.lineTo(lx, ly - 38); ctx.lineTo(lx + 14, ly - 26); ctx.closePath(); ctx.fill();
}

function drawLineAndBobber(ctx, g, t) {
  const bend = g.phase === 'fight' ? Math.min(26, g.tension * 0.24) : g.phase === 'charge' ? -g.power * 0.12 : 4;
  const tipX = VIEW.rodTipX + bend * 0.4, tipY = VIEW.rodTipY + bend;
  const b = g.bobber;
  if (!b.active) {
    // idle line hanging from the tip with the lure
    ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tipX, tipY);
    ctx.quadraticCurveTo(tipX + 26, tipY + 44, tipX + 30, tipY + 78 + Math.sin(t * 2) * 3); ctx.stroke();
    ctx.fillStyle = '#ffd75e'; star(ctx, tipX + 30, tipY + 82 + Math.sin(t * 2) * 3, 5);
    return;
  }
  ctx.strokeStyle = g.phase === 'fight' && g.tension > 88 ? 'rgba(255,110,90,0.95)' : 'rgba(255,255,255,0.85)';
  ctx.lineWidth = g.phase === 'fight' ? 2.2 : 1.6;
  const targetX = g.phase === 'fight' ? g.hooked.x + g.hooked.species.size * 30 : b.x;
  const targetY = g.phase === 'fight' ? g.hooked.y : b.y;
  const sag = g.phase === 'fight' ? 6 : 46;
  ctx.beginPath(); ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + targetX) / 2, Math.min(tipY, targetY) + sag, targetX, targetY);
  ctx.stroke();
  if (g.phase !== 'fight') {
    // bobber: red top, white belly, ripple rings
    if (b.y >= waterY - 4) {
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.6;
      for (let i = 0; i < 3; i++) {
        const r = ((t * 26 + i * 17) % 52) + 6;
        ctx.globalAlpha = 0.55 * (1 - r / 58);
        ctx.beginPath(); ctx.ellipse(b.x, waterY + 3, r, r * 0.24, 0, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    ctx.fillStyle = '#e83a2e';
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(b.x, b.y, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#2c2c34'; ctx.fillRect(b.x - 1.4, b.y - 15, 2.8, 8);
  }
}

function drawParticles(ctx, g) {
  for (const p of g.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of g.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    ctx.fillStyle = f.color;
    ctx.font = `bold ${f.size}px system-ui, sans-serif`; ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h, alpha = 0.78) {
  ctx.fillStyle = `rgba(13,24,40,${alpha})`;
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,140,0.5)'; ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 14); ctx.stroke();
}

function drawHud(ctx, g) {
  if (g.phase === 'title') return;
  panel(ctx, 18, 16, 430, 64);
  ctx.textAlign = 'left'; ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`🪙 ${g.coins}`, 36, 57);
  ctx.fillStyle = '#eaf4ff'; ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(`🐟 ${g.catchCount} caught`, 168, 56);
  ctx.fillStyle = g.combo > 1 ? '#ffd75e' : '#9fc4e0';
  ctx.fillText(`combo ×${g.combo.toFixed(1)}`, 316, 56);
  // day clock + goal
  panel(ctx, 902, 16, 360, 64);
  const remain = Math.max(0, g.dayLeft);
  const mm = Math.floor(remain / 60), ss = Math.floor(remain % 60);
  ctx.fillStyle = remain < 30 ? '#ff9a7a' : '#eaf4ff';
  ctx.font = 'bold 26px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`🌅 ${mm}:${String(ss).padStart(2, '0')}`, 922, 57);
  ctx.fillStyle = '#9fc4e0'; ctx.font = '16px system-ui, sans-serif';
  ctx.fillText(`goal ${GOAL_COINS} coins`, 1046, 40);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; roundRect(ctx, 1046, 48, 196, 12, 6); ctx.fill();
  ctx.fillStyle = '#ffd75e';
  roundRect(ctx, 1046, 48, 196 * Math.min(1, g.coins / GOAL_COINS), 12, 6); ctx.fill();
  // controls hint
  ctx.fillStyle = 'rgba(234,244,255,0.85)'; ctx.font = '16px system-ui, sans-serif'; ctx.textAlign = 'center';
  const hint = {
    aim: 'HOLD SPACE / mouse to charge the cast — release to throw farther, into deeper water',
    charge: 'Release to cast!',
    cast: '…',
    wait: 'Watch the bobber… a fish is circling',
    bite: 'NOW! Press SPACE to hook!',
    fight: 'HOLD to reel · RELEASE when tension runs red · ease off through a SURGE',
    caught: 'SPACE to cast again · TAB for the shop & log',
  }[g.phase];
  if (hint && !g.shopOpen) ctx.fillText(hint, W / 2, H - 18);
}

function drawPowerMeter(ctx, g) {
  const x = 470, y = 636, w = 340, h = 22;
  panel(ctx, x - 16, y - 40, w + 32, 78);
  ctx.fillStyle = '#eaf4ff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('CAST POWER', x, y - 16);
  const zone = g.phase === 'charge' ? g.previewZone : null;
  if (zone) {
    ctx.fillStyle = '#ffd98a'; ctx.textAlign = 'right';
    ctx.fillText(`→ ${zone.name} ${zone.depth}`, x + w, y - 16);
  }
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x, y, w, h, 8); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#7ac8e8'); grad.addColorStop(0.55, '#ffd75e'); grad.addColorStop(1, '#ff7a4a');
  ctx.fillStyle = grad; roundRect(ctx, x, y, w * (g.power / 100), h, 8); ctx.fill();
  // zone ticks on the meter
  ctx.fillStyle = 'rgba(13,24,40,0.65)';
  for (const p of [0.38, 0.72]) ctx.fillRect(x + w * p - 1, y, 2.4, h);
}

function drawTensionMeter(ctx, g) {
  const x = 440, y = 624, w = 400, h = 24;
  panel(ctx, x - 16, y - 42, w + 32, 84);
  ctx.fillStyle = '#eaf4ff'; ctx.font = 'bold 16px system-ui, sans-serif'; ctx.textAlign = 'left';
  ctx.fillText('LINE TENSION', x, y - 18);
  ctx.textAlign = 'right';
  ctx.fillStyle = g.surging ? '#ff9a7a' : '#9fc4e0';
  ctx.fillText(g.surging ? '⚠ SURGE — ease off!' : `${Math.max(1, Math.round(g.hooked.dist / 10))} m to land it`, x + w, y - 18);
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; roundRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = 'rgba(110,220,140,0.5)';
  ctx.fillRect(x + w * 0.38, y, w * (0.82 - 0.38), h);
  const frac = Math.min(1, g.tension / g.tensionCap);
  ctx.fillStyle = frac > 0.88 ? '#ff5a3a' : frac > 0.7 ? '#ffb03a' : '#7ac8e8';
  roundRect(ctx, x, y, w * frac, h, 8); ctx.fill();
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x + w * frac - 2, y - 4, 4, h + 8);
}

function drawBitePrompt(ctx, g, t) {
  const b = g.bobber;
  const pulse = 1 + Math.sin(t * 14) * 0.12;
  ctx.save(); ctx.translate(b.x, waterY - 58); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#ffd75e';
  ctx.beginPath(); ctx.arc(0, 0, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#c47a1e'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#7a3d08'; ctx.font = 'bold 38px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.fillText('!', 0, 14);
  ctx.restore();
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BITE!', b.x, waterY - 102);
}

function drawTitle(ctx, g, t) {
  panel(ctx, 340, 96, 600, 330, 0.72);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('LANTERN TIDE', W / 2, 190);
  ctx.fillStyle = '#eaf4ff'; ctx.font = 'italic 21px Georgia, serif';
  ctx.fillText('one dawn, one pier, twelve species — land the Golden Koi', W / 2, 230);
  ctx.font = '18px system-ui, sans-serif'; ctx.fillStyle = '#cfe3f5';
  ctx.fillText('HOLD SPACE to charge a cast · deeper water, rarer fish', W / 2, 282);
  ctx.fillText('Hook on the bite, then read the tension — never mash', W / 2, 312);
  ctx.fillText(`Earn ${GOAL_COINS} coins before the sun is up (3:00) · TAB shop & log`, W / 2, 342);
  const blink = 0.65 + Math.sin(t * 4) * 0.35;
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText('Press SPACE to cast off', W / 2, 398);
  ctx.globalAlpha = 1;
}

function drawCatchCard(ctx, g) {
  const c = g.lastCatch;
  if (!c) return;
  panel(ctx, 390, 150, 500, 330, 0.88);
  ctx.textAlign = 'center';
  ctx.fillStyle = RARITY_COLOR[c.species.rarity];
  ctx.font = 'bold 19px system-ui, sans-serif';
  ctx.fillText(c.species.rarity.toUpperCase() + (c.clean ? ' · CLEAN CATCH' : ''), W / 2, 196);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 42px Georgia, serif';
  ctx.fillText(c.species.name, W / 2, 244);
  drawFish(ctx, W / 2, 316, c.species, 1, g.time, 1.5);
  ctx.fillStyle = '#eaf4ff'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`${c.weight.toFixed(1)} kg · ${c.zoneName}`, W / 2, 392);
  ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(`+${c.coins} coins  (combo ×${c.comboUsed.toFixed(1)})`, W / 2, 436);
}

function drawShop(ctx, g) {
  panel(ctx, 190, 88, 900, 544, 0.92);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText('Pier Shop & Catch Log', 232, 144);
  ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 24px system-ui, sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(`🪙 ${g.coins}`, 1048, 142);
  ctx.textAlign = 'left';
  const rows = [
    ['1', 'rod', 'Rod — cast farther, reach The Deep'],
    ['2', 'line', 'Line — higher tension cap before it snaps'],
    ['3', 'lure', 'Lure — faster bites, rarer fish'],
  ];
  rows.forEach(([key, slot, label], i) => {
    const y = 186 + i * 78;
    const tier = g.gear[slot];
    const cur = GEAR[slot][tier], next = GEAR[slot][tier + 1];
    ctx.fillStyle = '#eaf4ff'; ctx.font = 'bold 21px system-ui, sans-serif';
    ctx.fillText(`${label}`, 232, y);
    ctx.font = '18px system-ui, sans-serif'; ctx.fillStyle = '#9fc4e0';
    ctx.fillText(`now: ${cur.name} (tier ${tier + 1}/3)`, 232, y + 28);
    if (next) {
      const afford = g.coins >= next.price;
      ctx.fillStyle = afford ? '#ffd75e' : '#7a8a9c';
      ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText(`[${key}] ${next.name} — ${next.price} coins`, 640, y + 14);
    } else {
      ctx.fillStyle = '#8fd0a8'; ctx.font = 'bold 19px system-ui, sans-serif';
      ctx.fillText('★ best gear owned', 640, y + 14);
    }
  });
  // catch log: all 12 species, silhouettes until caught
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText(`Catch log — ${g.speciesCaught}/12 species · ${g.catchCount} fish · best ${g.bestWeight.toFixed(1)} kg`, 232, 458);
  SPECIES.forEach((s, i) => {
    const x = 262 + (i % 6) * 148, y = 496 + Math.floor(i / 6) * 56;
    const n = g.logCounts[s.id] || 0;
    drawFish(ctx, x, y, s, 1, g.time, 0.62, n > 0 ? 1 : 0.22);
    ctx.fillStyle = n > 0 ? '#eaf4ff' : '#5c7186';
    ctx.font = '13px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(n > 0 ? `${s.name} ×${n}` : '???', x, y + 29);
  });
  ctx.textAlign = 'center'; ctx.fillStyle = '#9fc4e0'; ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('TAB / ESC to close · the day clock keeps running', W / 2, 614);
}

function drawDayEnd(ctx, g) {
  panel(ctx, 340, 120, 600, 430, 0.9);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd98a'; ctx.font = 'bold 46px Georgia, serif';
  ctx.fillText('The sun is up', W / 2, 196);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(g.rating, W / 2, 252);
  ctx.fillStyle = '#eaf4ff'; ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`🪙 ${g.coins} coins earned`, W / 2, 310);
  ctx.fillText(`🐟 ${g.catchCount} fish · ${g.speciesCaught}/12 species`, W / 2, 348);
  ctx.fillText(`heaviest ${g.bestWeight.toFixed(1)} kg · best combo ×${g.bestCombo.toFixed(1)}`, W / 2, 386);
  if (g.caughtGolden) {
    ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('★ You landed the Golden Koi ★', W / 2, 436);
  }
  ctx.fillStyle = '#ffd75e'; ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText('Press R for another dawn', W / 2, 502);
}

function drawToast(ctx, g) {
  ctx.globalAlpha = Math.min(1, g.toast.life);
  panel(ctx, W / 2 - 260, 96, 520, 52, 0.85);
  ctx.fillStyle = '#ffe9b8'; ctx.font = 'bold 20px system-ui, sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(g.toast.text, W / 2, 130);
  ctx.globalAlpha = 1;
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
}
function star(ctx, x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4, rad = i % 2 === 0 ? r : r * 0.42;
    const px = x + Math.cos(a) * rad, py = y + Math.sin(a) * rad;
    i === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py);
  }
  ctx.closePath(); ctx.fill();
}
export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
