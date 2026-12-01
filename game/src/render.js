// GLOAMMIRE render.js — canvas 2D top-down drawing, all original code
// Readability polish: big bright hero with YOU label, full-body crocodiles
// with name + HP bar, capped night darkness with wide light pools,
// large contextual action prompt, winding reed-lined water edges.
function drawScene(ctx, s) {
  const dl = daylight(s), night = isNight(s);
  // muddy ground
  const g = ctx.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, '#4a5d3a'); g.addColorStop(1, '#3a4a30');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 1280, 720);
  // mud patches
  ctx.fillStyle = 'rgba(90,70,45,0.35)';
  for (let i = 0; i < 12; i++) { const x = (i * 173) % 1280, y = (i * 251) % 720; ctx.beginPath(); ctx.ellipse(x, y, 60, 22, i, 0, 6.29); ctx.fill(); }
  // water channels (murky teal) with winding banks: scalloped ground bites
  // along each edge so the river reads as a natural creek, not a ruler band
  for (const c of s.channels) {
    const wg = ctx.createLinearGradient(c.x, c.y, c.x + c.w, c.y + c.h);
    wg.addColorStop(0, '#1d4e4a'); wg.addColorStop(1, '#27665e');
    ctx.fillStyle = wg; ctx.fillRect(c.x, c.y, c.w, c.h);
    ctx.strokeStyle = 'rgba(160,220,200,0.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) { const yy = c.y + ((s.t * 12 + i * 37) % Math.max(40, c.h)); ctx.beginPath(); ctx.moveTo(c.x + 8, yy); ctx.lineTo(c.x + c.w - 8, yy + 4); ctx.stroke(); }
    // winding banks
    ctx.fillStyle = '#43582f';
    const horiz = c.w >= c.h;
    const len = horiz ? c.w : c.h;
    for (let d = 14; d < len; d += 34) {
      const wob = Math.sin(d * 0.045 + c.x * 0.01 + c.y * 0.013) * 7;
      const r = 9 + ((d * 7) % 8);
      for (const side of [-1, 1]) {
        const bx = horiz ? c.x + d : c.x + (side < 0 ? 0 : c.w) + wob * 0.4;
        const by = horiz ? c.y + (side < 0 ? 0 : c.h) + wob * 0.4 : c.y + d;
        ctx.beginPath(); ctx.ellipse(bx, by, horiz ? r + 5 : r, horiz ? r : r + 5, 0, 0, 6.29); ctx.fill();
      }
    }
    // reed clumps hugging the banks
    ctx.strokeStyle = '#86ab57'; ctx.lineWidth = 3; ctx.lineCap = 'round';
    for (let d = 30; d < len; d += 58) {
      const wob = Math.sin(d * 0.045 + c.x * 0.01) * 7;
      for (const side of [-1, 1]) {
        const rx = horiz ? c.x + d : c.x + (side < 0 ? 3 : c.w - 3);
        const ry = horiz ? c.y + (side < 0 ? 3 : c.h - 3) : c.y + d + wob * 0.3;
        for (let a = -1; a <= 1; a++) { ctx.beginPath(); ctx.moveTo(rx + a * 4, ry); ctx.quadraticCurveTo(rx + a * 5, ry - 9, rx + a * 6, ry - 17); ctx.stroke(); }
        ctx.fillStyle = '#b08d4f'; ctx.fillRect(rx - 2, ry - 21, 4, 7);
      }
    }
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
  // crocodiles — FULL BODY at the surface: tail, ridged back, legs,
  // long jaw with teeth. The first crocodile carries a name plate + HP bar.
  s.crocs.forEach((cr, ci) => {
    const dir = cr.x <= s.player.x ? 1 : -1; // head turns toward the player
    ctx.save(); ctx.translate(cr.x, cr.y); ctx.scale(dir, 1);
    // wake ripple
    ctx.strokeStyle = 'rgba(190,240,220,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 6, 86, 22, 0, 0, 6.29); ctx.stroke();
    // tail sweeping behind
    ctx.fillStyle = '#2c4630';
    ctx.beginPath(); ctx.moveTo(-52, -8); ctx.quadraticCurveTo(-92, -16 + Math.sin(s.t * 2 + cr.ph) * 5, -112, -2); ctx.quadraticCurveTo(-92, 8, -52, 9); ctx.closePath(); ctx.fill();
    // legs
    ctx.fillStyle = '#243d29';
    for (const lx of [-34, 30]) for (const ly of [-16, 16]) { ctx.beginPath(); ctx.ellipse(lx, ly, 11, 6, lx < 0 ? 0.5 : -0.5, 0, 6.29); ctx.fill(); }
    // body
    ctx.fillStyle = '#2f4d33'; ctx.beginPath(); ctx.ellipse(0, 0, 62, 21, 0, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#3a5c40'; ctx.beginPath(); ctx.ellipse(-4, -5, 52, 13, 0, 0, 6.29); ctx.fill();
    // back ridges
    ctx.fillStyle = '#527a58'; for (let i = -4; i <= 3; i++) { ctx.beginPath(); ctx.arc(i * 11 - 2, -14, 4.6, 0, 6.29); ctx.fill(); }
    // head + long jaw, mouth open when biting/stalking
    const open = cr.state === 'bite' ? 9 : (cr.state === 'stalk' || cr.state === 'ashore') ? 4 : 1.5;
    ctx.fillStyle = '#2f4d33'; ctx.beginPath(); ctx.ellipse(58, -3, 26, 10, 0, 0, 6.29); ctx.fill(); // skull
    ctx.beginPath(); ctx.moveTo(44, -2); ctx.lineTo(96, -1 - open * 0.4); ctx.lineTo(97, 3); ctx.lineTo(46, 5); ctx.closePath(); ctx.fill(); // upper jaw
    ctx.fillStyle = '#27402b'; ctx.beginPath(); ctx.moveTo(46, 5); ctx.lineTo(94, 4 + open); ctx.lineTo(95, 9 + open); ctx.lineTo(48, 10); ctx.closePath(); ctx.fill(); // lower jaw
    ctx.fillStyle = '#e8e4d8'; // teeth rows
    for (let i = 0; i < 6; i++) { ctx.fillRect(52 + i * 7, 3, 3.4, 4.6); ctx.fillRect(54 + i * 7, 4 + open - 3.4, 3.2, 3.8); }
    // eyes — big, glowing
    ctx.fillStyle = '#ffd23c'; ctx.shadowColor = '#ffd23c'; ctx.shadowBlur = night ? 16 : 7;
    ctx.beginPath(); ctx.arc(50, -10, 4.4, 0, 6.29); ctx.arc(64, -11, 4.4, 0, 6.29); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#1a1405';
    ctx.beginPath(); ctx.arc(50, -10, 1.9, 0, 6.29); ctx.arc(64, -11, 1.9, 0, 6.29); ctx.fill();
    ctx.restore();
    if (ci === 0) { // name plate + HP bar on the headline threat
      const hp = Math.max(4, Math.min(100, cr.hp == null ? 100 : cr.hp));
      ctx.font = 'bold 17px Verdana, sans-serif'; ctx.textAlign = 'center';
      const tw = ctx.measureText('MIRE CROCODILE').width;
      ctx.fillStyle = 'rgba(8,18,12,0.82)'; ctx.fillRect(cr.x - tw / 2 - 10, cr.y - 74, tw + 20, 26);
      ctx.strokeStyle = '#d8452c'; ctx.lineWidth = 2; ctx.strokeRect(cr.x - tw / 2 - 10, cr.y - 74, tw + 20, 26);
      ctx.fillStyle = '#ffb59d'; ctx.fillText('MIRE CROCODILE', cr.x, cr.y - 55);
      ctx.fillStyle = '#26332a'; ctx.fillRect(cr.x - 55, cr.y - 44, 110, 10);
      ctx.fillStyle = hp > 50 ? '#7ec84f' : '#e0483c'; ctx.fillRect(cr.x - 55, cr.y - 44, 110 * hp / 100, 10);
      ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(cr.x - 55, cr.y - 44, 110, 10);
      ctx.textAlign = 'left';
    }
    if (cr.state === 'bite') { // visible strike: impact starburst + damage text
      ctx.strokeStyle = 'rgba(255,235,160,0.95)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = 0; i < 8; i++) { const a = i * 0.785 + 0.4; ctx.beginPath(); ctx.moveTo(s.player.x + Math.cos(a) * 20, s.player.y + Math.sin(a) * 16); ctx.lineTo(s.player.x + Math.cos(a) * 40, s.player.y + Math.sin(a) * 32); ctx.stroke(); }
      ctx.font = 'bold 30px Verdana, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(60,0,0,0.85)';
      const dy = s.player.y - 104 + Math.sin(s.t * 6) * 3;
      ctx.strokeText('-14  CROC BITE!', s.player.x, dy); ctx.fillStyle = '#ff5a3c'; ctx.fillText('-14  CROC BITE!', s.player.x, dy);
      ctx.textAlign = 'left';
    }
  });
  // player — swamp survivor, ~60% larger, bright yellow/orange kit,
  // pale outline, glowing ring at the feet and a big YOU label
  const p = s.player;
  if (s.inWater(p.x, p.y)) { ctx.strokeStyle = 'rgba(200,240,225,0.5)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 13, 32 + Math.sin(p.wade) * 4, 9, 0, 0, 6.29); ctx.stroke(); }
  // highlight ring at the feet
  ctx.fillStyle = 'rgba(255,220,90,0.20)'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 34, 12, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.ellipse(p.x, p.y + 16, 34 + Math.sin(s.t * 4) * 2, 12, 0, 0, 6.29); ctx.stroke();
  // body (bright yellow jacket, orange vest) with light outline
  ctx.lineWidth = 3; ctx.strokeStyle = '#fff3c4';
  ctx.fillStyle = '#f7c948'; ctx.beginPath(); ctx.ellipse(p.x, p.y + 6, 18, 21, 0, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#f0761e'; ctx.fillRect(p.x - 8, p.y - 4, 16, 20);
  ctx.fillStyle = '#d9a066'; ctx.beginPath(); ctx.arc(p.x, p.y - 19, 13, 0, 6.29); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#e03c1e'; ctx.beginPath(); ctx.ellipse(p.x, p.y - 30, 18, 6.5, 0, 0, 6.29); ctx.fill(); ctx.stroke();
  if (s.built.torch) {
    ctx.strokeStyle = '#7a5a30'; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(p.x + p.face * 19, p.y); ctx.lineTo(p.x + p.face * 28, p.y - 25); ctx.stroke();
    const fl = ctx.createRadialGradient(p.x + p.face * 28, p.y - 31, 2, p.x + p.face * 28, p.y - 31, 90);
    fl.addColorStop(0, 'rgba(255,190,80,0.30)'); fl.addColorStop(1, 'rgba(255,150,40,0)');
    ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(p.x + p.face * 28, p.y - 31, 72, 0, 6.29); ctx.fill();
    ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.arc(p.x + p.face * 28, p.y - 31, 8 + Math.sin(s.t * 11) * 2, 0, 6.29); ctx.fill();
  }
  // YOU label — findable in under two seconds
  ctx.font = 'bold 24px Verdana, sans-serif'; ctx.textAlign = 'center';
  const yw = ctx.measureText('YOU').width;
  ctx.fillStyle = 'rgba(20,16,0,0.85)'; ctx.fillRect(p.x - yw / 2 - 12, p.y - 78, yw + 24, 34);
  ctx.strokeStyle = '#ffe45e'; ctx.lineWidth = 2.5; ctx.strokeRect(p.x - yw / 2 - 12, p.y - 78, yw + 24, 34);
  ctx.fillStyle = '#ffe45e'; ctx.fillText('YOU', p.x, p.y - 53);
  ctx.beginPath(); ctx.moveTo(p.x - 8, p.y - 44); ctx.lineTo(p.x + 8, p.y - 44); ctx.lineTo(p.x, p.y - 34); ctx.closePath(); ctx.fill();
  ctx.textAlign = 'left';
  if (p.hurtFlash > 0) { ctx.fillStyle = 'rgba(200,30,20,' + (p.hurtFlash * 0.55) + ')'; ctx.fillRect(0, 0, 1280, 720); }
  // poison fog patches (thicker at night)
  const fogA = night ? 0.30 : 0.13;
  for (const f of s.fogPatches) {
    const fx = f.x + Math.sin(s.t * 0.07 + f.ph) * 30, fy = f.y + Math.cos(s.t * 0.05 + f.ph) * 16;
    const fg = ctx.createRadialGradient(fx, fy, 10, fx, fy, f.r);
    fg.addColorStop(0, 'rgba(150,180,140,' + fogA + ')'); fg.addColorStop(1, 'rgba(150,180,140,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(fx, fy, f.r, 0, 6.29); ctx.fill();
  }
  // night darkness — capped at ~0.45 so silhouettes stay readable
  if (dl < 0.85) {
    const dark = Math.min(0.45, (0.85 - dl) * 0.60);
    ctx.fillStyle = 'rgba(4,10,14,' + dark + ')'; ctx.fillRect(0, 0, 1280, 720);
    if (night || dl < 0.6) { // wide light pools punched back through the dark
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const pool = (x, y, r, a) => { const lg = ctx.createRadialGradient(x, y, 4, x, y, r); lg.addColorStop(0, 'rgba(255,176,66,' + a + ')'); lg.addColorStop(1, 'rgba(255,150,40,0)'); ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.29); ctx.fill(); };
      if (s.built.torch) pool(p.x + p.face * 28, p.y - 31, 150, 0.34);
      if (s.built.hut) pool(s.hutSpot.x, s.hutSpot.y - 8, 165, 0.30);
      ctx.restore();
      // re-stamp hero + first croc eyes over the gloom so they never vanish
      ctx.fillStyle = '#ffd23c'; ctx.shadowColor = '#ffd23c'; ctx.shadowBlur = 16;
      const c0 = s.crocs[0];
      if (c0) { const dir0 = c0.x <= p.x ? 1 : -1; ctx.beginPath(); ctx.arc(c0.x + dir0 * 50, c0.y - 10, 4.4, 0, 6.29); ctx.arc(c0.x + dir0 * 64, c0.y - 11, 4.4, 0, 6.29); ctx.fill();
        ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(170,225,175,0.55)'; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.ellipse(c0.x, c0.y, 62, 21, 0, 0, 6.29); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(c0.x + dir0 * 58, c0.y - 3, 26, 10, 0, 0, 6.29); ctx.stroke(); }
      ctx.shadowBlur = 0;
    }
  }
  // gather hint ring
  const n = nearestNode(s, 46);
  if (n) { ctx.strokeStyle = 'rgba(255,230,150,0.8)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(n.x, n.y, 26 + Math.sin(s.t * 4) * 3, 0, 6.29); ctx.stroke(); }
  // large contextual action prompt, centre-bottom
  let prompt = '';
  if (s.sceneName === 'cover') prompt = 'E — Gather mangrove root';
  else if (s.sceneName === 'threat') prompt = 'SPACE — Strike!';
  else if (s.sceneName === 'night') prompt = 'F — Eat crab · Stay in the torchlight';
  else if (s.sceneName === 'craft') prompt = '1–6 — Craft at the stilt hut';
  else if (s.crocs.some(c => c.state === 'bite')) prompt = 'SPACE — Strike!';
  else if (s.craftOpen) prompt = '1–6 — Craft at the stilt hut';
  else if (n) prompt = 'E — Gather ' + (n.kind === 'root' ? 'mangrove root' : n.kind);
  if (prompt) {
    ctx.font = 'bold 27px Verdana, sans-serif'; ctx.textAlign = 'center';
    const pw = ctx.measureText(prompt).width;
    ctx.fillStyle = 'rgba(8,20,14,0.88)'; ctx.fillRect(640 - pw / 2 - 22, 522, pw + 44, 48);
    ctx.strokeStyle = '#ffd98a'; ctx.lineWidth = 3; ctx.strokeRect(640 - pw / 2 - 22, 522, pw + 44, 48);
    ctx.fillStyle = '#ffe9b0'; ctx.fillText(prompt, 640, 556);
    ctx.textAlign = 'left';
  }
}
