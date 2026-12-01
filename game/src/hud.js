// hud.js — HUD drawing shared by the Dustbowl variants (same art language,
// palette passed in so each camera variant keeps one visual identity).

export function drawHud(ctx, st, pal, scene) {
  const W = 1280, H = 720;
  const p = st.player;
  ctx.save();
  ctx.textBaseline = 'alphabetic';

  // ---- top-left: vitals panel ----
  ctx.fillStyle = pal.panel;
  ctx.globalAlpha = 0.92;
  roundRect(ctx, 16, 14, 300, 108, 10); ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = pal.panelEdge; ctx.lineWidth = 2; roundRect(ctx, 16, 14, 300, 108, 10); ctx.stroke();
  ctx.fillStyle = pal.ink; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('DUSTBOWL OUTPOST', 30, 40);
  bar(ctx, 30, 50, 240, 16, p.hp / 100, '#c0392b', '#7d1f16', 'HEALTH ' + Math.round(p.hp));
  bar(ctx, 30, 72, 240, 12, p.hunger / 100, '#e67e22', '#7a3c08', 'HUNGER ' + Math.round(p.hunger));
  bar(ctx, 30, 90, 240, 12, p.thirst / 100, '#2e86c1', '#123a5c', 'THIRST ' + Math.round(p.thirst));

  // ---- top-centre: day + sun/moon dial ----
  ctx.fillStyle = pal.panel; ctx.globalAlpha = 0.92;
  roundRect(ctx, W / 2 - 130, 14, 260, 52, 10); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = pal.panelEdge; ctx.lineWidth = 2; roundRect(ctx, W / 2 - 130, 14, 260, 52, 10); ctx.stroke();
  ctx.fillStyle = pal.ink; ctx.font = 'bold 22px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('DAY ' + st.day + '  ·  ' + dayPhaseName(st.timeOfDay), W / 2, 40);
  // dial arc
  ctx.strokeStyle = pal.ink; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(W / 2, 56, 7, Math.PI, 0); ctx.stroke();
  const ang = Math.PI + st.timeOfDay * Math.PI;
  const dx = W / 2 + Math.cos(ang) * 7, dy = 56 + Math.sin(ang) * 7;
  ctx.fillStyle = isNightT(st.timeOfDay) ? '#f4d03f' : '#f39c12';
  ctx.beginPath(); ctx.arc(dx, dy, 5, 0, 6.283); ctx.fill();
  ctx.textAlign = 'left';

  // ---- top-right: objective / storm warning ----
  const warn = st.storm.active ? '⚠ SANDSTORM — STAY NEAR FIRE' : 'Survive 4 days · build the outpost';
  ctx.fillStyle = st.storm.active ? '#7d2a12' : pal.panel; ctx.globalAlpha = 0.92;
  roundRect(ctx, W - 366, 14, 350, 52, 10); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = st.storm.active ? '#e67e22' : pal.panelEdge; ctx.lineWidth = 2;
  roundRect(ctx, W - 366, 14, 350, 52, 10); ctx.stroke();
  ctx.fillStyle = st.storm.active ? '#ffd9a0' : pal.ink; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(warn, W - 191, 47);
  ctx.textAlign = 'left';

  // ---- event ticker ----
  ctx.fillStyle = pal.panel; ctx.globalAlpha = 0.85;
  roundRect(ctx, 16, 130, 560, 30, 8); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = pal.ink; ctx.font = 'italic 15px Georgia, serif';
  ctx.fillText(st.event, 28, 150);

  // ---- bottom-left: inventory ----
  ctx.fillStyle = pal.panel; ctx.globalAlpha = 0.92;
  roundRect(ctx, 16, H - 78, 330, 62, 10); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = pal.panelEdge; ctx.lineWidth = 2; roundRect(ctx, 16, H - 78, 330, 62, 10); ctx.stroke();
  invSlot(ctx, 30, H - 66, '#2e8b57', '🌵', 'CACTUS', st.inv.cactus, pal);
  invSlot(ctx, 138, H - 66, '#7f8c8d', '⚙', 'SCRAP', st.inv.scrap, pal);
  invSlot(ctx, 246, H - 66, '#2e86c1', '💧', 'WATER', st.inv.water, pal);

  // ---- bottom-centre: context prompt ----
  const prompt = contextPrompt(st);
  ctx.fillStyle = pal.panel; ctx.globalAlpha = 0.92;
  const pw = ctx.measureText(prompt).width + 36;
  roundRect(ctx, W / 2 - pw / 2, H - 78, pw, 40, 10); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = pal.panelEdge; ctx.lineWidth = 2; roundRect(ctx, W / 2 - pw / 2, H - 78, pw, 40, 10); ctx.stroke();
  ctx.fillStyle = pal.ink; ctx.font = 'bold 16px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(prompt, W / 2, H - 52);
  ctx.textAlign = 'left';

  // ---- bottom-right: controls ----
  ctx.fillStyle = pal.panel; ctx.globalAlpha = 0.85;
  roundRect(ctx, W - 296, H - 78, 280, 62, 10); ctx.fill(); ctx.globalAlpha = 1;
  ctx.fillStyle = pal.ink; ctx.font = '15px Georgia, serif';
  ctx.fillText('WASD move · E gather · SPACE strike', W - 282, H - 54);
  ctx.fillText('Q craft · 1/2/3 build · F eat · R drink', W - 282, H - 34);

  // ---- craft menu ----
  if (st.craftOpen) drawCraftMenu(ctx, st, pal);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, fill, dark, label) {
  ctx.fillStyle = dark; roundRect(ctx, x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) { ctx.fillStyle = fill; roundRect(ctx, x, y, Math.max(h, w * frac), h, h / 2); ctx.fill(); }
  ctx.fillStyle = '#fff'; ctx.font = 'bold 10px Georgia, serif';
  ctx.fillText(label, x + 6, y + h - 3);
}

