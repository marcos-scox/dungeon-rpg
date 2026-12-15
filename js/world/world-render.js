import { TS } from '../dungeon/tiles.js';
import { REALMS } from './world-data.js';
import { WORLD_TILE } from './world-generator.js';

const palettes = {
  crossroads: ['#5a4d48', '#66554b'], air: ['#90aebe', '#a9c7d1'], water: ['#326a68', '#3f8176'], earth: ['#6c5843', '#806749'], fire: ['#512b29', '#69322a'],
};

function chunkCanvas(D, cx, cy, size) {
  const c = document.createElement('canvas'); c.width = c.height = size * TS; const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const tx = cx * size + x, ty = cy * size + y, t = D.get(tx, ty); if (!D.inb(tx, ty)) continue; const realm = D.realm(tx, ty), pal = palettes[realm.id] || palettes.crossroads;
    let col = pal[(tx * 13 + ty * 7) & 1]; if (t === WORLD_TILE.VOID) col = '#11131b'; if (t === WORLD_TILE.WATER) col = '#1b5867'; if (t === WORLD_TILE.BRIDGE) col = '#b58a58'; if (t === WORLD_TILE.ROAD) col = ((tx * 13 + ty * 7) & 3) ? '#a17b59' : '#987250'; if (t === WORLD_TILE.LAVA) col = (tx + ty) % 2 ? '#b84425' : '#e4672d'; if (t === WORLD_TILE.RUIN) col = '#3c3734'; if (t === WORLD_TILE.ISLAND) col = (tx + ty) % 3 ? '#a7c2cd' : '#bed9db';
    g.fillStyle = col; g.fillRect(x * TS, y * TS, TS + 1, TS + 1);
    const h = (tx * 928371 + ty * 123457) & 31;
    if (t === WORLD_TILE.ROAD) { g.strokeStyle = 'rgba(62,43,27,.16)'; g.lineWidth = 1; g.strokeRect(x * TS + .5, y * TS + .5, TS - 1, TS - 1); if (h === 0 || h === 1) { g.fillStyle = 'rgba(62,43,27,.22)'; g.fillRect(x * TS + 8, y * TS + 13, 4, 2); g.fillRect(x * TS + 19, y * TS + 21, 3, 2); } }
    if (t === WORLD_TILE.GROUND || t === WORLD_TILE.ISLAND) { if (h === 0 || h === 1) { g.fillStyle = realm.id === 'fire' ? '#261b1d' : realm.id === 'water' ? '#8fd09c' : '#302a2a'; g.fillRect(x * TS + 11, y * TS + 9, 3, 7); g.fillRect(x * TS + 7, y * TS + 13, 11, 3); } if (h === 2 && realm.id === 'air') { g.fillStyle = '#dffcff'; g.fillRect(x * TS + 13, y * TS + 5, 5, 20); g.fillRect(x * TS + 7, y * TS + 13, 17, 5); } }
  }
  return c;
}

export function drawWorldChunks(g, D, left, top, right, bottom) {
  const size = D.chunkSize || 16; const cx0 = Math.floor(left / size), cy0 = Math.floor(top / size), cx1 = Math.floor(right / size), cy1 = Math.floor(bottom / size);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) { const key = cx + ',' + cy; let c = D.chunkCache.get(key); if (!c) { c = chunkCanvas(D, cx, cy, size); D.chunkCache.set(key, c); while (D.chunkCache.size > D.chunkCacheLimit) D.chunkCache.delete(D.chunkCache.keys().next().value); } g.drawImage(c, cx * size * TS, cy * size * TS); }
}

export function renderOpenWorld(game, g, cx, cy, z) {
  const D = game.dungeon, p = game.player, left = Math.max(0, Math.floor(cx / TS) - 1), top = Math.max(0, Math.floor(cy / TS) - 1), right = Math.min(D.W - 1, Math.ceil((cx + game.viewW) / TS) + 1), bottom = Math.min(D.H - 1, Math.ceil((cy + game.viewH) / TS) + 1);
  drawWorldChunks(g, D, left, top, right, bottom);
  const inView = (x, y, m) => x > cx - m && x < cx + game.viewW + m && y > cy - m && y < cy + game.viewH + m;
  for (const d of game.drops) if (inView(d.x, d.y, 50)) game.drawGround?.(g, d, game.time);
  for (const z2 of game.zones) game.drawZone(g, z2); for (const tg of game.telegraphs) game.drawTelegraph(g, tg);
  const list = game.enemies.filter(e => !e.dead && inView(e.x, e.y, 60)); list.push(p); list.sort((a, b) => a.y - b.y); for (const e of list) e.draw(g);
  for (const pr of game.projectiles) if (inView(pr.x, pr.y, 30)) game.drawProjectile(g, pr); for (const f of game.effects) game.drawEffect(g, f);
  g.save(); g.fillStyle = 'rgba(12,8,18,.12)'; g.fillRect(cx, cy, game.viewW, game.viewH); g.restore();
}

export function drawWorldMinimap(g, size, game, big = false) {
  const D = game.dungeon, s = size / D.W; g.clearRect(0, 0, size, size); g.fillStyle = '#080910'; g.fillRect(0, 0, size, size);
  for (let y = 0; y < D.H; y++) for (let x = 0; x < D.W; x++) { const t = D.get(x, y); if (!big && !D.explored[D.idx(x, y)]) continue; const r = D.realm(x, y); let c = r.accent; if (t === WORLD_TILE.WATER) c = '#2e9ab0'; if (t === WORLD_TILE.LAVA) c = '#db512c'; if (t === WORLD_TILE.ROAD || t === WORLD_TILE.BRIDGE) c = '#f1c477'; if (t === WORLD_TILE.VOID) c = '#202234'; g.fillStyle = c; g.fillRect(x * s, y * s, Math.ceil(s), Math.ceil(s)); }
  const p = game.player; g.fillStyle = '#fff'; g.beginPath(); g.arc(p.x / TS * s, p.y / TS * s, Math.max(2, s * 1.8), 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.strokeRect((p.x / TS - 18) * s, (p.y / TS - 18) * s, 36 * s, 36 * s);
}
