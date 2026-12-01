// sim.js — Dustbowl Outpost survival simulation.
// Deterministic: seeded RNG only, fixed 1/60 s steps, no Date.now, no Math.random.
// No DOM here; renderers draw the state. Shared by all four duel variants.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const DAY_TICKS = 14400; // 240 s per full day at 60 Hz
export const WORLD_W = 1600;
export const WORLD_H = 1200;

const RECIPES = {
  still: { name: 'Sun-Still', cost: { scrap: 2, cactus: 2 }, desc: 'Makes +1 water each sunny spell' },
  wall: { name: 'Sand-Wall', cost: { scrap: 3 }, desc: 'Blocks sand-stalkers' },
  trap: { name: 'Scrap-Trap', cost: { scrap: 2, cactus: 1 }, desc: 'Snaps a stalker for 40 damage' },
};
export { RECIPES };

function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function dist(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const st = {
    seed, tick: 0, day: 1, timeOfDay: 0.12,
    player: { x: 800, y: 600, r: 16, hp: 100, hunger: 100, thirst: 100, face: 1, swing: 0, swingHit: false, gatherT: 0, hurt: 0, moving: false },
    inv: { cactus: 2, scrap: 2, water: 1 },
    nodes: [], builds: [], enemies: [], parts: [], floats: [],
    mesas: [], speckles: [], stars: [],
    storm: { active: false, t: 0, nextAt: 9000 },
    craftOpen: false, craftSel: 0, ghost: null,
    event: 'Gather cactus flesh and scrap metal.',
    score: { days: 0, crafts: 0, kills: 0, gathered: 0 },
    over: false, won: false,
  };
  // Canyon mesas (solid rock obstacles) placed by hand around the rim + a few inside.
  st.mesas = [
    { x: 90, y: 110, w: 220, h: 130 }, { x: 1330, y: 80, w: 240, h: 140 },
    { x: 60, y: 980, w: 260, h: 160 }, { x: 1300, y: 1000, w: 250, h: 150 },
    { x: 700, y: 60, w: 200, h: 90 }, { x: 1450, y: 520, w: 120, h: 220 },
    { x: 40, y: 520, w: 110, h: 200 }, { x: 1050, y: 1080, w: 210, h: 90 },
  ];
  // Ground speckles (deterministic decoration).
  for (let i = 0; i < 520; i++) {
    st.speckles.push({ x: rng() * WORLD_W, y: rng() * WORLD_H, s: 1 + rng() * 2.2, tone: rng() });
  }
  for (let i = 0; i < 90; i++) {
    st.stars.push({ x: rng(), y: rng() * 0.55, s: 0.6 + rng() * 1.6, tw: rng() * 6.28 });
  }
  // Resource nodes, kept clear of mesas and the central outpost.
  const spots = [];
  function freeSpot(x, y) {
    for (const m of st.mesas) if (x > m.x - 40 && x < m.x + m.w + 40 && y > m.y - 40 && y < m.y + m.h + 40) return false;
    if (dist(x, y, 800, 600) < 150) return false;
    return true;
  }
  let guard = 0;
  while (spots.length < 26 && guard++ < 900) {
    const x = 90 + rng() * (WORLD_W - 180), y = 90 + rng() * (WORLD_H - 180);
    if (freeSpot(x, y)) spots.push({ x, y });
  }
  spots.forEach((p, i) => {
    const kind = i % 3 === 0 ? 'scrap' : i % 3 === 1 ? 'rock' : 'cactus';
    st.nodes.push({ kind, x: p.x, y: p.y, amount: kind === 'cactus' ? 3 : 2, wob: rng() * 6.28 });
  });
  // The outpost heart: campfire already burning at the centre.
  st.builds.push({ kind: 'fire', x: 800, y: 600, hp: 999, built: true, progress: 1 });
  return st;
}

function burst(st, x, y, kind, n, rng) {
  for (let i = 0; i < n; i++) {
    const a = rng() * 6.283, sp = 20 + rng() * 70;
    st.parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 20, life: 0.5 + rng() * 0.5, max: 1, kind });
  }
}

