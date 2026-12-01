// GLOAMMIRE render.js — canvas 2D top-down drawing, all original code
function drawScene(ctx, s) {
  const dl = daylight(s), night = isNight(s);
  // muddy ground
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#4a5d3a'); g.addColorStop(1, '#3a4a30');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  // mud patches
  ctx.fillStyle = 'rgba(90,70,45,0.35)';
  for (let i = 0; i < 12; i++) { const x = (i * 173) % 1280, y = (i * 251) % 720; ctx.beginPath(); ctx.ellipse(x, y, 60, 22, i, 0, 6.29); ctx.fill(); }
  // water channels (murky teal)
  for (const c of s.channels) {
    const wg = ctx.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h);
    wg.addColorStop(0, '#1d4e4a'); wg.addColorStop(1, '#27665e');
    ctx.fillStyle = wg; ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = 'rgba(160,220,200,0.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const yy = c.y + ((s.t * 12 + i * 37) % Math.max(40, c.h)); ctx.beginPath(); ctx.moveTo(c.x + 8, yy); ctx.lineTo(c.x + c.w - 8, yy + 4); ctx.stroke(); }
  }
  // resource nodes
  for (const n of s.nodes) {
    if (n.amt <= 0) continue;
    if (n.kind === 'root') {
      ctx.strokeStyle = '#5d4630'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      for (let a = 0; a < 4; a++) { const ang = a * 1.7 + n.sway * 0.1; ctx.beginPath(); ctx.moveTo(n.x, n.y + 8); ctx.quadraticCurveTo(n.x + Math.cos(ang) * 16, n.y + 18, n.x + Math.cos(ang) * 24, n.y + 26); ctx.stroke(); }
      ctx.fillStyle = '#3f6034'; ctx.beginPath(); ctx.ellipse(n.x, n.y - 6, 17, 12, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#548047'; ctx.beginPath(); ctx.ellipse(n.x - 6, n.y - 12, 10, 7, -0.4, 0, 6.29); ctx.fill();
    } else if (n.kind === 'reed') {
      ctx.strokeStyle = '#7a9a4e'; ctx.lineWidth = 3;
      for (let a = -2; a <= 2; a++) { ctx.beginPath(); ctx.moveTo(n.x + a * 4, n.y + 10); ctx.quadraticCurveTo(n.x + a * 5, n.y - 8, n.x + a * 6 + Math.sin(s.t + n.sway) * 2, n.y - 20); ctx.stroke(); }
      ctx.fillStyle = '#a8874f'; ctx.fillRect(n.x - 2, n.y - 24, 4, 8);
    } else { // peat mound
      ctx.fillStyle = '#2e241a'; ctx.beginPath(); ctx.ellipse(n.x, n.y + 4, 15, 8, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#453322'; ctx.beginPath(); ctx.ellipse(n.x, n.y, 10, 6, 0, 0, 6.29); ctx.fill();
    }
  }
  // stilt hut
  if (s.built.hut) {
    const hx = s.hutSpot.x, hy = s.hutSpot.y;
    ctx.strokeStyle = '#4c3823'; ctx.lineWidth = 6;
    for (const ox of [-26, 26]) { ctx.beginPath(); ctx.moveTo(hx + ox, hy + 6); ctx.lineTo(hx + ox, hy + 34); ctx.stroke(); }
    ctx.fillStyle = '#6e5133'; ctx.fillRect(hx - 36, hy - 26, 72, 34);
    ctx.fillStyle = '#8a6a42'; ctx.beginPath(); ctx.moveTo(hx - 44, hy - 26); ctx.lineTo(hx, hy - 52); ctx.lineTo(hx + 44, hy - 26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd98a'; ctx.fillRect(hx - 8, hy - 16, 16, 14);
    if (s.built.stove) { ctx.fillStyle = '#ff9a3c'; ctx.beginPath(); ctx.arc(hx + 24, hy + 16, 5 + Math.sin(s.t * 7) * 1.5, 0, 6.29); ctx.fill(); }
    if (s.built.trap) { ctx.strokeStyle = '#9a7c50'; ctx.lineWidth = 3; ctx.strokeRect(hx - 60, hy + 22, 22, 14); ctx.beginPath(); ctx.moveTo(hx - 60, hy + 22); ctx.lineTo(hx - 38, hy + 36); ctx.stroke(); }
  }
  // crabs
  for (const c of s.crabs) { if (!c.alive) continue;
    ctx.fillStyle = '#b0562f'; ctx.beginPath(); ctx.ellipse(c.x, c.y, 8, 6, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = '#8a3f20'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(c.x - 8, c.y); ctx.lineTo(c.x - 13, c.y - 5); ctx.moveTo(c.x + 8, c.y); ctx.lineTo(c.x + 13, c.y - 5); ctx.stroke();
    ctx.fillStyle = '#1a1a1a'; ctx.fillRect(c.x - 4, c.y - 7, 2, 2); ctx.fillRect(c.x + 2, c.y - 7, 2, 2);
  }
  // crocodiles — body in water, glowing yellow eyes
  for (const cr of s.crocs) {
    ctx.fillStyle = '#2c4630';
    ctx.beginPath(); ctx.ellipse(cr.x, cr.y, 30, 11, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(cr.x + 26, cr.y, 13, 8, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3a5c40'; for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(cr.x + i * 9, cr.y - 8, 3.4, 0, 6.29); ctx.fill(); }
    if (cr.state === 'bite') { ctx.fillStyle = '#e8e4d8'; for (let i = 0; i < 4; i++) ctx.fillRect(cr.x + 32 + (i % 2) * 4, cr.y - 5 + i * 3, 3, 3); }
    ctx.fillStyle = '#ffd23c'; ctx.shadowColor = '#ffd23c'; ctx.shadowBlur = night ? 14 : 5;
    ctx.beginPath(); ctx.arc(cr.x + 22, cr.y - 5, 2.6, 0, 6.29); ctx.arc(cr.x + 30, cr.y - 5, 2.6, 0, 6.29); ctx.fill();
    ctx.shadowBlur = 0;
  }
  // player — swamp survivor with reed torch
  const p = s.player;
  if (s.inWater(p.x, p.y)) { ctx.strokeStyle = 'rgba(200,240,225,0.5)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 20 + Math.sin(p.wade) * 3, 6, 0, 0, 6.29); ctx.stroke(); }
  ctx.fillStyle = '#31456b'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 4, 11, 13, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#d9a066'; ctx.beginPath(); ctx.arc(p.x, p.y - 12, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5d7a35'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 19, 11, 4, 0, 0, 6.29); ctx.fill();
  if (s.built.torch) {
    ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x + p.face * 12, p.y); ctx.lineTo(p.x + p.face * 18, p.y - 16); ctx.stroke();
    const fl = ctx.createRadialGradient(p.x + p.face * 18, p.y - 20, 2, p.x + p.face * 18, p.y - 20, 58);
    fl.addColorStop(0, 'rgba(255,190,80,0.28)'); fl.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(p.x + p.face * 18, p.y - 20, 46, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(p.x + p.face * 18, p.y - 20, 5 + Math.sin(s.t * 11) * 1.4, 0, 6.29); ctx.fill();
  }
  if (p.hurtFlash > 0) { ctx.fillStyle = 'rgba(200,30,20,' + (p.hurtFlash * 0.55) + ')'; ctx.fillRect(0, 0, 1280, 720); }
  // poison fog patches (thicker at night)
  const fogA = night ? 0.34 : 0.13;
  for (const f of s.fogPatches) {
    const fx = f.x + Math.sin(s.t * 0.07 + f.ph) * 30, fy = f.y + Math.cos(s.t * 0.05 + f.ph) * 16;
    const fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, f.r);
    fg.addColorStop(0, 'rgba(150,180,140,' + fogA + ')'); fg.addColorStop(1, 'rgba(150,180,140,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, f.r, 0, 6.29); ctx.fill();
  }
  // night darkness
  if (dl < 0.85) {
    ctx.fillStyle = 'rgba(4,10,14,' + ((0.85 - dl) * 0.60) + ')'; ctx.fillRect(0, 0, 1280, 720);
    // (no extra glow overlay: the torch flame itself reads against the dark)
  }
  // gather hint ring
  const n = nearestNode(s, 46);
  if (n) { ctx.strokeStyle = 'rgba(255,230,150,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(n.x, n.y, 26 + Math.sin(s.t * 4) * 3, 0, 6.29); ctx.stroke(); }
}
