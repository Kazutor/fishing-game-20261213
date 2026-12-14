// The 12 species of Lantern Tide: 4 per depth zone, rarer the deeper you cast.
// weightKg is [min, max]; coins scale with the rolled weight; strength drives
// how fast tension climbs while you reel.
export const SPECIES = [
  // Shallows 0–6 m
  { id: 'minnow', name: 'Mud Minnow', zone: 'shallows', rarity: 'common', weight: [0.1, 0.4], coins: 6, strength: 0.55, body: '#b8a888', fin: '#8a7a5c', belly: '#e8dcc0', size: 0.55 },
  { id: 'perch', name: 'Sun Perch', zone: 'shallows', rarity: 'common', weight: [0.4, 1.2], coins: 12, strength: 0.7, body: '#e8a33d', fin: '#c47a1e', belly: '#ffe3ae', size: 0.8 },
  { id: 'darter', name: 'Reed Darter', zone: 'shallows', rarity: 'uncommon', weight: [0.3, 0.9], coins: 20, strength: 0.85, body: '#5da86a', fin: '#3d7a4a', belly: '#d8f0c8', size: 0.75 },
  { id: 'guppy', name: 'Pearl Guppy', zone: 'shallows', rarity: 'rare', weight: [0.2, 0.5], coins: 55, strength: 0.6, body: '#f2e6f5', fin: '#d8a8e8', belly: '#ffffff', size: 0.5 },
  // Kelp Forest 6–14 m
  { id: 'bass', name: 'Kelp Bass', zone: 'kelp', rarity: 'common', weight: [1.0, 3.0], coins: 26, strength: 1.0, body: '#4a7a52', fin: '#2e5238', belly: '#cfe0b8', size: 1.0 },
  { id: 'eel', name: 'Ribbon Eel', zone: 'kelp', rarity: 'uncommon', weight: [0.8, 2.2], coins: 38, strength: 1.1, body: '#3d6a8a', fin: '#7ac8e8', belly: '#bfe8f5', size: 1.05 },
  { id: 'pike', name: 'Lantern Pike', zone: 'kelp', rarity: 'uncommon', weight: [1.5, 4.0], coins: 48, strength: 1.2, body: '#8a6a3d', fin: '#e8c85a', belly: '#f5e3b8', size: 1.15 },
  { id: 'catfish', name: 'Glass Catfish', zone: 'kelp', rarity: 'rare', weight: [0.6, 1.6], coins: 95, strength: 0.9, body: '#cfe8f0', fin: '#9fd0e0', belly: '#ffffff', size: 0.85 },
  // The Deep 14–30 m
  { id: 'angler', name: 'Abyss Angler', zone: 'deep', rarity: 'uncommon', weight: [2.0, 5.5], coins: 80, strength: 1.35, body: '#3a3a5c', fin: '#ffd75e', belly: '#6a6a8c', size: 1.25 },
  { id: 'ember', name: 'Ember Koi', zone: 'deep', rarity: 'rare', weight: [1.8, 4.5], coins: 130, strength: 1.3, body: '#d84a2a', fin: '#ffb03a', belly: '#ffe0b8', size: 1.2 },
  { id: 'sturgeon', name: 'Moon Sturgeon', zone: 'deep', rarity: 'rare', weight: [4.0, 9.0], coins: 170, strength: 1.55, body: '#7a8aa8', fin: '#4a5a78', belly: '#e8eef8', size: 1.45 },
  { id: 'golden', name: 'Golden Koi', zone: 'deep', rarity: 'legendary', weight: [2.5, 5.0], coins: 400, strength: 1.45, body: '#f5c542', fin: '#fff0a8', belly: '#fff8dc', size: 1.3 },
];
const RARITY_WEIGHT = { common: 55, uncommon: 30, rare: 12, legendary: 3 };
// Pick a species for a zone; rareBonus (from the lure) shifts weight to rare+.
export function pickSpecies(rng, zoneId, rareBonus) {
  const pool = SPECIES.filter((s) => s.zone === zoneId);
  let total = 0;
  const weights = pool.map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (s.rarity === 'rare' || s.rarity === 'legendary') w *= 1 + rareBonus * 9;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[0];
}
export function rollWeight(rng, species) {
  const [lo, hi] = species.weight;
  const t = Math.pow(rng(), 1.6); // most fish are small; a trophy is a story
  return Math.round((lo + (hi - lo) * t) * 10) / 10;
}
export function catchCoins(species, weightKg, combo) {
  const [lo, hi] = species.weight;
  const sizeFactor = 0.7 + 0.9 * ((weightKg - lo) / Math.max(0.01, hi - lo));
  return Math.max(1, Math.round(species.coins * sizeFactor * combo));
}
export const RARITY_COLOR = { common: '#cfe3c8', uncommon: '#8fd0ff', rare: '#d8a8ff', legendary: '#ffd75e' };
