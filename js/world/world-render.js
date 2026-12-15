import { clamp } from '../core/utils.js';
import { TS } from '../dungeon/tiles.js';
import { drawGround } from '../render/dungeon-render.js';
import { REALM_ORDER, REALMS, SURVIVAL_CONFIG } from './world-data.js';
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
  for (const d of game.drops) if (inView(d.x, d.y, 50)) drawGround(g, d, game.time);
  for (const z2 of game.zones) game.drawZone(g, z2); for (const tg of game.telegraphs) game.drawTelegraph(g, tg);
  const list = game.enemies.filter(e => !e.dead && inView(e.x, e.y, 60)); list.push(p); list.sort((a, b) => a.y - b.y); for (const e of list) e.draw(g);
  for (const pr of game.projectiles) if (inView(pr.x, pr.y, 30)) game.drawProjectile(g, pr); for (const f of game.effects) game.drawEffect(g, f);
  game.drawParticles(g, inView);
  g.save(); g.fillStyle = 'rgba(12,8,18,.12)'; g.fillRect(cx, cy, game.viewW, game.viewH); g.restore();
}

const minimapCaches = new WeakMap();

function hexRgb(hex) {
  const value = (hex || '#d8b57b').replace('#', '');
  const full = value.length === 3 ? value.split('').map(c => c + c).join('') : value;
  const number = Number.parseInt(full, 16);
  return Number.isFinite(number) ? [(number >> 16) & 255, (number >> 8) & 255, number & 255] : [216, 181, 123];
}

function createMinimapCache(D) {
  const baseCanvas = document.createElement('canvas'); baseCanvas.width = D.W; baseCanvas.height = D.H;
  const baseCtx = baseCanvas.getContext('2d'), baseImage = baseCtx.createImageData(D.W, D.H), pixels = baseImage.data;
  const realmRgb = REALM_ORDER.map(id => hexRgb(REALMS[id].accent)), terrain = D.terrain, regions = D.regions;
  const voidRgb = [32, 34, 52], waterRgb = [46, 154, 176], lavaRgb = [219, 81, 44], roadRgb = [241, 196, 119], ruinRgb = [95, 84, 74];
  for (let index = 0; index < terrain.length; index++) {
    const tile = terrain[index]; let rgb = realmRgb[regions[index]] || realmRgb[0];
    if (tile === WORLD_TILE.VOID) rgb = voidRgb;
    else if (tile === WORLD_TILE.WATER) rgb = waterRgb;
    else if (tile === WORLD_TILE.LAVA) rgb = lavaRgb;
    else if (tile === WORLD_TILE.ROAD || tile === WORLD_TILE.BRIDGE) rgb = roadRgb;
    else if (tile === WORLD_TILE.RUIN) rgb = ruinRgb;
    const i = index * 4;
    pixels[i] = rgb[0]; pixels[i + 1] = rgb[1]; pixels[i + 2] = rgb[2]; pixels[i + 3] = 255;
  }
  baseCtx.putImageData(baseImage, 0, 0);
  const exploredCanvas = document.createElement('canvas'); exploredCanvas.width = D.W; exploredCanvas.height = D.H;
  const exploredCtx = exploredCanvas.getContext('2d'), exploredImage = exploredCtx.createImageData(D.W, D.H);
  return { baseCanvas, baseImage, exploredCanvas, exploredCtx, exploredImage, exploredCount: 0 };
}

function updateExplorationImage(D, cache) {
  const tiles = D.exploredTiles || [];
  if (cache.exploredCount >= tiles.length) return;
  let minX = D.W, minY = D.H, maxX = -1, maxY = -1;
  const base = cache.baseImage.data, explored = cache.exploredImage.data;
  for (let n = cache.exploredCount; n < tiles.length; n++) {
    const index = tiles[n], x = index % D.W, y = Math.floor(index / D.W), i = index * 4;
    explored[i] = base[i]; explored[i + 1] = base[i + 1]; explored[i + 2] = base[i + 2]; explored[i + 3] = 255;
    minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  cache.exploredCount = tiles.length;
  if (maxX >= minX) cache.exploredCtx.putImageData(cache.exploredImage, 0, 0, minX, minY, maxX - minX + 1, maxY - minY + 1);
}

export function drawWorldMinimap(g, size, game, big = false) {
  const D = game.dungeon, p = game.player;
  let cache = minimapCaches.get(D);
  if (!cache) { cache = createMinimapCache(D); minimapCaches.set(D, cache); }
  updateExplorationImage(D, cache);
  const span = Math.min(D.W, D.H, SURVIVAL_CONFIG.minimapViewTiles);
  const px = p.x / TS, py = p.y / TS;
  const sourceX = big ? 0 : clamp(Math.floor(px - span / 2), 0, D.W - span);
  const sourceY = big ? 0 : clamp(Math.floor(py - span / 2), 0, D.H - span);
  g.clearRect(0, 0, size, size); g.fillStyle = '#080910'; g.fillRect(0, 0, size, size);
  g.imageSmoothingEnabled = false;
  // A máscara incremental limita o minimapa; o mapa grande ainda será restrito à exploração no bloco de mecânica.
  const image = big ? cache.baseCanvas : cache.exploredCanvas;
  const sourceW = big ? D.W : span, sourceH = big ? D.H : span;
  const scale = big ? size / D.W : size / span;
  g.drawImage(image, sourceX, sourceY, sourceW, sourceH, 0, 0, sourceW * scale, sourceH * scale);
  const markerX = (px - sourceX) * scale, markerY = (py - sourceY) * scale;
  g.save(); g.beginPath(); g.rect(0, 0, size, size); g.clip();
  g.fillStyle = '#fff'; g.beginPath(); g.arc(markerX, markerY, Math.max(2, scale * 0.8), 0, Math.PI * 2); g.fill();
  const camX = (game.cam?.x ?? p.x - game.viewW / 2) / TS, camY = (game.cam?.y ?? p.y - game.viewH / 2) / TS;
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1;
  g.strokeRect((camX - sourceX) * scale, (camY - sourceY) * scale, game.viewW / TS * scale, game.viewH / TS * scale);
  g.restore();
}
