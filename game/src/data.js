// Brinebell Cove's own bestiary, tackle shop and weather table.
// Every fish, name and price here was invented for this cove.

export const RARITY = [
  { id: 'common', label: 'Common', color: '#9fb7a8', stars: 1 },
  { id: 'uncommon', label: 'Uncommon', color: '#6fc3df', stars: 2 },
  { id: 'rare', label: 'Rare', color: '#b79ced', stars: 3 },
  { id: 'epic', label: 'Epic', color: '#f2a65a', stars: 4 },
  { id: 'legendary', label: 'Legendary', color: '#ffd94d', stars: 5 },
];

// depth: 0 = just under the surface, 1 = down by the kelp roots.
// likes: weather ids (or 'dusk' / 'night') that make the species bite far more.
export const FISH = [
  { id: 'sprat', name: 'Pebble Sprat', rarity: 0, minKg: 0.1, maxKg: 0.5, priceKg: 26, depth: 0.16, strength: 0.35, weight: 30, size: 0.55, body: '#b8c9c2', belly: '#eef3ec', fin: '#7d9b8e', pattern: 'plain', likes: [] },
  { id: 'dace', name: 'Copper Dace', rarity: 0, minKg: 0.3, maxKg: 1.1, priceKg: 30, depth: 0.3, strength: 0.5, weight: 26, size: 0.7, body: '#c98a4b', belly: '#f3ddba', fin: '#9c5f2c', pattern: 'stripes', likes: ['sunny'] },
  { id: 'perch', name: 'Reed Perch', rarity: 0, minKg: 0.4, maxKg: 1.6, priceKg: 34, depth: 0.42, strength: 0.65, weight: 22, size: 0.8, body: '#7fa653', belly: '#e6efc8', fin: '#557636', pattern: 'bands', likes: [] },
  { id: 'trout', name: 'Brine Trout', rarity: 1, minKg: 0.8, maxKg: 3.2, priceKg: 48, depth: 0.5, strength: 0.95, weight: 15, size: 0.95, body: '#5e8fa8', belly: '#dceef2', fin: '#3d6478', pattern: 'spots', likes: ['breezy', 'fog'] },
  { id: 'hake', name: 'Kelp Hake', rarity: 1, minKg: 1.0, maxKg: 4.0, priceKg: 52, depth: 0.78, strength: 1.05, weight: 13, size: 1.05, body: '#6b7f5e', belly: '#d9e2c4', fin: '#46543c', pattern: 'plain', likes: ['fog'] },
  { id: 'glowbelly', name: 'Glowbelly', rarity: 1, minKg: 0.5, maxKg: 1.8, priceKg: 74, depth: 0.62, strength: 0.8, weight: 10, size: 0.75, body: '#3d5a80', belly: '#a8f0e0', fin: '#2b4160', pattern: 'spots', likes: ['dusk', 'night'] },
  { id: 'eel', name: 'Rain Eel', rarity: 2, minKg: 0.9, maxKg: 3.6, priceKg: 88, depth: 0.7, strength: 1.3, weight: 7, size: 1.15, body: '#4a6b5d', belly: '#cfe3cf', fin: '#2f4a3e', pattern: 'bands', likes: ['rain'] },
  { id: 'koi', name: 'Amber Koi', rarity: 2, minKg: 1.2, maxKg: 4.5, priceKg: 105, depth: 0.36, strength: 1.15, weight: 6, size: 1.0, body: '#e8873a', belly: '#fdeeda', fin: '#c45f1d', pattern: 'spots', likes: ['sunny', 'dusk'] },
  { id: 'mackerel', name: 'Storm Mackerel', rarity: 2, minKg: 1.0, maxKg: 3.8, priceKg: 96, depth: 0.28, strength: 1.45, weight: 6, size: 0.95, body: '#46618c', belly: '#d7e6f5', fin: '#2e4464', pattern: 'stripes', likes: ['breezy', 'rain'] },
  { id: 'ray', name: 'Moonpale Ray', rarity: 3, minKg: 3.0, maxKg: 9.0, priceKg: 150, depth: 0.88, strength: 1.7, weight: 3.2, size: 1.5, body: '#8d93b8', belly: '#eef0fa', fin: '#5f6590', pattern: 'spots', likes: ['fog', 'dusk', 'night'], ray: true },
  { id: 'sturgeon', name: 'Gilded Sturgeon', rarity: 3, minKg: 4.0, maxKg: 14.0, priceKg: 175, depth: 0.92, strength: 1.95, weight: 2.6, size: 1.6, body: '#8a6d3b', belly: '#f0e2bc', fin: '#5f4a26', pattern: 'bands', likes: ['rain'] },
  { id: 'bellfin', name: 'Bellfin Leviathan', rarity: 4, minKg: 9.0, maxKg: 26.0, priceKg: 340, depth: 0.8, strength: 2.5, weight: 0.9, size: 2.1, body: '#274156', belly: '#ffd94d', fin: '#16283a', pattern: 'stripes', likes: ['dusk', 'rain'] },
];