function invSlot(ctx, x, y, col, icon, name, n, pal) {
  ctx.fillStyle = col; roundRect(ctx, x, y, 34, 34, 6); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.font = '18px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(icon, x + 17, y + 24); ctx.textAlign = 'left';
  ctx.fillStyle = pal.ink; ctx.font = 'bold 13px Georgia, serif';
  ctx.fillText(name, x + 40, y + 15);
  ctx.font = 'bold 18px Georgia, serif';
  ctx.fillText('×' + n, x + 40, y + 33);
}

function dayPhaseName(t) {
  if (t < 0.06) return 'DAWN';
  if (t < 0.3) return 'MORNING';
  if (t < 0.48) return 'AFTERNOON';
  if (t < 0.55) return 'DUSK';
  if (t < 0.8) return 'NIGHT';
  if (t < 0.97) return 'DEEP NIGHT';
  return 'DAWN';
}
function isNightT(t) { return t >= 0.52 && t < 0.97; }

function contextPrompt(st) {
  if (st.craftOpen) return 'Q close · 1 Sun-Still · 2 Sand-Wall · 3 Scrap-Trap';
  const p = st.player;
  let near = null, nd = 1e9;
  for (const n of st.nodes) { const d = Math.hypot(p.x - n.x, p.y - n.y); if (d < nd) { nd = d; near = n; } }
  if (near && nd < 52) return 'E — Harvest ' + (near.kind === 'cactus' ? 'cactus flesh' : near.kind === 'scrap' ? 'scrap metal' : 'stone');
  if (st.enemies.length > 0) return 'SPACE — Strike the sand-stalker!';
  return 'Q — Craft · F eat cactus · R drink water';
}

function drawCraftMenu(ctx, st, pal) {
  const recipes = [
    { key: '1', name: 'Sun-Still', cost: '2 scrap + 2 cactus', desc: 'Drips +1 water in daylight' },
    { key: '2', name: 'Sand-Wall', cost: '3 scrap', desc: 'Blocks stalkers · 80 hp' },
    { key: '3', name: 'Scrap-Trap', cost: '2 scrap + 1 cactus', desc: 'Snaps a stalker · -40 dmg' },
  ];
  const x = 1280 - 400, y = 180, w = 384, h = 232;
  ctx.fillStyle = pal.panel; ctx.globalAlpha = 0.95;
  roundRect(ctx, x, y, w, h, 12); ctx.fill(); ctx.globalAlpha = 1;
  ctx.strokeStyle = '#e67e22'; ctx.lineWidth = 3; roundRect(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.fillStyle = pal.ink; ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('CRAFT — OUTPOST WORKBENCH', x + 14, y + 34);
  ctx.font = 'italic 14px Georgia, serif';
  ctx.fillText('Scrap is precious: a still OR a wall, never both.', x + 18, y + 56);
  recipes.forEach((r, i) => {
    const ry = y + 72 + i * 42;
    if (st.craftSel === i) { ctx.fillStyle = 'rgba(230,126,34,0.25)'; roundRect(ctx, x + 10, ry - 4, w - 20, 36, 8); ctx.fill(); }
    ctx.fillStyle = pal.ink; ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText('[' + r.key + '] ' + r.name + '  —  ' + r.cost, x + 18, ry + 18);
    ctx.font = '14px Georgia, serif'; ctx.fillStyle = pal.muted;
    ctx.fillText(r.desc, x + 18, ry + 36);
  });
  ctx.fillStyle = pal.ink; ctx.font = 'bold 14px Georgia, serif';
  ctx.fillText('You carry: ' + st.inv.cactus + ' cactus · ' + st.inv.scrap + ' scrap · ' + st.inv.water + ' water', x + 18, y + h - 12);
}
