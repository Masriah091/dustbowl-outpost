// GLOAMMIRE state.js — core game state
const WORLD_W = 1280, WORLD_H = 720;
function createState(seed, layout) {
  const rng = makeRng(seed);
  return {
    rng, layout: layout || 'dense', t: 0, day: 1, dayTime: 0.32, // 0..1, 0.25=noon-ish day, 0.75=midnight
    player: { x: 640, y: 400, r: 14, speed: 150, face: 1, hurtFlash: 0, wade: 0 },
    health: 100, hunger: 82, warmth: 70,
    inv: { root: 3, crab: 2, peat: 2, reed: 4, rope: 0, meat: 0 },
    built: { hut: false, trap: false, torch: false, stove: false },
    nodes: [], crabs: [], crocs: [], fogPatches: [],
    message: 'Gather mangrove root, reed and mud crabs before the fog night.',
    craftOpen: false, gameOver: false, nightsSurvived: 0, kills: 0,
    stats: { gathered: 0, crafted: 0 }
  };
}
const RECIPES = [
  { id: 'rope', name: 'Fiber Rope', need: { root: 1, reed: 2 }, desc: 'root + reed, twisted swamp fiber' },
  { id: 'hut', name: 'Stilt Hut', need: { root: 4, reed: 3 }, desc: 'a hut on stilts above the flood' },
  { id: 'trap', name: 'Crab Trap', need: { rope: 1, root: 2 }, desc: 'rope + root, passively catches crabs' },
  { id: 'torch', name: 'Reed Torch', need: { reed: 2, peat: 1 }, desc: 'burns peat, keeps poison fog off' },
  { id: 'stove', name: 'Peat Stove', need: { peat: 3, root: 2 }, desc: 'cook crabs, warm the hut — peat spent as fuel' },
  { id: 'wall', name: 'Mud Wall', need: { peat: 2 }, desc: 'peat as mud bricks instead of fuel' }
];
function isNight(s) { return s.dayTime > 0.58 || s.dayTime < 0.06; }
function daylight(s) {
  // 1 at midday, 0 at midnight
  const x = Math.cos((s.dayTime - 0.3) * Math.PI * 2);
  return Math.max(0, Math.min(1, 0.5 + x * 0.75));
}