export const FISH_BY_ID = Object.fromEntries(FISH.map((f) => [f.id, f]));

// Three upgrade tracks, four tiers each. Tier 0 is what you start with.
export const GEAR = {
  rod: {
    label: 'Rod', icon: '🎣', blurb: 'Reels faster, casts further.',
    tiers: [
      { name: 'Twig Rod', price: 0, reel: 1.0, cast: 0.82 },
      { name: 'Ash Rod', price: 120, reel: 1.22, cast: 0.92 },
      { name: 'Carbon Rod', price: 340, reel: 1.48, cast: 1.0 },
      { name: 'Bellwood Master', price: 820, reel: 1.85, cast: 1.08 },
    ],
  },
  bait: {
    label: 'Bait', icon: '🪱', blurb: 'Bites come sooner; rarer fish notice.',
    tiers: [
      { name: 'Bread Crumb', price: 0, bite: 1.0, rarity: 1.0 },
      { name: 'Garden Worm', price: 90, bite: 1.35, rarity: 1.35 },
      { name: 'Shrimp Paste', price: 280, bite: 1.75, rarity: 1.9 },
      { name: 'Glow Lure', price: 700, bite: 2.3, rarity: 2.8 },
    ],
  },
  line: {
    label: 'Line', icon: '🧵', blurb: 'Holds more tension before it snaps.',
    tiers: [
      { name: 'Twine', price: 0, hold: 100 },
      { name: 'Nylon', price: 100, hold: 128 },
      { name: 'Braided', price: 320, hold: 162 },
      { name: 'Silksteel', price: 760, hold: 205 },
    ],
  },
};
export const GEAR_KEYS = ['rod', 'bait', 'line'];

export const WEATHER = {
  sunny: { id: 'sunny', label: 'Sunny', icon: '☀', bite: 1.0, note: 'Koi bask near the surface.' },
  breezy: { id: 'breezy', label: 'Breezy', icon: '🌬', bite: 1.15, note: 'Trout and mackerel run with the chop.' },
  rain: { id: 'rain', label: 'Rain', icon: '🌧', bite: 1.3, note: 'Eels wake up in the rain.' },
  fog: { id: 'fog', label: 'Fog', icon: '🌫', bite: 0.9, note: 'Something pale drifts in the fog.' },
};
export const WEATHER_IDS = Object.keys(WEATHER);

export const QUEST_TEMPLATES = [
  { id: 'catchN', text: (n) => `Land ${n} fish today`, targets: [4, 6, 8], reward: (n) => n * 18 },
  { id: 'earnN', text: (n) => `Catch fish worth ${n} coins`, targets: [180, 320, 520], reward: (n) => Math.round(n * 0.35) },
  { id: 'weightN', text: (n) => `Haul ${n} kg in total`, targets: [6, 12, 20], reward: (n) => n * 9 },
  { id: 'rareN', text: (n) => `Land ${n} rare-or-better fish`, targets: [1, 2], reward: (n) => n * 90 },
  { id: 'speciesN', text: (n) => `Catch ${n} different species`, targets: [3, 4, 5], reward: (n) => n * 45 },
];