function spawnStalker(st, rng) {
  const edge = Math.floor(rng() * 4);
  let x, y;
  if (edge === 0) { x = 60 + rng() * (WORLD_W - 120); y = 60; }
  else if (edge === 1) { x = 60 + rng() * (WORLD_W - 120); y = WORLD_H - 60; }
  else if (edge === 2) { x = 60; y = 60 + rng() * (WORLD_H - 120); }
  else { x = WORLD_W - 60; y = 60 + rng() * (WORLD_H - 120); }
  st.enemies.push({ kind: 'stalker', x, y, hp: 50, atk: 0, hit: 0, phase: rng() * 6.28, lunging: 0 });
}

function isNight(t) { return t >= 0.52 && t < 0.97; }
function isDay(t) { return t >= 0.02 && t < 0.5; }

export function stepWorld(st, input, rng) {
  if (st.over) return;
  const dt = 1 / 60;
  st.tick++;
  st.timeOfDay += dt / 240;
  if (st.timeOfDay >= 1) { st.timeOfDay -= 1; st.day++; st.score.days = st.day - 1; }
  const p = st.player;
  const night = isNight(st.timeOfDay);

  // --- movement ---
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mag = Math.sqrt(mx * mx + my * my) || 1;
  const spd = (st.storm.active ? 105 : 150) * dt;
  p.moving = mx !== 0 || my !== 0;
  if (p.moving) {
    p.face = mx !== 0 ? (mx > 0 ? 1 : -1) : p.face;
    const nx = p.x + (mx / mag) * spd, ny = p.y + (my / mag) * spd;
    let blocked = false;
    for (const m of st.mesas) {
      if (nx > m.x - 12 && nx < m.x + m.w + 12 && ny > m.y - 12 && ny < m.y + m.h + 12) blocked = true;
    }
    for (const b of st.builds) {
      if (b.kind === 'wall' && dist(nx, ny, b.x, b.y) < 30) blocked = true;
    }
    if (!blocked) { p.x = clamp(nx, 30, WORLD_W - 30); p.y = clamp(ny, 30, WORLD_H - 30); }
  }

  // --- needs ---
  p.hunger = Math.max(0, p.hunger - 0.22 * dt);
  p.thirst = Math.max(0, p.thirst - 0.34 * dt);
  if (p.hunger <= 0 || p.thirst <= 0) p.hp -= 2.2 * dt;
  if (p.hunger > 60 && p.thirst > 60 && p.hp < 100) p.hp += 1.2 * dt;
  if (p.hurt > 0) p.hurt -= dt;
  if (p.swing > 0) p.swing -= dt;

  // --- eat / drink ---
  if (input.eat && st.inv.cactus > 0) { st.inv.cactus--; p.hunger = clamp(p.hunger + 20, 0, 100); p.thirst = clamp(p.thirst + 7, 0, 100); st.event = 'Ate cactus flesh. +20 hunger.'; st.floats.push({ x: p.x, y: p.y - 30, txt: '+20', life: 1, kind: 'good' }); }
  if (input.drink && st.inv.water > 0) { st.inv.water--; p.thirst = clamp(p.thirst + 34, 0, 100); st.event = 'Drank cool still-water. +34 thirst.'; st.floats.push({ x: p.x, y: p.y - 30, txt: '+34', life: 1, kind: 'good' }); }

  // --- gather ---
  let near = null, nd = 1e9;
  for (const n of st.nodes) {
    const d = dist(p.x, p.y, n.x, n.y);
    if (d < nd) { nd = d; near = n; }
  }
  if (input.gather && near && nd < 52 && near.amount > 0) {
    p.gatherT += dt;
    if (st.tick % 12 === 0) burst(st, near.x, near.y - 8, near.kind === 'cactus' ? 'leaf' : 'spark', 2, rng);
    if (p.gatherT >= 0.9) {
      p.gatherT = 0; near.amount--;
      if (near.kind === 'cactus') { st.inv.cactus++; st.event = 'Cactus flesh +1 — food and water in one.'; st.floats.push({ x: near.x, y: near.y - 26, txt: '+1 CACTUS', life: 1.1, kind: 'good' }); }
      else if (near.kind === 'scrap') { st.inv.scrap++; st.event = 'Scrap metal +1 — stills and walls need it.'; st.floats.push({ x: near.x, y: near.y - 26, txt: '+1 SCRAP', life: 1.1, kind: 'good' }); }
      else { st.inv.scrap++; st.event = 'Stone +1 — counts as scrap for building.'; st.floats.push({ x: near.x, y: near.y - 26, txt: '+1 STONE', life: 1.1, kind: 'good' }); }
      st.score.gathered++;
      if (near.amount <= 0) st.nodes.splice(st.nodes.indexOf(near), 1);
    }
  } else if (!input.gather) p.gatherT = 0;

  // --- craft menu ---
  if (input.toggleCraft) st.craftOpen = !st.craftOpen;
  if (input.craftSel !== undefined && input.craftSel !== null) st.craftSel = input.craftSel;
  if (input.craft) {
    const key = ['still', 'wall', 'trap'][st.craftSel] || 'still';
    const r = RECIPES[key];
    const ok = st.inv.scrap >= (r.cost.scrap || 0) && st.inv.cactus >= (r.cost.cactus || 0);
    if (ok) {
      st.inv.scrap -= r.cost.scrap || 0; st.inv.cactus -= r.cost.cactus || 0;
      const px = p.x + p.face * 46, py = p.y + 14;
      st.builds.push({ kind: key, x: clamp(px, 50, WORLD_W - 50), y: clamp(py, 50, WORLD_H - 50), hp: key === 'wall' ? 80 : 40, built: true, progress: 1, made: st.tick });
      st.score.crafts++;
      st.event = r.name + ' built! ' + (key === 'still' ? 'Water is coming.' : key === 'wall' ? 'The outpost holds.' : 'Something will regret stepping here.');
      burst(st, px, py, 'spark', 10, rng);
    } else {
      st.event = 'Not enough: ' + r.name + ' needs ' + Object.entries(r.cost).map(([k, v]) => v + ' ' + k).join(' + ') + '.';
    }
  }

  // --- sun-still production (daylight only) ---
  if (st.tick % 60 === 0) {
    for (const b of st.builds) {
      if (b.kind === 'still' && isDay(st.timeOfDay)) {
        b.charge = (b.charge || 0) + 1;
        if (b.charge >= 18) { b.charge = 0; st.inv.water++; st.event = 'Sun-still dripped +1 water.'; st.floats.push({ x: b.x, y: b.y - 24, txt: '+1 WATER', life: 1.1, kind: 'good' }); }
      }
    }
  }

  // --- sandstorm schedule (deterministic) ---
  if (!st.storm.active && st.tick >= st.storm.nextAt) { st.storm.active = true; st.storm.t = 0; st.event = 'SANDSTORM! Visibility is gone — stay near the fire.'; }
  if (st.storm.active) {
    st.storm.t += dt;
    if (st.tick % 3 === 0) st.parts.push({ x: p.x + (rng() - 0.5) * 900, y: p.y + (rng() - 0.5) * 500, vx: -260 - rng() * 160, vy: (rng() - 0.5) * 40, life: 0.9, max: 0.9, kind: 'dust' });
    if (st.storm.t > 26) { st.storm.active = false; st.storm.nextAt = st.tick + 9000 + Math.floor(rng() * 6000); }
  }
  // Ambient dust motes in daylight.
  if (!st.storm.active && isDay(st.timeOfDay) && st.tick % 20 === 0) {
    st.parts.push({ x: p.x + (rng() - 0.5) * 800, y: p.y + (rng() - 0.5) * 460, vx: -14 - rng() * 22, vy: 4 + rng() * 8, life: 1.6, max: 1.6, kind: 'mote' });
  }

  // --- night spawns ---
  if (night && st.enemies.length < 2 + Math.floor(st.day / 2) && st.tick % 480 === 0) spawnStalker(st, rng);
  if (!night && st.tick % 600 === 0 && st.enemies.length > 0 && rng() < 0.4) { st.enemies.pop(); }

  // --- enemies ---
  for (const e of st.enemies) {
    const d = dist(e.x, e.y, p.x, p.y);
    const sp = (st.storm.active ? 88 : 66) * dt;
    if (d > 30) { e.x += ((p.x - e.x) / d) * sp; e.y += ((p.y - e.y) / d) * sp; }
    e.phase += dt * 3;
    if (e.hit > 0) e.hit -= dt;
    if (e.lunging > 0) e.lunging -= dt;
    if (e.atk > 0) e.atk -= dt;
    // Traps snap.
    for (const b of st.builds) {
      if (b.kind === 'trap' && dist(e.x, e.y, b.x, b.y) < 42) {
        e.hp -= 40; e.hit = 0.4; burst(st, b.x, b.y, 'spark', 14, rng);
        st.floats.push({ x: b.x, y: b.y - 22, txt: 'TRAP! -40', life: 1.2, kind: 'hit' });
        st.builds.splice(st.builds.indexOf(b), 1);
        st.event = 'Scrap-trap snapped on a stalker!';
        break;
      }
    }
    // Walls block stalkers.
    for (const b of st.builds) {
      if (b.kind === 'wall' && dist(e.x, e.y, b.x, b.y) < 34) {
        const dd = dist(e.x, e.y, b.x, b.y) || 1;
        e.x = b.x + ((e.x - b.x) / dd) * 34; e.y = b.y + ((e.y - b.y) / dd) * 34;
        b.hp -= 6 * dt;
        if (b.hp <= 0) { st.builds.splice(st.builds.indexOf(b), 1); burst(st, b.x, b.y, 'sand', 12, rng); }
      }
    }
    // Attack the player.
    if (d < 36 && e.atk <= 0) {
      e.atk = 1.2; e.lunging = 0.25;
      p.hp -= 8; p.hurt = 0.5;
      burst(st, p.x, p.y, 'hit', 8, rng);
      st.floats.push({ x: p.x, y: p.y - 34, txt: '-8', life: 1, kind: 'hit' });
      st.event = 'Sand-stalker raked you! -8 health.';
    }
    if (e.hp <= 0) {
      st.enemies.splice(st.enemies.indexOf(e), 1);
      st.score.kills++;
      st.inv.scrap += 1;
      burst(st, e.x, e.y, 'sand', 18, rng);
      st.floats.push({ x: e.x, y: e.y - 20, txt: 'STALKER DOWN +1 SCRAP', life: 1.4, kind: 'good' });
      st.event = 'Stalker down! Salvaged +1 scrap.';
    }
  }

  // --- player attack ---
  if (input.attack && p.swing <= 0) {
    p.swing = 0.35; p.swingHit = false;
    for (const e of st.enemies) {
      const d = dist(e.x, e.y, p.x + p.face * 30, p.y);
      if (d < 52) {
        e.hp -= 25; e.hit = 0.35;
        e.x += p.face * 26;
        burst(st, e.x, e.y, 'hit', 10, rng);
        st.floats.push({ x: e.x, y: e.y - 26, txt: '-25', life: 1, kind: 'hit' });
        st.event = 'You struck the stalker! -25.';
      }
    }
  }

  // --- particles / floats ---
  for (const pt of st.parts) { pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.life -= dt; }
  st.parts = st.parts.filter((q) => q.life > 0).slice(-260);
  for (const f of st.floats) { f.y -= 26 * dt; f.life -= dt; }
  st.floats = st.floats.filter((q) => q.life > 0);

  // --- death / survival ---
  if (p.hp <= 0) { p.hp = 0; st.over = true; st.event = 'The dustbowl took you on day ' + st.day + '.'; }
  if (st.day >= 4 && !st.over) { st.won = true; }
}

