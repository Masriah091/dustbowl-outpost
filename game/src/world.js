// GLOAMMIRE world.js — generation, gathering, crafting, threats
function genWorld(s) {
  const rng = s.rng;
  const canal = s.layout === 'canal';
  // water channels: horizontal bands + (canal layout: wide vertical canal)
  s.channels = canal
    ? [{ x: 520, y: 0, w: 240, h: 720 }, { x: 0, y: 520, w: 1280, h: 110 }]
    : [{ x: 0, y: 90, w: 1280, h: 90 }, { x: 0, y: 470, w: 1280, h: 100 }, { x: 880, y: 0, w: 130, h: 720 }];
  const inWater = (x, y) => s.channels.some(c => x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h);
  s.inWater = inWater;
  const treeCount = canal ? 26 : 44;
  for (let i = 0; i < treeCount; i++) {
    const x = rngRange(rng, 30, 1250), y = rngRange(rng, 30, 690);
    if (inWater(x, y) || (Math.abs(x - 640) < 70 && Math.abs(y - 400) < 70)) continue;
    s.nodes.push({ kind: 'root', x, y, r: 20, amt: 3, sway: rng() * 6.28 });
  }
  for (let i = 0; i < 30; i++) {
    const x = rngRange(rng, 20, 1260), y = rngRange(rng, 20, 700);
    if (inWater(x, y)) continue;
    s.nodes.push({ kind: rng() < 0.55 ? 'reed' : 'peat', x, y, r: 12, amt: 2, sway: rng() * 6.28 });
  }
  for (let i = 0; i < 18; i++) {
    const c = s.channels[i % s.channels.length];
    s.crabs.push({ x: c.x + rngRange(rng, 20, c.w - 20), y: c.y + rngRange(rng, 15, c.h - 15), vx: 0, vy: 0, ph: rng() * 6.28, alive: true });
  }
  for (let i = 0; i < 4; i++) {
    const c = s.channels[(i + 1) % s.channels.length];
    s.crocs.push({ x: c.x + rngRange(rng, 60, c.w - 60), y: c.y + c.h / 2, state: 'lurk', tx: 0, ty: 0, ph: rng() * 6.28, speed: rngRange(rng, 26, 40), hp: 100 });
  }
  for (let i = 0; i < 7; i++) s.fogPatches.push({ x: rngRange(rng, 0, 1280), y: rngRange(rng, 0, 720), r: rngRange(rng, 90, 190), ph: rng() * 6.28 });
  s.hutSpot = { x: 640, y: 330 };
}
function nearestNode(s, maxD) {
  let best = null, bd = maxD;
  for (const n of s.nodes) { if (n.amt <= 0) continue; const d = Math.hypot(n.x - s.player.x, n.y - s.player.y); if (d < bd) { bd = d; best = n; } }
  return best;
}
function gather(s) {
  const n = nearestNode(s, 46); if (!n) return;
  n.amt--; s.stats.gathered++;
  if (n.kind === 'root') s.inv.root++;
  else if (n.kind === 'reed') s.inv.reed++;
  else if (n.kind === 'peat') s.inv.peat++;
  s.message = 'Gathered ' + n.kind + ' from the mire.';
  GloamAudio.splash();
  // crabs are caught by hand near water at low tide (day)
  if (!isNight(s)) {
    for (const c of s.crabs) if (c.alive && Math.hypot(c.x - s.player.x, c.y - s.player.y) < 40) {
      c.alive = false; s.inv.crab++; s.message = 'Caught a mud crab in the shallows!'; break;
    }
  }
}
function canAfford(s, r) { return Object.keys(r.need).every(k => (s.inv[k] || 0) >= r.need[k]); }
function craft(s, id) {
  const r = RECIPES.find(x => x.id === id); if (!r || !canAfford(s, r)) return false;
  for (const k of Object.keys(r.need)) s.inv[k] -= r.need[k];
  s.stats.crafted++;
  if (id === 'rope') s.inv.rope++;
  else if (id === 'hut') s.built.hut = true;
  else if (id === 'trap') s.built.trap = true;
  else if (id === 'torch') s.built.torch = true;
  else if (id === 'stove') s.built.stove = true;
  else if (id === 'wall') { s.built.wall = true; }
  s.message = 'Crafted: ' + r.name + '.';
  GloamAudio.craftClick(); if (id === 'hut' || id === 'stove') GloamAudio.build();
  return true;
}
function eatCrab(s) {
  if (s.built.stove && s.inv.crab > 0) { s.inv.crab--; s.hunger = Math.min(100, s.hunger + 34); s.message = 'Ate a peat-smoked crab. Warm and fed.'; GloamAudio.eat(); }
  else if (s.inv.crab > 0) { s.inv.crab--; s.hunger = Math.min(100, s.hunger + 18); s.message = 'Ate a raw mud crab. Better than hunger.'; GloamAudio.eat(); }
}
function updateWorld(s, dt) {
  if (s.gameOver) return;
  s.t += dt;
  const prevNight = isNight(s);
  s.dayTime += dt / 90; // a full day = 90 s
  if (s.dayTime >= 1) { s.dayTime -= 1; s.day++; }
  if (isNight(s) && !prevNight) { s.message = 'Night falls. Poison fog rolls in — light a reed torch!'; GloamAudio.hiss(); }
  if (!isNight(s) && prevNight) { s.nightsSurvived++; s.message = 'Dawn. Night ' + s.nightsSurvived + ' survived. The tide is out: crabs are easy now.'; }
  s.hunger = Math.max(0, s.hunger - dt * 0.55);
  if (s.hunger <= 0) s.health -= dt * 2.2;
  // poison fog at night without a torch
  if (isNight(s) && !s.built.torch) { s.health -= dt * 1.5; if (Math.random() < dt * 0.2) s.message = 'Poison fog burns your lungs — craft a reed torch!'; }
  if (s.built.stove && s.built.hut && Math.hypot(s.player.x - s.hutSpot.x, s.player.y - s.hutSpot.y) < 90) s.health = Math.min(100, s.health + dt * 1.2);
  // trap yields crabs slowly
  if (s.built.trap && Math.random() < dt * 0.05) { s.inv.crab++; s.message = 'Your crab trap caught a mud crab.'; }
  // crabs wander
  for (const c of s.crabs) { if (!c.alive) continue; c.ph += dt; c.x += Math.cos(c.ph * 0.7) * 8 * dt; c.y += Math.sin(c.ph * 0.9) * 6 * dt; }
  // crocodiles: lurk in water by day, come ashore at night, chase when close
  const night = isNight(s);
  for (const cr of s.crocs) {
    cr.ph += dt;
    const d = Math.hypot(cr.x - s.player.x, cr.y - s.player.y);
    const hunting = night || d < 130;
    if (hunting && d > 26) {
      const sp = cr.speed * (night ? 1.5 : 1.0);
      cr.x += (s.player.x - cr.x) / d * sp * dt; cr.y += (s.player.y - cr.y) / d * sp * dt;
      cr.state = night ? 'ashore' : 'stalk';
    } else if (d <= 26) {
      cr.state = 'bite'; s.health -= dt * 14; s.player.hurtFlash = 0.25;
      if (Math.random() < dt * 0.5) { GloamAudio.hiss(); GloamAudio.hurt(); s.message = 'The mire crocodile bites! Run to the hut!'; }
    } else { cr.state = 'lurk'; cr.x += Math.sin(cr.ph * 0.4) * 6 * dt; }
  }
  if (s.player.hurtFlash > 0) s.player.hurtFlash -= dt;
  if (s.health <= 0) { s.health = 0; s.gameOver = true; s.message = 'The mire takes you on night ' + s.day + '. Refresh to try again.'; }
  if (s.nightsSurvived >= 5 && !s.won) { s.won = true; s.message = 'You survived 5 fog nights in the Gloammire. The swamp respects you.'; }
}
