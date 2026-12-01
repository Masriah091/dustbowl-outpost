// main.js — Dustbowl Outpost entry: input, fixed-step loop, screenshot staging.
// Fixed timestep 60 Hz, accumulator clamped (chat-tip: keeps day/night + hunger
// landing on the same tick on slow and fast machines).

import { createWorld, stepWorld, stageScene, mulberry32 } from './sim.js';
import { render } from './render.js';

const SEED = 1337;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const scene = params.get('scene');
const shotMode = !!scene;

const st = createWorld(SEED);
const rng = mulberry32(SEED ^ 0x9e3779b9);
const input = { up: false, down: false, left: false, right: false, gather: false, attack: false, eat: false, drink: false, toggleCraft: false, craft: false, craftSel: null };

if (shotMode) {
  stageScene(st, scene, rng);
  // Settle the staged scene deterministically, then render exactly once.
  const settle = scene === 'threat' ? 18 : 30;
  const idle = { up: false, down: false, left: false, right: false, gather: false, attack: false, eat: false, drink: false, toggleCraft: false, craft: false, craftSel: null };
  for (let i = 0; i < settle; i++) stepWorld(st, idle, rng);
  // Re-assert staged HUD numbers after settling (steps drain needs slowly).
  if (scene === 'cover') { st.player.hp = 86; st.player.hunger = 72; st.player.thirst = 64; st.player.gatherT = 0.55; }
  if (scene === 'night') { st.player.hp = 71; st.player.hunger = 58; st.player.thirst = 49; }
  if (scene === 'craft') { st.player.hp = 92; st.player.hunger = 81; st.player.thirst = 77; st.craftOpen = true; }
  if (scene === 'threat') { st.player.hp = 58; st.player.hunger = 49; st.player.thirst = 41; st.storm.active = true; }
  render(ctx, st);
  document.title = 'shot-ready';
} else {
  const keys = {};
  addEventListener('keydown', (e) => {
    keys[e.code] = true;
    if (e.code === 'KeyE') input.gather = true;
    if (e.code === 'Space') { input.attack = true; e.preventDefault(); }
    if (e.code === 'KeyQ') input.toggleCraft = true;
    if (e.code === 'KeyF') input.eat = true;
    if (e.code === 'KeyR') input.drink = true;
    if (e.code === 'Digit1') { input.craftSel = 0; input.craft = true; }
    if (e.code === 'Digit2') { input.craftSel = 1; input.craft = true; }
    if (e.code === 'Digit3') { input.craftSel = 2; input.craft = true; }
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    keys[e.code] = false;
    if (e.code === 'KeyE') input.gather = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    const x = (e.clientX - r.left) * (canvas.width / r.width);
    const y = (e.clientY - r.top) * (canvas.height / r.height);
    const dx = x - 640, dy = y - 360;
    if (Math.hypot(dx, dy) > 90) { input.attack = true; }
    else { input.gather = true; setTimeout(() => { input.gather = false; }, 120); }
  });
  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc = Math.min(acc + dt, 0.25); // clamp: spikes never fast-forward the day
    while (acc >= 1 / 60) {
      input.up = !!(keys.KeyW || keys.ArrowUp);
      input.down = !!(keys.KeyS || keys.ArrowDown);
      input.left = !!(keys.KeyA || keys.ArrowLeft);
      input.right = !!(keys.KeyD || keys.ArrowRight);
      stepWorld(st, input, rng);
      input.attack = false; input.eat = false; input.drink = false;
      input.toggleCraft = false; input.craft = false; input.craftSel = null;
      acc -= 1 / 60;
    }
    render(ctx, st);
    if (!st.over) requestAnimationFrame(frame);
    else {
      ctx.fillStyle = 'rgba(20,8,4,0.75)'; ctx.fillRect(0, 0, 1280, 720);
      ctx.fillStyle = '#f5e3c2'; ctx.font = 'bold 44px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText(st.event, 640, 340);
      ctx.font = '20px Georgia, serif';
      ctx.fillText('Press R to try again — the dustbowl waits.', 640, 390);
      ctx.textAlign = 'left';
    }
  }
  requestAnimationFrame(frame);
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyR' && st.over) location.reload();
  });
}
