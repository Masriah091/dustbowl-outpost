// GLOAMMIRE input.js — keyboard + mouse control
function bindInput(s, keys) {
  window.addEventListener('keydown', e => {
    keys[e.key.toLowerCase()] = true;
    if (e.key === 'e' || e.key === 'E') gather(s);
    if (e.key === 'c' || e.key === 'C') s.craftOpen = !s.craftOpen;
    if (e.key === 'f' || e.key === 'F') eatCrab(s);
    if (e.key >= '1' && e.key <= '6' && s.craftOpen) craft(s, RECIPES[Number(e.key) - 1].id);
  });
  window.addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
}
function applyMovement(s, keys, dt) {
  let dx = 0, dy = 0;
  if (keys['arrowleft'] || keys['a']) dx -= 1;
  if (keys['arrowright'] || keys['d']) dx += 1;
  if (keys['arrowup'] || keys['w']) dy -= 1;
  if (keys['arrowdown'] || keys['s']) dy += 1;
  if (dx || dy) {
    const m = Math.hypot(dx, dy), slow = s.inWater(s.player.x, s.player.y) ? 0.55 : 1;
    s.player.x += dx / m * s.player.speed * slow * dt;
    s.player.y += dy / m * s.player.speed * slow * dt;
    s.player.face = dx !== 0 ? Math.sign(dx) : s.player.face;
    s.player.wade += dt * 8;
    if (s.inWater(s.player.x, s.player.y) && Math.random() < dt * 2) GloamAudio.splash();
  }
  s.player.x = Math.max(16, Math.min(1264, s.player.x));
  s.player.y = Math.max(16, Math.min(704, s.player.y));
}
