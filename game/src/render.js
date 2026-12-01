// render.js — 2D A: top-down canyon desert renderer (canvas).
// Ochre day, ember dusk, starry cold night. Camera follows the survivor.

import { WORLD_W, WORLD_H } from './sim.js';
import { drawHud } from './hud.js';

const PAL = {
  panel: 'rgba(43,28,16,0.88)', panelEdge: '#c98a3d', ink: '#f5e3c2', muted: '#cbb28a',
};

function lerp(a, b, t) { return a + (b - a) * t; }
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

// Sky/sand palette keyed by time of day.
function paletteFor(t) {
  if (t < 0.06) return { sand: '#c98d54', sand2: '#b57a44', sky: '#e8a56b', dark: 0.06, sun: '#ffb347' }; // dawn
  if (t < 0.3) return { sand: '#d9a860', sand2: '#c18f4a', sky: '#f2c078', dark: 0.0, sun: '#ffd76a' }; // morning
  if (t < 0.48) return { sand: '#cf9a52', sand2: '#b3813f', sky: '#e59a4e', dark: 0.05, sun: '#ff9a3c' }; // afternoon
  if (t < 0.55) return { sand: '#a86a3e', sand2: '#8f5630', sky: '#c65a2e', dark: 0.22, sun: '#ff6b35' }; // dusk
  if (t < 0.8) return { sand: '#4a3a30', sand2: '#3c2f28', sky: '#141c33', dark: 0.55, sun: '#f4d03f' }; // night
  if (t < 0.97) return { sand: '#3a2e28', sand2: '#2e241f', sky: '#0b1026', dark: 0.62, sun: '#e8e8ff' }; // deep night
  return { sand: '#c98d54', sand2: '#b57a44', sky: '#e8a56b', dark: 0.06, sun: '#ffb347' }; // dawn
}

