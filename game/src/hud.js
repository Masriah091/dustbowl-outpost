// GLOAMMIRE hud.js — DOM heads-up display + craft menu
// Inventory renders as a big icon-chip strip along the bottom of the screen
// (icon + count, readable at 768x480), not just small corner text.
const INV_ITEMS = [
  { key: 'root', icon: '🪵', label: 'Root' },
  { key: 'reed', icon: '🌾', label: 'Reed' },
  { key: 'peat', icon: '🟤', label: 'Peat' },
  { key: 'crab', icon: '🦀', label: 'Crab' },
  { key: 'rope', icon: '➰', label: 'Rope' }
];
function refreshHUD(s) {
  const bar = (id, v) => { const el = document.getElementById(id); if (el) el.style.width = Math.max(0, Math.min(100, v)) + '%'; };
  bar('hp', s.health); bar('hung', s.hunger);
  const phase = isNight(s) ? 'NIGHT — poison fog' : 'DAY — low tide';
  document.getElementById('clock').textContent = 'Day ' + s.day + ' · ' + phase + ' · Nights survived: ' + s.nightsSurvived + '/5';
  document.getElementById('inv').textContent =
    'Root ' + s.inv.root + ' · Reed ' + s.inv.reed + ' · Peat ' + s.inv.peat + ' · Mud Crab ' + s.inv.crab + ' · Rope ' + s.inv.rope;
  const strip = document.getElementById('invstrip');
  if (strip) strip.innerHTML = INV_ITEMS.map(it =>
    '<span class="chip"><span class="chipic">' + it.icon + '</span>' + it.label +
    ' <b>' + (s.inv[it.key] || 0) + '</b></span>').join('');
  document.getElementById('built').textContent =
    'Built: ' + (['hut', 'trap', 'torch', 'stove'].filter(k => s.built[k]).map(k => ({ hut: 'Stilt Hut', trap: 'Crab Trap', torch: 'Reed Torch', stove: 'Peat Stove' }[k])).join(', ') || 'nothing yet');
  document.getElementById('msg').textContent = s.message;
  const menu = document.getElementById('craft');
  if (s.craftOpen) {
    menu.style.display = 'block';
    menu.innerHTML = '<b>CRAFT (keys 1-6)</b><br>' + RECIPES.map((r, i) => {
      const cost = Object.keys(r.need).map(k => r.need[k] + ' ' + k).join(' + ');
      const ok = canAfford(s, r) ? '#ffd98a' : '#8a8a7a';
      return '<div style="color:' + ok + '">' + (i + 1) + '. ' + r.name + ' — ' + cost + '<br><small>' + r.desc + '</small></div>';
    }).join('');
  } else menu.style.display = 'none';
}