// Stage a deterministic screenshot scene. Called once before the shot render.
export function stageScene(st, scene, rng) {
  const p = st.player;
  if (scene === 'cover') {
    st.day = 3; st.timeOfDay = 0.34; st.tick = 14688;
    st.storm.active = false; st.storm.nextAt = 1000000000;
    p.x = 800; p.y = 610; p.face = 1; p.hp = 86; p.hunger = 72; p.thirst = 64; p.gatherT = 0.55;
    st.inv = { cactus: 6, scrap: 4, water: 3 };
    st.nodes = st.nodes.filter((n) => dist(n.x, n.y, 840, 575) > 120 && dist(n.x, n.y, 760, 690) > 120 && dist(n.x, n.y, 1020, 690) > 120);
    st.nodes.push({ kind: 'cactus', x: 845, y: 585, amount: 3, wob: 0.5 });
    st.nodes.push({ kind: 'scrap', x: 760, y: 690, amount: 2, wob: 1.2 });
    st.nodes.push({ kind: 'cactus', x: 1020, y: 690, amount: 2, wob: 2.1 });
    st.builds = [
      { kind: 'fire', x: 700, y: 520, hp: 999, built: true, progress: 1 },
      { kind: 'still', x: 600, y: 460, hp: 40, built: true, progress: 1, charge: 12 },
      { kind: 'wall', x: 690, y: 445, hp: 80, built: true, progress: 1 },
      { kind: 'wall', x: 755, y: 440, hp: 80, built: true, progress: 1 },
      { kind: 'trap', x: 920, y: 660, hp: 40, built: true, progress: 1 },
    ];
    st.enemies = [{ kind: 'stalker', x: 1150, y: 560, hp: 50, atk: 0, hit: 0, phase: 1.1, lunging: 0 }];
    st.event = 'Day 3 — harvest the cactus, the stalker is closing in.';
    for (let i = 0; i < 26; i++) st.parts.push({ x: 560 + rng() * 700, y: 340 + rng() * 380, vx: -18 - rng() * 20, vy: 4 + rng() * 8, life: 1.4, max: 1.4, kind: 'mote' });
  } else if (scene === 'night') {
    st.day = 3; st.timeOfDay = 0.74; st.tick = 10000;
    st.storm.active = false; st.storm.nextAt = 1000000000;
    p.x = 800; p.y = 600; p.face = -1; p.hp = 71; p.hunger = 58; p.thirst = 49; p.hurt = 0.25;
    st.inv = { cactus: 4, scrap: 5, water: 2 };
    st.builds = [
      { kind: 'fire', x: 700, y: 530, hp: 999, built: true, progress: 1 },
      { kind: 'still', x: 600, y: 460, hp: 40, built: true, progress: 1, charge: 6 },
      { kind: 'wall', x: 690, y: 445, hp: 80, built: true, progress: 1 },
      { kind: 'trap', x: 920, y: 660, hp: 40, built: true, progress: 1 },
    ];
    st.enemies = [
      { kind: 'stalker', x: 950, y: 600, hp: 38, atk: 0.4, hit: 0.2, phase: 2.2, lunging: 0.2 },
      { kind: 'stalker', x: 1120, y: 480, hp: 50, atk: 0, hit: 0, phase: 0.4, lunging: 0 },
    ];
    st.floats.push({ x: p.x, y: p.y - 34, txt: '-8', life: 0.9, kind: 'hit' });
    st.event = 'Night 3 — stalkers hunt by the firelight. Hold the wall!';
  } else if (scene === 'craft') {
    st.day = 2; st.timeOfDay = 0.2; st.tick = 5000;
    st.storm.active = false; st.storm.nextAt = 1000000000;
    p.x = 800; p.y = 600; p.face = 1; p.hp = 92; p.hunger = 81; p.thirst = 77;
    st.inv = { cactus: 5, scrap: 6, water: 2 };
    st.craftOpen = true; st.craftSel = 0;
    st.builds = [
      { kind: 'fire', x: 700, y: 530, hp: 999, built: true, progress: 1 },
      { kind: 'still', x: 690, y: 460, hp: 40, built: false, progress: 0.55, charge: 0 },
      { kind: 'wall', x: 760, y: 430, hp: 80, built: true, progress: 1 },
    ];
    st.enemies = [];
    st.event = 'Crafting at the outpost — still or wall? Scrap cannot do both.';
  } else if (scene === 'threat') {
    st.day = 3; st.timeOfDay = 0.52; st.tick = 14000;
    p.x = 800; p.y = 600; p.face = 1; p.hp = 58; p.hunger = 49; p.thirst = 41; p.hurt = 0.3; p.swing = 0.22;
    st.inv = { cactus: 2, scrap: 3, water: 1 };
    st.storm.active = true; st.storm.t = 8; st.storm.nextAt = 1000000000;
    st.builds = [
      { kind: 'fire', x: 700, y: 530, hp: 999, built: true, progress: 1 },
      { kind: 'still', x: 600, y: 460, hp: 40, built: true, progress: 1, charge: 9 },
      { kind: 'wall', x: 690, y: 445, hp: 62, built: true, progress: 1 },
      { kind: 'trap', x: 920, y: 660, hp: 40, built: true, progress: 1 },
    ];
    st.enemies = [
      { kind: 'stalker', x: 875, y: 625, hp: 25, atk: 0.2, hit: 0.3, phase: 1.7, lunging: 0.2 },
      { kind: 'stalker', x: 1120, y: 520, hp: 50, atk: 0, hit: 0, phase: 3.1, lunging: 0 },
    ];
    st.floats.push({ x: 875, y: 585, txt: '-25', life: 0.9, kind: 'hit' });
    for (let i = 0; i < 60; i++) st.parts.push({ x: 520 + rng() * 800, y: 320 + rng() * 420, vx: -300 - rng() * 160, vy: (rng() - 0.5) * 40, life: 0.8, max: 0.8, kind: 'dust' });
    st.event = 'SANDSTORM + stalkers! Your swing just landed — hold the line!';
  }
  return st;
}