export function render(ctx, st) {
  const W = 1280, H = 720;
  const pal = paletteFor(st.timeOfDay);
  const p = st.player;
  const camX = clamp(p.x - W / 2, 0, WORLD_W - W);
  const camY = clamp(p.y - H / 2, 0, WORLD_H - H);
  const night = st.timeOfDay >= 0.52 && st.timeOfDay < 0.97;

  // ---- sky band + ground ----
  ctx.fillStyle = pal.sky; ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.translate(-camX, -camY);
  ctx.fillStyle = pal.sand; ctx.fillRect(camX - 20, camY - 20, W + 40, H + 40);
  // sand patches
  for (const s of st.speckles) {
    if (s.x < camX - 10 || s.x > camX + W + 10 || s.y < camY - 10 || s.y > camY + H + 10) continue;
    if (s.tone > 0.92) { // dry tumbleweed tuft
      ctx.strokeStyle = night ? '#5a4632' : '#8a6a34'; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(s.x - 5, s.y); ctx.lineTo(s.x, s.y - 7); ctx.lineTo(s.x + 5, s.y);
      ctx.moveTo(s.x - 3, s.y + 2); ctx.lineTo(s.x + 1, s.y - 5); ctx.lineTo(s.x + 6, s.y + 1);
      ctx.stroke();
      continue;
    }
    ctx.fillStyle = s.tone < 0.5 ? pal.sand2 : 'rgba(255,220,160,0.35)';
    ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, 6.283); ctx.fill();
  }
  // distant canyon rim (top edge silhouette)
  ctx.fillStyle = night ? '#241a20' : '#8a4a28';
  ctx.beginPath();
  ctx.moveTo(camX - 20, camY + 30);
  for (let x = camX - 20; x <= camX + W + 20; x += 80) ctx.lineTo(x, camY + 18 + 26 * Math.abs(Math.sin(x * 0.013)));
  ctx.lineTo(camX + W + 20, camY - 20); ctx.lineTo(camX - 20, camY - 20); ctx.closePath(); ctx.fill();

  // mesas (solid rock)
  for (const m of st.mesas) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(m.x + 8, m.y + 10, m.w, m.h);
    ctx.fillStyle = night ? '#4a3428' : '#9c5a30';
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.fillStyle = night ? '#5d4232' : '#b06a38';
    ctx.fillRect(m.x, m.y, m.w, 14);
    ctx.fillStyle = night ? '#3a281e' : '#7d4526';
    for (let i = 0; i < 4; i++) ctx.fillRect(m.x + 14 + i * ((m.w - 28) / 4), m.y + 22, 5, m.h - 30);
  }

  // ---- resource nodes ----
  for (const n of st.nodes) {
    if (n.kind === 'cactus') drawCactus(ctx, n, st.tick);
    else if (n.kind === 'scrap') drawScrap(ctx, n);
    else drawRock(ctx, n);
  }

  // ---- builds ----
  for (const b of st.builds) {
    if (b.kind === 'fire') drawFire(ctx, b, st);
    else if (b.kind === 'still') drawStill(ctx, b, night);
    else if (b.kind === 'wall') drawWall(ctx, b);
    else if (b.kind === 'trap') drawTrap(ctx, b);
  }
  // ghost preview while crafting menu open
  if (st.craftOpen) {
    const gx = p.x + p.face * 46, gy = p.y + 14;
    ctx.globalAlpha = 0.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.strokeRect(gx - 22, gy - 22, 44, 44); ctx.setLineDash([]); ctx.globalAlpha = 1;
    ctx.fillStyle = '#fff'; ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('BUILD HERE', gx - 34, gy - 30);
  }

  // ---- enemies ----
  for (const e of st.enemies) drawStalker(ctx, e, st.tick);

  // ---- player ----
  drawPlayer(ctx, p, st.tick);

  // ---- particles ----
  for (const pt of st.parts) {
    const a = clamp(pt.life / pt.max, 0, 1);
    if (pt.kind === 'dust') { ctx.fillStyle = 'rgba(214,164,96,' + (0.55 * a) + ')'; ctx.fillRect(pt.x - 3, pt.y - 1, 26, 3); }
    else if (pt.kind === 'mote') { ctx.fillStyle = 'rgba(255,225,170,' + (0.5 * a) + ')'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 1.6, 0, 6.283); ctx.fill(); }
    else if (pt.kind === 'spark') { ctx.fillStyle = 'rgba(255,200,80,' + a + ')'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.4, 0, 6.283); ctx.fill(); }
    else if (pt.kind === 'leaf') { ctx.fillStyle = 'rgba(80,180,90,' + a + ')'; ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4); }
    else if (pt.kind === 'hit') { ctx.fillStyle = 'rgba(255,60,40,' + a + ')'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 3, 0, 6.283); ctx.fill(); }
    else { ctx.fillStyle = 'rgba(200,160,110,' + (0.6 * a) + ')'; ctx.beginPath(); ctx.arc(pt.x, pt.y, 2.5, 0, 6.283); ctx.fill(); }
  }

  // ---- floating texts ----
  ctx.font = 'bold 15px Georgia, serif'; ctx.textAlign = 'center';
  for (const f of st.floats) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.fillStyle = f.kind === 'hit' ? '#ff5a3c' : '#ffe9a8';
    ctx.fillText(f.txt, f.x, f.y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';

  // ---- night: stars + darkness + firelight ----
  if (night) {
    ctx.fillStyle = 'rgba(8,12,32,' + pal.dark + ')';
    ctx.fillRect(camX - 20, camY - 20, W + 40, H + 40);
    for (const s of st.stars) {
      const tw = 0.5 + 0.5 * Math.sin(st.tick * 0.03 + s.tw);
      ctx.fillStyle = 'rgba(255,255,240,' + (0.7 * tw) + ')';
      ctx.fillRect(camX + s.x * W, camY + s.y * H * 0.8, s.s, s.s);
    }
    // firelight pools
    for (const b of st.builds) {
      if (b.kind !== 'fire') continue;
      const g = ctx.createRadialGradient(b.x, b.y, 8, b.x, b.y, 150);
      g.addColorStop(0, 'rgba(255,170,60,0.38)'); g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, 150, 0, 6.283); ctx.fill();
    }
    const pg = ctx.createRadialGradient(p.x, p.y, 6, p.x, p.y, 70);
    pg.addColorStop(0, 'rgba(255,220,150,0.20)'); pg.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(p.x, p.y, 70, 0, 6.283); ctx.fill();
  } else {
    // warm sun glow
    const sg = ctx.createRadialGradient(p.x, p.y - 260, 20, p.x, p.y - 260, 420);
    sg.addColorStop(0, 'rgba(255,214,106,0.20)'); sg.addColorStop(1, 'rgba(255,214,106,0)');
    ctx.fillStyle = sg; ctx.fillRect(camX - 20, camY - 20, W + 40, H + 40);
    // campfire glow even by day
    for (const b of st.builds) {
      if (b.kind !== 'fire') continue;
      const g = ctx.createRadialGradient(b.x, b.y, 6, b.x, b.y, 110);
      g.addColorStop(0, 'rgba(255,150,50,0.35)'); g.addColorStop(1, 'rgba(255,150,50,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, 110, 0, 6.283); ctx.fill();
    }
  }

  // ---- sandstorm veil ----
  if (st.storm.active) {
    ctx.fillStyle = 'rgba(216,164,92,0.28)'; ctx.fillRect(camX - 20, camY - 20, W + 40, H + 40);
    ctx.fillStyle = 'rgba(120,80,30,0.9)'; ctx.font = 'bold 26px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('— SANDSTORM —', p.x, camY + 110);
    ctx.textAlign = 'left';
  }
  ctx.restore();

  // ---- vignette ----
  const vg = ctx.createRadialGradient(640, 360, 260, 640, 360, 720);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(20,10,4,0.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

  drawHud(ctx, st, PAL, null);
}

function drawCactus(ctx, n, tick) {
  const sway = Math.sin(tick * 0.02 + n.wob) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(n.x + 4, n.y + 12, 16, 5, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#2f7d3a';
  ctx.fillRect(n.x - 5 + sway, n.y - 26, 10, 38);
  ctx.fillRect(n.x - 16 + sway, n.y - 16, 8, 14);
  ctx.fillRect(n.x + 8 + sway, n.y - 20, 8, 18);
  ctx.fillStyle = '#4caf5e';
  ctx.fillRect(n.x - 5 + sway, n.y - 26, 4, 38);
  // fruit dots
  ctx.fillStyle = '#ff5a7a';
  ctx.beginPath(); ctx.arc(n.x + sway, n.y - 28, 3, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(n.x - 14 + sway, n.y - 18, 2.4, 0, 6.283); ctx.fill();
  if (n.amount > 0) {
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('×' + n.amount, n.x, n.y - 34); ctx.textAlign = 'left';
  }
}

function drawScrap(ctx, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(n.x + 3, n.y + 8, 15, 4, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#8d9aa5';
  ctx.beginPath(); ctx.moveTo(n.x - 14, n.y + 6); ctx.lineTo(n.x - 4, n.y - 12); ctx.lineTo(n.x + 12, n.y - 8); ctx.lineTo(n.x + 14, n.y + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b9c4cc';
  ctx.beginPath(); ctx.moveTo(n.x - 4, n.y - 12); ctx.lineTo(n.x + 4, n.y - 16); ctx.lineTo(n.x + 12, n.y - 8); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#5d6d7e'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(n.x - 8, n.y - 2); ctx.lineTo(n.x + 6, n.y - 4); ctx.stroke();
}

function drawRock(ctx, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(n.x + 3, n.y + 7, 14, 4, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#7a6a58';
  ctx.beginPath(); ctx.moveTo(n.x - 13, n.y + 6); ctx.lineTo(n.x - 6, n.y - 10); ctx.lineTo(n.x + 8, n.y - 12); ctx.lineTo(n.x + 14, n.y + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#97836e';
  ctx.beginPath(); ctx.moveTo(n.x - 6, n.y - 10); ctx.lineTo(n.x + 2, n.y - 14); ctx.lineTo(n.x + 8, n.y - 12); ctx.closePath(); ctx.fill();
}

function drawFire(ctx, b, st) {
  const flick = Math.sin(st.tick * 0.25) * 3 + Math.sin(st.tick * 0.11) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 10, 20, 6, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#6e6e6e';
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * 6.283;
    ctx.beginPath(); ctx.arc(b.x + Math.cos(a) * 15, b.y + Math.sin(a) * 9, 5, 0, 6.283); ctx.fill();
  }
  ctx.fillStyle = '#ff7b24';
  ctx.beginPath(); ctx.moveTo(b.x - 9, b.y + 6); ctx.quadraticCurveTo(b.x - 12, b.y - 14 + flick, b.x, b.y - 22 + flick); ctx.quadraticCurveTo(b.x + 12, b.y - 14 + flick, b.x + 9, b.y + 6); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.beginPath(); ctx.moveTo(b.x - 5, b.y + 6); ctx.quadraticCurveTo(b.x - 6, b.y - 8 + flick, b.x, b.y - 13 + flick); ctx.quadraticCurveTo(b.x + 6, b.y - 8 + flick, b.x + 5, b.y + 6); ctx.closePath(); ctx.fill();
}

function drawStill(ctx, b, night) {
  const built = b.built !== false;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 10, 22, 6, 0, 0, 6.283); ctx.fill();
  if (!built) {
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([5, 4]);
    ctx.strokeRect(b.x - 20, b.y - 26, 40, 36); ctx.setLineDash([]);
    ctx.fillStyle = '#c98a3d'; ctx.fillRect(b.x - 20, b.y - 26, 40, Math.round(36 * (b.progress || 0)));
    ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
    ctx.fillText('BUILDING ' + Math.round((b.progress || 0) * 100) + '%', b.x, b.y - 32); ctx.textAlign = 'left';
    return;
  }
  // basin
  ctx.fillStyle = '#8d9aa5'; ctx.fillRect(b.x - 20, b.y - 2, 40, 12);
  ctx.fillStyle = '#2e86c1'; ctx.fillRect(b.x - 17, b.y - 1, 34, 6);
  // glass dome
  ctx.fillStyle = 'rgba(180,220,255,0.55)';
  ctx.beginPath(); ctx.arc(b.x, b.y - 4, 17, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#dfe9ef'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(b.x, b.y - 4, 17, Math.PI, 0); ctx.stroke();
  // drip
  if (!night && (b.charge || 0) > 8) {
    ctx.fillStyle = '#7ec8f0'; ctx.beginPath(); ctx.arc(b.x + 6, b.y - 14, 2.5, 0, 6.283); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('SUN-STILL', b.x, b.y - 30); ctx.textAlign = 'left';
}

function drawWall(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 10, 22, 5, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#a9803e';
  ctx.fillRect(b.x - 22, b.y - 8, 44, 12);
  ctx.fillRect(b.x - 18, b.y - 18, 36, 11);
  ctx.fillStyle = '#c49a52';
  ctx.fillRect(b.x - 22, b.y - 8, 44, 4);
  ctx.fillRect(b.x - 18, b.y - 18, 36, 4);
  ctx.strokeStyle = '#6e4f1e'; ctx.lineWidth = 1;
  ctx.strokeRect(b.x - 22, b.y - 8, 44, 12);
  if (b.hp < 80) {
    ctx.fillStyle = '#7d1f16'; ctx.fillRect(b.x - 22, b.y - 24, 44, 4);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(b.x - 22, b.y - 24, 44 * (b.hp / 80), 4);
  }
}

function drawTrap(ctx, b) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(b.x + 3, b.y + 6, 16, 4, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = '#5d6d7e'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(b.x - 14, b.y - 8); ctx.lineTo(b.x - 2, b.y + 2); ctx.moveTo(b.x + 14, b.y - 8); ctx.lineTo(b.x + 2, b.y + 2); ctx.stroke();
  ctx.fillStyle = '#c0392b';
  ctx.beginPath(); ctx.arc(b.x, b.y, 4, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#ff5a7a'; ctx.beginPath(); ctx.arc(b.x, b.y - 6, 2.5, 0, 6.283); ctx.fill();
}

function drawStalker(ctx, e, tick) {
  const bob = Math.sin(e.phase) * 2;
  const lunge = e.lunging > 0 ? 6 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(e.x + 3, e.y + 12, 15, 5, 0, 0, 6.283); ctx.fill();
  // lanky body
  ctx.fillStyle = e.hit > 0 ? '#8a2f26' : '#3a2a22';
  ctx.beginPath(); ctx.ellipse(e.x, e.y - 6 + bob, 9, 18, 0.15, 0, 6.283); ctx.fill();
  // head + hood
  ctx.fillStyle = '#2a1e18';
  ctx.beginPath(); ctx.arc(e.x, e.y - 26 + bob, 8, 0, 6.283); ctx.fill();
  // glowing eyes
  ctx.fillStyle = '#ffdf3e';
  ctx.beginPath(); ctx.arc(e.x - 3, e.y - 27 + bob, 1.8, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(e.x + 3, e.y - 27 + bob, 1.8, 0, 6.283); ctx.fill();
  // claws
  ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(e.x - 8, e.y - 8 + bob); ctx.lineTo(e.x - 18 - lunge, e.y + 2 + bob); ctx.moveTo(e.x + 8, e.y - 8 + bob); ctx.lineTo(e.x + 18 + lunge, e.y + 2 + bob); ctx.stroke();
  // hp bar
  if (e.hp < 50) {
    ctx.fillStyle = '#3a0d08'; ctx.fillRect(e.x - 14, e.y - 42, 28, 4);
    ctx.fillStyle = '#e74c3c'; ctx.fillRect(e.x - 14, e.y - 42, 28 * (e.hp / 50), 4);
  }
  ctx.fillStyle = '#ffd9a0'; ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('SAND-STALKER', e.x, e.y - 48); ctx.textAlign = 'left';
}

function drawPlayer(ctx, p, tick) {
  const bob = p.moving ? Math.sin(tick * 0.3) * 2 : Math.sin(tick * 0.05) * 1;
  if (p.hurt > 0) { ctx.globalAlpha = 0.6 + 0.4 * Math.sin(tick * 0.8); }
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(p.x + 3, p.y + 13, 14, 5, 0, 0, 6.283); ctx.fill();
  // legs
  ctx.fillStyle = '#4a3520';
  ctx.fillRect(p.x - 8, p.y + 4 + bob * 0.4, 6, 10);
  ctx.fillRect(p.x + 2, p.y + 4 - bob * 0.4, 6, 10);
  // body (duster coat)
  ctx.fillStyle = '#8a6a3b';
  ctx.beginPath(); ctx.moveTo(p.x - 11, p.y + 8); ctx.lineTo(p.x - 9, p.y - 10 + bob); ctx.lineTo(p.x + 9, p.y - 10 + bob); ctx.lineTo(p.x + 11, p.y + 8); ctx.closePath(); ctx.fill();
  // backpack
  ctx.fillStyle = '#5d4630'; ctx.fillRect(p.x - 13, p.y - 8 + bob, 5, 12);
  // head + wide hat
  ctx.fillStyle = '#e8b98a';
  ctx.beginPath(); ctx.arc(p.x, p.y - 16 + bob, 7, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#6e4f1e';
  ctx.beginPath(); ctx.ellipse(p.x, p.y - 20 + bob, 14, 4.5, 0, 0, 6.283); ctx.fill();
  ctx.fillRect(p.x - 6, p.y - 28 + bob, 12, 8);
  // tool swing
  if (p.swing > 0) {
    const a = -0.9 + (0.35 - p.swing) * 6;
    ctx.strokeStyle = '#d8c9a8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(p.x + p.face * 8, p.y - 6 + bob);
    ctx.lineTo(p.x + p.face * 8 + Math.cos(a) * 26, p.y - 6 + bob + Math.sin(a) * 26); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,220,120,0.7)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(p.x + p.face * 10, p.y - 6 + bob, 26, a - 0.5, a + 0.5); ctx.stroke();
  } else {
    ctx.strokeStyle = '#8d9aa5'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(p.x + p.face * 8, p.y - 6 + bob); ctx.lineTo(p.x + p.face * 20, p.y + 4 + bob); ctx.stroke();
  }
  // gather progress ring
  if (p.gatherT > 0) {
    ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y - 16 + bob, 20, -1.57, -1.57 + (p.gatherT / 0.9) * 6.283); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#fff'; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('YOU — MASEIAH', p.x, p.y - 38); ctx.textAlign = 'left';
}
