// Lantern Tide — every tunable number in one place.
export const VIEW = { w: 1280, h: 720, waterY: 300, pierX: 210, rodTipX: 300, rodTipY: 238 };
export const DAY_SECONDS = 180;
export const GOAL_COINS = 600;
export const ZONES = [
  { id: 'shallows', name: 'Shallows', depth: '0–6 m', x0: 330, x1: 640, top: 330, bottom: 430 },
  { id: 'kelp', name: 'Kelp Forest', depth: '6–14 m', x0: 640, x1: 940, top: 430, bottom: 560 },
  { id: 'deep', name: 'The Deep', depth: '14–30 m', x0: 940, x1: 1240, top: 540, bottom: 690 },
];
export const GEAR = {
  rod: [
    { name: 'Bamboo Rod', price: 0, range: 780 },
    { name: 'Cedar Rod', price: 120, range: 900 },
    { name: 'Lanternwood Rod', price: 300, range: 1010 },
  ],
  line: [
    { name: 'Twine Line', price: 0, tensionCap: 100 },
    { name: 'Silk Line', price: 100, tensionCap: 125 },
    { name: 'Moonthread Line', price: 260, tensionCap: 155 },
  ],
  lure: [
    { name: 'Bread Crumb', price: 0, biteMul: 1.0, rareBonus: 0 },
    { name: 'Firefly Lure', price: 90, biteMul: 0.72, rareBonus: 0.05 },
    { name: 'Golden Moth', price: 240, biteMul: 0.5, rareBonus: 0.12 },
  ],
};
export const FIGHT = {
  reelSpeed: 150,        // px/s the fish is pulled in while reeling
  tensionRise: 34,       // tension/s while reeling, times fish strength
  tensionFall: 46,       // tension/s shed while easing off
  sweetLo: 38, sweetHi: 82,
  surgeEvery: [2.2, 4.2], // seconds between fish surges
  surgePull: 90,          // px a surge drags the fish back out
};
export function zoneAtX(x) {
  for (const z of ZONES) if (x >= z.x0 && x < z.x1) return z;
  return x < ZONES[0].x0 ? ZONES[0] : ZONES[ZONES.length - 1];
}
export function ratingFor(coins, caughtGolden) {
  if (caughtGolden && coins >= GOAL_COINS) return 'S — Master of Lantern Tide';
  if (coins >= GOAL_COINS) return 'A — Dawn Fisher';
  if (coins >= 380) return 'B — Pier Regular';
  if (coins >= 180) return 'C — Early Riser';
  return 'D — Still Sleepy';
}
