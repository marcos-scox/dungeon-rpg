import { clamp } from '../core/utils.js';
import { TS } from '../dungeon/tiles.js';
import { drawGround } from '../render/dungeon-render.js';
import { REALM_ORDER, REALMS, SURVIVAL_CONFIG } from './world-data.js';
import { WORLD_TILE } from './world-generator.js';

const palettes = {
  crossroads: ['#554842', '#5d4e44', '#635347', '#67574b', '#70604e'],
  air: ['#8ba8b7', '#93afbd', '#a0b9c3', '#abc3ca', '#b3c9cf'],
  water: ['#2e645e', '#326d65', '#3a7b70', '#408273', '#478774'],
  earth: ['#6a5744', '#705c47', '#786349', '#806b51', '#887457'],
  fire: ['#4c2928', '#512c29', '#5b302b', '#63342b', '#683a30'],
};
const lightAlpha = { crossroads: 0.095, air: 0.105, water: 0.105, earth: 0.09, fire: 0.13 };
const stableHash = (x, y) => { let h = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y ^ 0xc2b2ae35, 0x27d4eb2f); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const smooth = t => t * t * (3 - 2 * t);

function valueNoise(x, y, scale) {
  const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy);
  const u = smooth(fx - x0), v = smooth(fy - y0);
  const top = stableHash(x0, y0) * (1 - u) + stableHash(x0 + 1, y0) * u;
  const bottom = stableHash(x0, y0 + 1) * (1 - u) + stableHash(x0 + 1, y0 + 1) * u;
  return top * (1 - v) + bottom * v;
}

function terrainVariation(tx, ty) {
  return valueNoise(tx, ty, 7) * 0.68 + valueNoise(tx + 29, ty - 13, 2.7) * 0.24 + stableHash(tx, ty) * 0.08;
}

function path(g, points) { g.beginPath(); g.moveTo(points[0][0], points[0][1]); for (let i = 1; i < points.length; i++) g.lineTo(points[i][0], points[i][1]); }

function drawLowProp(g, p, x, y) {
  const seed = p.seed || 0, v = p.variant || 0;
  g.save(); g.translate(x, y); g.lineCap = 'round'; g.lineJoin = 'round';
  switch (p.type) {
    case 'fern': case 'wind-flower': {
      g.strokeStyle = p.type === 'fern' ? '#315d3e' : '#70cce4'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(16, 29); g.quadraticCurveTo(16, 18, 16 + (v ? 2 : -2), 9); g.stroke();
      for (let i = 0; i < 5; i++) { const yy = 25 - i * 4, side = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(16, yy); g.quadraticCurveTo(16 + side * 5, yy - 6, 16 + side * 12, yy - 4); g.stroke(); }
      if (p.type === 'wind-flower') { g.fillStyle = '#b8f6ff'; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(16 + Math.cos(i * 1.256) * 5, 8 + Math.sin(i * 1.256) * 4, 3, 5, i * 1.256, 0, Math.PI * 2); g.fill(); } }
      break;
    }
    case 'flower': {
      const colors = ['#f1b6d1', '#ffd77f', '#c3a5ff', '#f7ece0'];
      g.strokeStyle = '#456b3f'; g.lineWidth = 2; g.beginPath(); g.moveTo(16, 31); g.quadraticCurveTo(14, 22, 16, 13); g.stroke();
      g.fillStyle = colors[seed % colors.length]; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(16 + Math.cos(i * 1.256) * 4, 10 + Math.sin(i * 1.256) * 4, 2.4, 3.4, i * 1.256, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#f8d85e'; g.beginPath(); g.arc(16, 10, 2.2, 0, Math.PI * 2); g.fill(); break;
    }
    case 'tuft': {
      g.strokeStyle = p.realm === 'fire' ? '#a05d43' : p.realm === 'air' ? '#6f9c9f' : '#738c59'; g.lineWidth = 1.5;
      for (let i = 0; i < 5; i++) { const x0 = 8 + i * 4, lean = (i % 2 ? 1 : -1) * (2 + (seed + i) % 3); g.beginPath(); g.moveTo(x0, 29); g.quadraticCurveTo(x0 + lean, 20, x0 + lean * 1.4, 14 + (i % 3) * 2); g.stroke(); }
      break;
    }
    case 'pebble': {
      const stone = p.realm === 'fire' ? '#76605a' : p.realm === 'air' ? '#9fb9c1' : '#a08e73';
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(16, 25, 11, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = stone; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(8 + i * 8, 22 - (i % 2) * 3, 3 + (seed + i) % 2, 2, -.2, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgba(255,232,191,.35)'; g.fillRect(9, 19, 3, 1); g.fillRect(22, 17, 2, 1); break;
    }
    case 'crack': {
      g.strokeStyle = p.realm === 'fire' ? 'rgba(255,137,66,.65)' : 'rgba(45,38,32,.42)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(4, 8 + seed % 7); g.lineTo(13, 16); g.lineTo(10, 23); g.moveTo(13, 16); g.lineTo(22, 12); g.lineTo(28, 20); g.moveTo(22, 12); g.lineTo(24, 5); g.stroke(); break;
    }
    case 'leaves': {
      const colors = p.realm === 'fire' ? ['#8a553b', '#b16a43'] : ['#627b49', '#82975a'];
      g.fillStyle = 'rgba(0,0,0,.16)'; g.beginPath(); g.ellipse(16, 25, 11, 3, 0, 0, Math.PI * 2); g.fill();
      for (let i = 0; i < 4; i++) { g.fillStyle = colors[i % colors.length]; g.beginPath(); g.ellipse(8 + i * 6, 18 + (i % 2) * 4, 5, 2.4, -.45 + i * .18, 0, Math.PI * 2); g.fill(); }
      break;
    }
    case 'ash': {
      g.fillStyle = 'rgba(34,28,29,.62)'; for (let i = 0; i < 7; i++) { const x = 5 + (seed >> (i % 16) & 15), y = 7 + (seed * (i + 3) >>> 4) % 20; g.fillRect(x, y, 1 + i % 2, 1); }
      g.fillStyle = 'rgba(239,104,48,.55)'; g.fillRect(12 + seed % 12, 17 + seed % 7, 2, 1); break;
    }
    case 'rune': {
      g.strokeStyle = 'rgba(114,211,235,.55)'; g.lineWidth = 1.3; g.beginPath(); g.arc(16, 18, 8, .2, Math.PI * 1.85); g.moveTo(16, 9); g.lineTo(16, 25); g.moveTo(9, 18); g.lineTo(23, 18); g.stroke();
      g.fillStyle = 'rgba(220,250,255,.55)'; g.fillRect(15, 16, 2, 2); break;
    }
    case 'reed': {
      g.strokeStyle = '#8bbd68'; g.lineWidth = 2; for (let i = 0; i < 4; i++) { const xx = 7 + i * 6; g.beginPath(); g.moveTo(xx, 31); g.quadraticCurveTo(xx - 4, 16, xx + (i % 2 ? 2 : -2), 4 + i % 2 * 5); g.stroke(); g.fillStyle = '#967449'; g.fillRect(xx - 1, 5 + i % 2 * 5, 3, 6); } break;
    }
    case 'lily': {
      g.fillStyle = 'rgba(9,39,44,.32)'; g.beginPath(); g.ellipse(17, 22, 12, 6, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#62bd83'; g.beginPath(); g.moveTo(16, 19); g.arc(16, 19, 11, 0.24, Math.PI * 2 - 0.2); g.lineTo(16, 19); g.fill();
      g.strokeStyle = '#b4edb4'; g.lineWidth = 1; g.beginPath(); g.moveTo(16, 19); g.lineTo(25, 14); g.stroke(); break;
    }
    case 'cloud': {
      g.globalAlpha = 0.72; g.fillStyle = '#d2f3ff'; g.beginPath(); g.ellipse(23, 22, 17, 7, 0, 0, Math.PI * 2); g.ellipse(14, 19, 9, 7, 0, 0, Math.PI * 2); g.ellipse(28, 17, 10, 8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(77,123,160,.28)'; g.fillRect(7, 22, 30, 5); break;
    }
    case 'moss-rock': case 'rock': case 'basalt-rock': case 'rubble': case 'ember-vent': {
      const dark = p.type === 'basalt-rock' || p.type === 'ember-vent' ? '#29292b' : '#453f38';
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(17, 27, 13, 4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = dark; path(g, [[4, 25], [7, 15], [14, 9], [23, 12], [29, 19], [27, 27], [7, 28]]); g.fill();
      g.fillStyle = p.type === 'moss-rock' ? '#638456' : p.type === 'basalt-rock' ? '#4d4648' : '#75695b'; path(g, [[7, 18], [14, 10], [22, 13], [16, 19], [11, 23]]); g.fill();
      if (p.type === 'rubble') { g.fillStyle = '#a48b6a'; g.fillRect(6, 23, 7, 3); g.fillRect(18, 21, 8, 4); }
      if (p.type === 'ember-vent') { g.fillStyle = '#f45c29'; g.fillRect(12, 24, 3, 2); g.fillStyle = '#ffb13b'; g.fillRect(20, 22, 2, 2); }
      break;
    }
    default: break;
  }
  g.restore();
}

function drawTile(g, D, tx, ty, tile, realm, x, y) {
  const pal = palettes[realm.id] || palettes.crossroads, h = Math.floor(stableHash(tx, ty) * 32);
  const variation = terrainVariation(tx, ty);
  let color = pal[Math.min(pal.length - 1, Math.floor(variation * pal.length))];
  if (tile === WORLD_TILE.VOID) color = '#121724';
  else if (tile === WORLD_TILE.WATER) color = ['#15576a', '#195f6e', '#1b6875', '#216f78'][Math.min(3, Math.floor(variation * 4))];
  else if (tile === WORLD_TILE.FORD) color = '#578d89';
  else if (tile === WORLD_TILE.BRIDGE) color = realm.id === 'air' ? '#9be6f5' : '#99704a';
  else if (tile === WORLD_TILE.ROAD) color = ['#92704f', '#9a7654', '#a17b54', '#aa8258'][Math.min(3, Math.floor(variation * 4))];
  else if (tile === WORLD_TILE.PLAZA) color = ['#99815f', '#a18a67', '#a7916b', '#ad916d'][Math.min(3, Math.floor(variation * 4))];
  else if (tile === WORLD_TILE.LAVA) color = (variation > 0.48) ? '#c74322' : '#e66a2b';
  else if (tile === WORLD_TILE.RUIN || tile === WORLD_TILE.CRATER_RIM) color = tile === WORLD_TILE.CRATER_RIM ? '#302a2b' : '#403b38';
  else if (tile === WORLD_TILE.BASALT) color = variation > 0.48 ? '#392f31' : '#483536';
  else if (tile === WORLD_TILE.ISLAND) color = ['#9bb5be', '#a4bdc4', '#aec5ca', '#bacfd0'][Math.min(3, Math.floor(variation * 4))];
  g.fillStyle = color; g.fillRect(x, y, TS + 1, TS + 1);

  if (tile === WORLD_TILE.ROAD) {
    g.fillStyle = 'rgba(71,48,30,.12)'; g.fillRect(x + 2, y + 2, 28, 28);
    g.strokeStyle = 'rgba(63,43,27,.17)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, 31, 31);
    if (h < 4) { g.fillStyle = 'rgba(58,40,27,.27)'; g.fillRect(x + 7 + h, y + 12, 5, 2); g.fillRect(x + 19, y + 22 - h % 2, 4, 2); }
  } else if (tile === WORLD_TILE.PLAZA) {
    g.fillStyle = 'rgba(61,46,34,.2)'; g.fillRect(x + 2, y + 2, 28, 28);
    g.save(); g.beginPath(); g.rect(x, y, TS, TS); g.clip();
    const hubX = x + (D.W / 2 - tx) * TS, hubY = y + (D.H / 2 - ty) * TS;
    g.strokeStyle = 'rgba(238,211,160,.34)'; g.lineWidth = 1.5;
    for (const radius of [68, 126, 163]) { g.beginPath(); g.arc(hubX, hubY, radius, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = 'rgba(70,48,31,.33)'; g.lineWidth = 1.2;
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) { g.beginPath(); g.moveTo(hubX + Math.cos(a) * 18, hubY + Math.sin(a) * 18); g.lineTo(hubX + Math.cos(a) * 159, hubY + Math.sin(a) * 159); g.stroke(); }
    g.restore();
    if (tx === (D.W >> 1) && ty === (D.H >> 1)) { g.fillStyle = '#d9bd83'; g.beginPath(); g.arc(x + 16, y + 16, 4, 0, Math.PI * 2); g.fill(); g.fillStyle = '#f8e6bb'; g.beginPath(); g.arc(x + 16, y + 16, 1.5, 0, Math.PI * 2); g.fill(); }
  } else if (tile === WORLD_TILE.WATER) {
    g.strokeStyle = 'rgba(153,237,233,.27)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(x + 4, y + 10 + h % 6); g.quadraticCurveTo(x + 15, y + 6 + h % 5, x + 27, y + 10 + h % 6); g.stroke();
    g.fillStyle = 'rgba(11,43,58,.25)'; g.fillRect(x, y + 25, 32, 7);
  } else if (tile === WORLD_TILE.FORD) {
    g.fillStyle = 'rgba(207,201,160,.45)'; g.beginPath(); g.ellipse(x + 16, y + 17, 11, 5, (h % 5) * 0.2, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#988d6c'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + 6 + i * 10, y + 17 + (i % 2) * 4, 4, 2.8, 0, 0, Math.PI * 2); g.fill(); }
  } else if (tile === WORLD_TILE.BRIDGE) {
    if (realm.id === 'air') {
      g.fillStyle = 'rgba(90,232,255,.35)'; g.fillRect(x + 1, y + 3, 30, 26);
      g.strokeStyle = 'rgba(225,255,255,.9)'; g.lineWidth = 1.3; g.strokeRect(x + 2, y + 4, 28, 24);
      g.fillStyle = 'rgba(244,255,255,.46)'; g.fillRect(x + 6, y + 8, 2, 17); g.fillRect(x + 24, y + 8, 2, 17);
    } else {
      g.fillStyle = 'rgba(56,35,23,.28)'; g.fillRect(x + 1, y + 3, 30, 26);
      g.strokeStyle = '#61462f'; g.lineWidth = 2; g.strokeRect(x + 1, y + 3, 30, 26);
      g.strokeStyle = 'rgba(235,198,142,.55)'; g.lineWidth = 1; for (let sx = 7; sx < 30; sx += 7) { g.beginPath(); g.moveTo(x + sx, y + 4); g.lineTo(x + sx, y + 28); g.stroke(); }
    }
  } else if (tile === WORLD_TILE.LAVA) {
    g.strokeStyle = 'rgba(255,191,77,.55)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 3, y + 25 - h % 8); g.lineTo(x + 12, y + 19); g.lineTo(x + 17, y + 22); g.lineTo(x + 29, y + 8 + h % 8); g.stroke();
    g.fillStyle = 'rgba(255,143,48,.25)'; g.beginPath(); g.arc(x + 17 + (h % 7), y + 15, 7, 0, Math.PI * 2); g.fill();
  } else if (tile === WORLD_TILE.CRATER_RIM) {
    g.fillStyle = '#242326'; g.fillRect(x + 1, y + 2, 30, 30); g.fillStyle = '#745043'; g.fillRect(x + 4, y + 4, 24, 24);
    g.strokeStyle = '#d07139'; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, 22, 22); g.fillStyle = '#302122'; g.fillRect(x + 9, y + 9, 14, 14);
  } else if (tile === WORLD_TILE.BASALT) {
    g.fillStyle = 'rgba(22,20,23,.42)'; g.beginPath(); g.moveTo(x + 3, y + 26); g.lineTo(x + 8, y + 8); g.lineTo(x + 17, y + 3); g.lineTo(x + 29, y + 14); g.lineTo(x + 25, y + 29); g.fill();
    g.strokeStyle = 'rgba(205,116,67,.4)'; g.beginPath(); g.moveTo(x + 8, y + 20); g.lineTo(x + 18, y + 13); g.lineTo(x + 26, y + 21); g.stroke();
  } else if (tile === WORLD_TILE.ISLAND) {
    g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x + 3, y + 4, 25, 2); g.fillStyle = 'rgba(87,121,135,.2)'; g.fillRect(x + 1, y + 27, 30, 4);
    if (h < 3) { g.fillStyle = 'rgba(250,255,255,.35)'; g.fillRect(x + 13, y + 9, 8, 2); }
  } else if (tile === WORLD_TILE.GROUND || tile === WORLD_TILE.RUIN) {
    const accent = realm.id === 'water' ? 'rgba(149,205,125,.38)' : realm.id === 'fire' ? 'rgba(200,94,53,.2)' : 'rgba(35,30,28,.18)';
    if (h < 11) { g.fillStyle = accent; g.fillRect(x + 5 + h, y + 8 + h % 9, 2, 3); g.fillRect(x + 17, y + 19 + h % 4, 4, 1.5); }
    if (h > 21) { g.fillStyle = 'rgba(225,207,169,.12)'; g.fillRect(x + 10 + h % 8, y + 23 - h % 7, 3, 1); }
  }
  const transition = D.transitions?.[ty * D.W + tx] || 0;
  if (transition) { g.fillStyle = `rgba(196,173,130,${(transition / 255 * 0.16).toFixed(3)})`; g.fillRect(x, y, TS, TS); }
  drawTerrainEdges(g, D, tx, ty, tile, x, y);
}

function drawTerrainEdges(g, D, tx, ty, tile, x, y) {
  if (![WORLD_TILE.WATER, WORLD_TILE.LAVA, WORLD_TILE.VOID, WORLD_TILE.CRATER_RIM].includes(tile)) return;
  const sides = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  for (const [dx, dy] of sides) {
    const neighbor = D.get(tx + dx, ty + dy);
    if (neighbor === tile || (tile === WORLD_TILE.CRATER_RIM && neighbor === WORLD_TILE.CRATER_RIM)) continue;
    if (tile === WORLD_TILE.WATER && neighbor === WORLD_TILE.WATER) continue;
    const offset = stableHash(tx + dx * 11, ty + dy * 7) * 7;
    g.save(); g.lineCap = 'round'; g.lineWidth = tile === WORLD_TILE.LAVA || tile === WORLD_TILE.CRATER_RIM ? 2.8 : tile === WORLD_TILE.WATER ? 2.2 : 1.7;
    g.strokeStyle = tile === WORLD_TILE.WATER ? 'rgba(166,241,229,.5)' : tile === WORLD_TILE.LAVA || tile === WORLD_TILE.CRATER_RIM ? 'rgba(255,150,69,.72)' : 'rgba(201,238,250,.36)';
    g.beginPath();
    if (dx < 0) { g.moveTo(x + 1, y + 3 + offset); g.quadraticCurveTo(x + 5, y + 16, x + 1, y + 29 - offset); }
    else if (dx > 0) { g.moveTo(x + TS - 1, y + 3 + offset); g.quadraticCurveTo(x + TS - 5, y + 16, x + TS - 1, y + 29 - offset); }
    else if (dy < 0) { g.moveTo(x + 3 + offset, y + 1); g.quadraticCurveTo(x + 16, y + 5, x + 29 - offset, y + 1); }
    else { g.moveTo(x + 3 + offset, y + TS - 1); g.quadraticCurveTo(x + 16, y + TS - 5, x + 29 - offset, y + TS - 1); }
    g.stroke(); g.restore();
  }
}

// Um bloco (chunk) do mapa é pintado linha a linha, para poder ser preparado aos poucos.
function startChunk(D, cx, cy, size) {
  const c = document.createElement('canvas'); c.width = c.height = size * TS;
  const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
  return { D, cx, cy, size, key: cx + ',' + cy, canvas: c, g, row: 0, done: false };
}

function paintChunkRow(job) {
  const { D, cx, cy, size, g } = job;
  if (job.row < size) {
    const y = job.row++, ty = cy * size + y;
    for (let x = 0; x < size; x++) { const tx = cx * size + x; if (D.inb(tx, ty)) drawTile(g, D, tx, ty, D.get(tx, ty), D.realm(tx, ty), x * TS, y * TS); }
    return;
  }
  for (const p of D.lowPropsByChunk?.get(job.key) || []) drawLowProp(g, p, (p.tx - cx * size) * TS, (p.ty - cy * size) * TS);
  job.done = true;
}

function storeChunk(D, job) {
  D.chunkCache.set(job.key, job.canvas);
  while (D.chunkCache.size > D.chunkCacheLimit) D.chunkCache.delete(D.chunkCache.keys().next().value);
}

// Prepara os blocos vizinhos antes de entrarem na tela, gastando no máximo budgetMs por quadro.
// Sem isso, cruzar a borda de um bloco desenhava vários de uma vez e a caminhada engasgava.
function prewarmChunks(D, size, cx0, cy0, cx1, cy1, budgetMs = 2) {
  const maxX = Math.ceil(D.W / size) - 1, maxY = Math.ceil(D.H / size) - 1, end = performance.now() + budgetMs;
  do {
    let job = D.chunkJob;
    if (job && (D.chunkCache.has(job.key) || job.cx < cx0 - 1 || job.cx > cx1 + 1 || job.cy < cy0 - 1 || job.cy > cy1 + 1)) job = D.chunkJob = null;
    if (!job) {
      for (let cy = Math.max(0, cy0 - 1); cy <= Math.min(maxY, cy1 + 1) && !job; cy++) for (let cx = Math.max(0, cx0 - 1); cx <= Math.min(maxX, cx1 + 1); cx++) if (!D.chunkCache.has(cx + ',' + cy)) { job = startChunk(D, cx, cy, size); break; }
      if (!job) return;
      D.chunkJob = job;
    }
    paintChunkRow(job);
    if (job.done) { storeChunk(D, job); D.chunkJob = null; }
  } while (performance.now() < end);
}

function collectChunkProps(index, D, left, top, right, bottom) {
  const result = new Set();
  if (!index) return result;
  const size = D.chunkSize || SURVIVAL_CONFIG.chunkSize, cx0 = Math.floor(left / size), cy0 = Math.floor(top / size);
  const cx1 = Math.floor(right / size), cy1 = Math.floor(bottom / size);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    for (const p of index.get(cx + ',' + cy) || []) result.add(p);
  }
  return result;
}

export function drawWorldChunks(g, D, left, top, right, bottom) {
  const size = D.chunkSize || 16, cx0 = Math.floor(left / size), cy0 = Math.floor(top / size), cx1 = Math.floor(right / size), cy1 = Math.floor(bottom / size);
  for (let cy = cy0; cy <= cy1; cy++) for (let cx = cx0; cx <= cx1; cx++) {
    const key = cx + ',' + cy;
    let c = D.chunkCache.get(key);
    if (c) { D.chunkCache.delete(key); D.chunkCache.set(key, c); }   // o mais usado vai para o fim da fila (LRU)
    else {
      const job = D.chunkJob && D.chunkJob.key === key ? D.chunkJob : startChunk(D, cx, cy, size);
      while (!job.done) paintChunkRow(job);
      if (D.chunkJob === job) D.chunkJob = null;
      storeChunk(D, job); c = job.canvas;
    }
    g.drawImage(c, cx * size * TS, cy * size * TS);
  }
  prewarmChunks(D, size, cx0, cy0, cx1, cy1);
}

function drawTallProp(g, p, t) {
  const w = p.width, h = p.height;
  g.save(); g.translate(p.x, p.y); g.lineJoin = 'round'; g.lineCap = 'round';
  const shadow = () => { g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(w * 0.52, h - 4, w * 0.48, Math.max(4, w * 0.13), 0, 0, Math.PI * 2); g.fill(); };
  shadow();
  switch (p.type) {
    case 'cartographer-mark': {
      const pulse = .6 + Math.sin(t * 3 + p.seed * .001) * .2; g.globalCompositeOperation = 'lighter'; g.globalAlpha = .18 * pulse; g.fillStyle = '#8de8ff'; g.beginPath(); g.arc(w / 2, h * .45, 20, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; g.fillStyle = '#253548'; g.fillRect(w * .25, h * .55, w * .5, h * .28); g.strokeStyle = '#b8f5ff'; g.lineWidth = 2; g.strokeRect(w * .3, h * .2, w * .4, h * .42); g.fillStyle = '#e8fbff'; g.fillRect(w * .43, h * .3, w * .14, h * .06); g.globalCompositeOperation = 'source-over'; break;
    }
    case 'sanctuary': {
      const colors = { crossroads: '#f0d49a', air: '#a8f2ff', water: '#74ead5', earth: '#e3be77', fire: '#ff9a53' };
      const color = colors[p.realm] || '#f0d49a', pulse = .65 + Math.sin(t * 2.4 + p.seed * .001) * .18, cx = w / 2;
      g.fillStyle = 'rgba(0,0,0,.24)'; g.beginPath(); g.ellipse(cx, h - 4, w * .48, 7, 0, 0, Math.PI * 2); g.fill();
      g.globalCompositeOperation = 'lighter'; g.fillStyle = color; g.globalAlpha = .13 * pulse; g.beginPath(); g.ellipse(cx, h * .47, w * .58, h * .44, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.fillStyle = '#37343a'; g.fillRect(w * .16, h * .74, w * .68, h * .18); g.fillStyle = '#777064'; g.fillRect(w * .23, h * .67, w * .54, h * .09);
      g.fillStyle = '#494b4d'; path(g, [[cx - 8, h * .68], [cx - 6, h * .22], [cx, h * .1], [cx + 6, h * .22], [cx + 8, h * .68]]); g.fill();
      g.strokeStyle = color; g.globalAlpha = pulse; g.lineWidth = 2; g.beginPath(); g.arc(cx, h * .34, 8, .2, Math.PI * 1.8); g.moveTo(cx, h * .19); g.lineTo(cx, h * .58); g.moveTo(cx - 6, h * .39); g.lineTo(cx + 6, h * .39); g.stroke(); g.globalAlpha = 1; break;
    }
    case 'statue': {
      const cx = w * 0.5;
      g.fillStyle = '#494d47'; g.fillRect(w * 0.15, h * 0.78, w * 0.7, h * 0.17); g.fillStyle = '#777e6d'; g.fillRect(w * 0.23, h * 0.73, w * 0.54, h * 0.09);
      g.fillStyle = '#81917c'; g.beginPath(); g.moveTo(cx - 13, h * 0.72); g.lineTo(cx - 11, h * 0.36); g.lineTo(cx - 17, h * 0.29); g.lineTo(cx - 9, h * 0.26); g.lineTo(cx - 6, h * 0.21); g.lineTo(cx + 7, h * 0.21); g.lineTo(cx + 12, h * 0.3); g.lineTo(cx + 13, h * 0.72); g.closePath(); g.fill();
      g.fillStyle = '#9eae92'; g.beginPath(); g.arc(cx, h * 0.19, 10, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#556b62'; g.beginPath(); g.moveTo(cx - 15, h * 0.33); g.lineTo(2, h * 0.45); g.lineTo(cx - 7, h * 0.54); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cx + 15, h * 0.33); g.lineTo(w - 2, h * 0.45); g.lineTo(cx + 7, h * 0.54); g.closePath(); g.fill();
      g.fillStyle = '#d9d2a4'; g.fillRect(cx - 5, h * 0.18, 3, 2); g.fillRect(cx + 3, h * 0.18, 3, 2); g.strokeStyle = 'rgba(35,47,41,.7)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(cx - 8, h * 0.48); g.lineTo(cx, h * 0.59); g.lineTo(cx + 8, h * 0.48); g.stroke(); break;
    }
    case 'mangrove': {
      const cx = w / 2; g.fillStyle = '#46372b'; g.fillRect(cx - 5, h * 0.27, 10, h * 0.7);
      g.strokeStyle = '#594532'; g.lineWidth = 3; for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(cx, h * 0.74); g.lineTo(cx + i * 13, h - 1); g.stroke(); }
      g.fillStyle = '#2c674d'; for (const [dx, dy, rx, ry] of [[0, 12, 15, 10], [-10, 20, 11, 8], [11, 21, 12, 8]]) { g.beginPath(); g.ellipse(cx + dx, dy, rx, ry, 0, 0, Math.PI * 2); g.fill(); } break;
    }
    case 'burnt-tree': {
      const cx = w / 2; g.strokeStyle = '#382622'; g.lineWidth = 5; g.beginPath(); g.moveTo(cx, h); g.lineTo(cx + 2, h * 0.28); g.lineTo(cx - 7, h * 0.1); g.moveTo(cx + 1, h * 0.5); g.lineTo(cx + 12, h * 0.26); g.moveTo(cx, h * 0.58); g.lineTo(cx - 12, h * 0.34); g.stroke();
      g.fillStyle = 'rgba(255,91,31,.75)'; if (Math.sin(t * 5 + p.seed) > -0.25) { g.beginPath(); g.arc(cx - 7, h * 0.1, 2.2, 0, Math.PI * 2); g.fill(); } break;
    }
    case 'charred-stump': {
      g.fillStyle = '#312a2b'; g.beginPath(); g.moveTo(5, h); g.lineTo(7, 10); g.lineTo(13, 3); g.lineTo(25, 8); g.lineTo(27, h); g.fill(); g.fillStyle = '#e75a2b'; g.beginPath(); g.ellipse(w * .53, h * .68, 4 + Math.sin(t * 6 + p.seed) * 1.2, 2, 0, 0, Math.PI * 2); g.fill(); break;
    }
    case 'ruin-wall': {
      g.fillStyle = '#403a35'; g.fillRect(2, h * .18, w - 4, h * .82); g.fillStyle = '#8a765d'; g.fillRect(1, h * .16, w - 2, 7); g.strokeStyle = 'rgba(36,32,29,.8)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * .48, h * .18); g.lineTo(w * .43, h * .47); g.lineTo(w * .57, h * .55); g.lineTo(w * .48, h * .77); g.stroke(); g.fillStyle = 'rgba(209,184,141,.22)'; g.fillRect(4, h * .26, w - 8, 2); break;
    }
    case 'broken-column': {
      g.fillStyle = '#4c443b'; g.fillRect(w * .22, h * .32, w * .56, h * .57); g.fillStyle = '#978066'; g.fillRect(w * .13, h * .28, w * .74, h * .11); g.fillRect(w * .2, h * .85, w * .6, h * .1);
      g.fillStyle = '#615344'; path(g, [[w * .2, h * .31], [w * .39, h * .1], [w * .7, h * .31]]); g.fill(); g.strokeStyle = '#292725'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * .38, h * .31); g.lineTo(w * .5, h * .62); g.lineTo(w * .35, h * .84); g.stroke(); break;
    }
    case 'broken-statue': {
      g.fillStyle = '#575047'; g.fillRect(w * .1, h * .78, w * .8, h * .16); g.fillStyle = '#8b806d'; g.beginPath(); g.ellipse(w * .55, h * .47, w * .23, h * .28, -.2, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b2a48b'; g.beginPath(); g.arc(w * .34, h * .34, w * .17, 0, Math.PI * 2); g.fill(); g.fillStyle = '#493f35'; g.beginPath(); g.arc(w * .28, h * .31, 2.5, 0, Math.PI * 2); g.arc(w * .39, h * .31, 2.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#766b5b'; g.save(); g.translate(w * .76, h * .72); g.rotate(.45); g.fillRect(-3, -11, 6, 21); g.restore(); break;
    }
    case 'fallen-statue-head': {
      g.save(); g.translate(w * .5, h * .59); g.rotate(-.22);
      g.fillStyle = '#55594f'; g.beginPath(); g.ellipse(0, 0, w * .4, h * .25, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#929887'; g.beginPath(); g.ellipse(-2, -2, w * .32, h * .21, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#41463f'; g.beginPath(); g.ellipse(-w * .12, -2, 4, 3, 0, 0, Math.PI * 2); g.ellipse(w * .12, -2, 4, 3, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#c0c3af'; g.beginPath(); g.moveTo(-2, -8); g.lineTo(5, 8); g.lineTo(-3, 10); g.fill();
      g.strokeStyle = '#353a35'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w * .24, -h * .15); g.lineTo(-w * .05, -h * .02); g.lineTo(-w * .17, h * .08); g.stroke(); g.restore(); break;
    }
    case 'armless-statue-torso': {
      g.fillStyle = '#484b44'; path(g, [[w * .2, h * .92], [w * .25, h * .46], [w * .18, h * .31], [w * .32, h * .2], [w * .68, h * .2], [w * .82, h * .32], [w * .73, h * .48], [w * .78, h * .92]]); g.fill();
      g.fillStyle = '#8a9080'; path(g, [[w * .27, h * .82], [w * .31, h * .46], [w * .26, h * .32], [w * .39, h * .25], [w * .64, h * .26], [w * .72, h * .39], [w * .67, h * .82]]); g.fill();
      g.fillStyle = '#55594f'; g.beginPath(); g.moveTo(w * .29, h * .31); g.lineTo(w * .15, h * .39); g.lineTo(w * .23, h * .49); g.lineTo(w * .31, h * .43); g.fill();
      g.strokeStyle = '#373a35'; g.lineWidth = 2; g.beginPath(); g.moveTo(w * .65, h * .32); g.lineTo(w * .57, h * .53); g.lineTo(w * .65, h * .65); g.lineTo(w * .55, h * .86); g.stroke(); break;
    }
    case 'pedestal-foot': {
      g.fillStyle = '#48463e'; g.fillRect(w * .08, h * .82, w * .84, h * .13); g.fillStyle = '#93846a'; g.fillRect(w * .16, h * .74, w * .68, h * .1);
      g.fillStyle = '#53574f'; path(g, [[w * .34, h * .76], [w * .38, h * .31], [w * .47, h * .19], [w * .63, h * .24], [w * .67, h * .53], [w * .82, h * .67], [w * .78, h * .78], [w * .32, h * .78]]); g.fill();
      g.fillStyle = '#9aa08e'; path(g, [[w * .39, h * .69], [w * .43, h * .32], [w * .5, h * .26], [w * .59, h * .29], [w * .63, h * .56], [w * .74, h * .68], [w * .69, h * .72]]); g.fill();
      g.strokeStyle = '#41433e'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(w * .48, h * .34); g.lineTo(w * .56, h * .48); g.lineTo(w * .49, h * .57); g.stroke(); break;
    }
    case 'stair': {
      const n = 5; for (let i = 0; i < n; i++) { const stepW = w - i * 9; g.fillStyle = i % 2 ? '#5c5146' : '#80715b'; g.fillRect((w - stepW) / 2, h - (i + 1) * 9, stepW, 9); g.strokeStyle = 'rgba(42,37,32,.7)'; g.strokeRect((w - stepW) / 2, h - (i + 1) * 9, stepW, 9); } break;
    }
    case 'crystal': {
      const pulse = .72 + Math.sin(t * 2.4 + p.seed) * .16, cx = w / 2;
      g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(101,220,255,${.12 * pulse})`; g.beginPath(); g.arc(cx, h * .55, 24, 0, Math.PI * 2); g.fill();
      g.globalAlpha = pulse; g.fillStyle = '#71d9f4'; path(g, [[cx, 2], [cx + 9, h * .32], [cx + 4, h * .85], [cx, h], [cx - 5, h * .78], [cx - 9, h * .3]]); g.fill();
      g.fillStyle = '#d4fbff'; path(g, [[cx, 2], [cx + 3, h * .31], [cx, h * .85], [cx - 4, h * .32]]); g.fill(); g.globalAlpha = 1; break;
    }
    case 'energy-pillar': case 'lamp-stone': {
      const pulse = .55 + Math.sin(t * 2.8 + p.seed) * .2, cx = w / 2; g.globalCompositeOperation = 'lighter';
      g.fillStyle = `rgba(115,214,255,${.11 + pulse * .12})`; g.beginPath(); g.ellipse(cx, h * .48, w * .65, h * .46, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = p.type === 'lamp-stone' ? '#827665' : '#6d91a6'; g.fillRect(w * .28, h * .45, w * .44, h * .53); g.fillStyle = '#c7f5ff'; g.fillRect(cx - 3, h * .12, 6, h * .62); g.fillRect(cx - w * .32, h * .42, w * .64, 4); break;
    }
    default: break;
  }
  g.restore();
}

function drawWorldLighting(g, game, cx, cy) {
  const D = game.dungeon, p = game.player, id = D.realmAt(Math.floor(p.x / TS), Math.floor(p.y / TS));
  const realm = REALMS[id], alpha = lightAlpha[id] || 0.08, radius = Math.max(game.viewW, game.viewH) * .78;
  const gr = g.createRadialGradient(p.x, p.y, 30, p.x, p.y, radius);
  gr.addColorStop(0, `rgba(${realm.light},${alpha * 1.5})`); gr.addColorStop(.58, `rgba(${realm.light},${alpha})`); gr.addColorStop(1, `rgba(${realm.light},0)`);
  g.save(); g.globalCompositeOperation = 'screen';
  g.fillStyle = `rgba(${realm.light},${alpha * .42})`; g.fillRect(cx, cy, game.viewW, game.viewH);
  g.fillStyle = gr; g.fillRect(cx, cy, game.viewW, game.viewH); g.restore();
}

function drawWorldAnimations(g, D, game, left, top, right, bottom) {
  const t = game.time, step = 3;
  for (let ty = top; ty <= bottom; ty += step) for (let tx = left; tx <= right; tx += step) {
    const tile = D.get(tx, ty), x = tx * TS, y = ty * TS, phase = t * 1.4 + stableHash(tx, ty) * Math.PI * 2;
    if (tile === WORLD_TILE.WATER) {
      const a = .12 + (.1 * Math.sin(phase)); g.strokeStyle = `rgba(177,248,237,${a})`; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(x + 5 + Math.sin(phase) * 2, y + 15); g.quadraticCurveTo(x + 15, y + 11 + Math.cos(phase) * 2, x + 27, y + 15); g.stroke();
    } else if (tile === WORLD_TILE.LAVA) {
      const a = .07 + Math.max(0, Math.sin(t * 2.4 + stableHash(tx + 4, ty - 3) * 7)) * .15;
      g.fillStyle = `rgba(255,177,72,${a})`; g.beginPath(); g.arc(x + 16 + Math.sin(phase) * 4, y + 17 + Math.cos(phase) * 3, 5 + Math.sin(phase) * 1.4, 0, Math.PI * 2); g.fill();
    } else if (tile === WORLD_TILE.ISLAND && stableHash(tx, ty) > .96) {
      g.fillStyle = `rgba(237,255,255,${.2 + Math.sin(phase) * .18})`; g.fillRect(x + 13 + Math.sin(phase) * 4, y + 12, 2, 2);
    }
  }
  for (const p of collectChunkProps(D.propsByChunk, D, left, top, right, bottom)) {
    if (p.type === 'burnt-tree') {
      const q = (t * 1.3 + p.seed * .001) % 1, x = p.x + p.width * (.32 + stableHash(p.tx, p.ty) * .38) + Math.sin(t + p.seed) * 5, y = p.y + p.height * .27 - q * 20;
      g.fillStyle = `rgba(255,${110 + Math.floor(q * 100)},48,${1 - q})`; g.beginPath(); g.arc(x, y, 1.5 + q, 0, Math.PI * 2); g.fill();
    }
    if (p.type === 'ember-vent') {
      const q = (t * 0.7 + p.seed * 0.002) % 1;
      const x = p.x + 16 + Math.sin(t * 1.1 + p.seed) * 3, y = p.y + 12 - q * 19;
      g.fillStyle = `rgba(142,132,120,${0.2 * (1 - q)})`; g.beginPath(); g.arc(x, y, 1.8 + q * 2.5, 0, Math.PI * 2); g.fill();
      if (q > 0.72) { g.fillStyle = `rgba(255,155,53,${(q - 0.72) * 1.5})`; g.fillRect(p.x + 13, p.y + 20, 2, 2); }
    }
  }
  // Fios de vento aparecem apenas na área visível de Altavento.
  const radius = 6;
  for (let i = 0; i < 14; i++) {
    const x = game.player.x + Math.sin(t * .26 + i * 2.3) * 230, y = game.player.y + Math.cos(t * .34 + i * 1.7) * 190;
    const tx = Math.floor(x / TS), ty = Math.floor(y / TS);
    if (tx < left || tx > right || ty < top || ty > bottom || D.realmAt(tx, ty) !== 'air') continue;
    g.strokeStyle = `rgba(202,244,255,${.2 + (i % 4) * .08})`; g.lineWidth = 1.3; g.beginPath(); g.moveTo(x - radius, y); g.quadraticCurveTo(x, y - 3, x + radius, y + Math.sin(t + i) * 2); g.stroke();
  }
}

function drawSurvivalCamps(g, D, game, left, top, right, bottom) {
  if (game.mode !== 'survival' || !D.camps?.length) return;
  const run = game.survivalRun, t = game.time;
  const embers = { crossroads: '#e6c27a', air: '#a8edff', water: '#68e4c8', earth: '#dfb66f', fire: '#ff7542' };
  D.camps.forEach((camp, i) => {
    if (camp.tx < left - 4 || camp.tx > right + 4 || camp.ty < top - 4 || camp.ty > bottom + 4 || !D.isVisible(camp.tx, camp.ty)) return;
    const state = run?.camps?.[i], slots = state?.slots || [], alive = slots.filter(s => s.enemy && !s.enemy.dead).length;
    const ready = slots.some(s => !s.enemy && (!s.readyAt || s.readyAt <= run.elapsed));
    const pulse = alive ? .8 + Math.sin(t * 5 + camp.seed) * .2 : ready ? .42 + Math.sin(t * 2 + camp.seed) * .08 : .12;
    const x = camp.x, y = camp.y, color = embers[camp.realmId] || '#e6c27a';
    g.save(); g.globalAlpha = .9; g.fillStyle = 'rgba(12,9,12,.38)'; g.beginPath(); g.ellipse(x, y + 8, 48, 27, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(27,24,27,.85)'; g.lineWidth = 4;
    for (let n = 0; n < 8; n++) { const a = n * Math.PI / 4; g.beginPath(); g.arc(x + Math.cos(a) * 29, y + 5 + Math.sin(a) * 18, 4, 0, Math.PI * 2); g.stroke(); }
    g.strokeStyle = 'rgba(225,218,191,.68)'; g.lineWidth = 2;
    for (const ox of [-14, 13]) { g.beginPath(); g.moveTo(x + ox - 4, y + 16); g.lineTo(x + ox + 4, y + 7); g.moveTo(x + ox + 4, y + 16); g.lineTo(x + ox - 4, y + 7); g.stroke(); }
    g.globalCompositeOperation = 'lighter'; g.fillStyle = color; g.globalAlpha = pulse; g.beginPath(); g.arc(x, y + 3, 7 + pulse * 3, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; g.fillStyle = '#fff0a8'; g.beginPath(); g.arc(x, y + 3, 2.5, 0, Math.PI * 2); g.fill(); g.restore();
  });
}

export function renderOpenWorld(game, g, cx, cy, z) {
  const D = game.dungeon, p = game.player;
  const left = Math.max(0, Math.floor(cx / TS) - 1), top = Math.max(0, Math.floor(cy / TS) - 1);
  const right = Math.min(D.W - 1, Math.ceil((cx + game.viewW) / TS) + 1), bottom = Math.min(D.H - 1, Math.ceil((cy + game.viewH) / TS) + 1);
  drawWorldChunks(g, D, left, top, right, bottom);
  drawWorldAnimations(g, D, game, left, top, right, bottom);
  drawSurvivalCamps(g, D, game, left, top, right, bottom);
  drawWorldLighting(g, game, cx, cy);
  const inView = (x, y, margin = 50) => x > cx - margin && x < cx + game.viewW + margin && y > cy - margin && y < cy + game.viewH + margin;
  for (const d of game.drops) if (inView(d.x, d.y, 50)) drawGround(g, d, game.time);
  game.drawFields(g, 'ground');
  game.drawHazards(g, 'ground');
  for (const tg of game.telegraphs) game.drawTelegraph(g, tg);
  const list = [];
  for (const e of game.enemies) if (!e.dead && inView(e.x, e.y, 60)) list.push({ y: e.y, entity: e });
  for (const n of game.npcs || []) if (inView(n.x, n.y, 70)) list.push({ y: n.y, entity: n });
  for (const f of game.fields) if (f.stand && inView(f.x, f.y, 80)) list.push({ y: f.y, entity: f });
  list.push({ y: p.y, entity: p });
  const highProps = D.highPropsByChunk ? collectChunkProps(D.highPropsByChunk, D, left, top, right, bottom) : D.highProps || [];
  for (const prop of highProps) if (inView(prop.x + prop.width * .5, prop.sortY, Math.max(prop.width, prop.height))) list.push({ y: prop.sortY, prop });
  list.sort((a, b) => a.y - b.y);
  for (const item of list) { if (item.prop) drawTallProp(g, item.prop, game.time); else item.entity.draw(g); }
  for (const pr of game.projectiles) if (inView(pr.x, pr.y, 30)) game.drawProjectile(g, pr);
  game.drawHazards(g, 'top');
  game.drawFields(g, 'top');
  for (const f of game.effects) game.drawEffect(g, f);
  game.drawParticles(g, inView);
}

const minimapCaches = new WeakMap();

function hexRgb(hex) {
  const value = (hex || '#d8b57b').replace('#', ''), full = value.length === 3 ? value.split('').map(c => c + c).join('') : value;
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
    else if (tile === WORLD_TILE.LAVA || tile === WORLD_TILE.CRATER_RIM) rgb = lavaRgb;
    else if ([WORLD_TILE.ROAD, WORLD_TILE.BRIDGE, WORLD_TILE.FORD, WORLD_TILE.PLAZA].includes(tile)) rgb = roadRgb;
    else if ([WORLD_TILE.RUIN, WORLD_TILE.BASALT].includes(tile)) rgb = ruinRgb;
    const i = index * 4; pixels[i] = rgb[0]; pixels[i + 1] = rgb[1]; pixels[i + 2] = rgb[2]; pixels[i + 3] = 255;
  }
  baseCtx.putImageData(baseImage, 0, 0);
  const savedCanvas = document.createElement('canvas'), provisionalCanvas = document.createElement('canvas');
  savedCanvas.width = provisionalCanvas.width = D.W; savedCanvas.height = provisionalCanvas.height = D.H;
  const savedCtx = savedCanvas.getContext('2d'), provisionalCtx = provisionalCanvas.getContext('2d');
  const savedImage = savedCtx.createImageData(D.W, D.H), provisionalImage = provisionalCtx.createImageData(D.W, D.H);
  return { baseCanvas, baseImage, savedCanvas, savedCtx, savedImage, provisionalCanvas, provisionalCtx, provisionalImage, exploredCount: 0, savedRevision: -1 };
}

function updateExplorationImage(D, cache) {
  const tiles = D.exploredTiles || [];
  const base = cache.baseImage.data, saved = cache.savedImage.data, provisional = cache.provisionalImage.data;
  if (cache.savedRevision !== (D.savedRevision || 0)) {
    saved.fill(0); provisional.fill(0);
    for (let index = 0; index < D.explored.length; index++) {
      if (!D.explored[index]) continue;
      const i = index * 4, x = index % D.W, y = Math.floor(index / D.W);
      if (D.savedExplored && D.savedExplored[index]) {
        saved[i] = Math.min(255, base[i] * .58 + 48); saved[i + 1] = Math.min(255, base[i + 1] * .78 + 45); saved[i + 2] = Math.min(255, base[i + 2] * .88 + 60); saved[i + 3] = 255;
      } else {
        const stripe = (x + y * 2) % 4 === 0;
        provisional[i] = stripe ? 226 : 150; provisional[i + 1] = stripe ? 203 : 157; provisional[i + 2] = stripe ? 142 : 111; provisional[i + 3] = 230;
      }
    }
    cache.savedCtx.putImageData(cache.savedImage, 0, 0); cache.provisionalCtx.putImageData(cache.provisionalImage, 0, 0);
    cache.exploredCount = tiles.length; cache.savedRevision = D.savedRevision || 0; return;
  }
  if (cache.exploredCount >= tiles.length) return;
  let minX = D.W, minY = D.H, maxX = -1, maxY = -1;
  for (let n = cache.exploredCount; n < tiles.length; n++) {
    const index = tiles[n], x = index % D.W, y = Math.floor(index / D.W), i = index * 4;
    if (D.savedExplored && D.savedExplored[index]) {
      saved[i] = Math.min(255, base[i] * .58 + 48); saved[i + 1] = Math.min(255, base[i + 1] * .78 + 45); saved[i + 2] = Math.min(255, base[i + 2] * .88 + 60); saved[i + 3] = 255;
    } else {
      const stripe = (x + y * 2) % 4 === 0;
      provisional[i] = stripe ? 226 : 150; provisional[i + 1] = stripe ? 203 : 157; provisional[i + 2] = stripe ? 142 : 111; provisional[i + 3] = 230;
    }
    minX = Math.min(minX, x); minY = Math.min(minY, y); maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
  }
  cache.exploredCount = tiles.length;
  if (maxX >= minX) {
    cache.savedCtx.putImageData(cache.savedImage, 0, 0, minX, minY, maxX - minX + 1, maxY - minY + 1);
    cache.provisionalCtx.putImageData(cache.provisionalImage, 0, 0, minX, minY, maxX - minX + 1, maxY - minY + 1);
  }
}

export function drawWorldMinimap(g, size, game, big = false) {
  const D = game.dungeon, p = game.player; let cache = minimapCaches.get(D);
  if (!cache) { cache = createMinimapCache(D); minimapCaches.set(D, cache); }
  updateExplorationImage(D, cache);
  const span = Math.min(D.W, D.H, SURVIVAL_CONFIG.minimapViewTiles), px = p.x / TS, py = p.y / TS;
  const sourceX = big ? 0 : clamp(Math.floor(px - span / 2), 0, D.W - span), sourceY = big ? 0 : clamp(Math.floor(py - span / 2), 0, D.H - span);
  g.clearRect(0, 0, size, size); g.fillStyle = '#080910'; g.fillRect(0, 0, size, size); g.imageSmoothingEnabled = false;
  const sourceW = big ? D.W : span, sourceH = big ? D.H : span, scale = big ? size / D.W : size / span;
  g.drawImage(cache.savedCanvas, sourceX, sourceY, sourceW, sourceH, 0, 0, sourceW * scale, sourceH * scale);
  g.drawImage(cache.provisionalCanvas, sourceX, sourceY, sourceW, sourceH, 0, 0, sourceW * scale, sourceH * scale);
  // Pontos de interesse só entram no mapa depois que o tile correspondente foi explorado.
  const known = (tx, ty) => D.inb(tx, ty) && !!D.explored[D.idx(tx, ty)];
  g.save(); g.globalAlpha = .95;
  for (const lm of (D.landmarks || [])) if (known(lm.tx, lm.ty)) { const lx = (lm.tx - sourceX + .5) * scale, ly = (lm.ty - sourceY + .5) * scale; g.fillStyle = D.landmarkState?.has(lm.id) ? '#7fdfff' : '#fff0a6'; g.beginPath(); g.arc(lx, ly, Math.max(2, scale * 1.2), 0, Math.PI * 2); g.fill(); }
  for (const sh of (D.sanctuaries || [])) if (known(Math.floor(sh.x / TS), Math.floor(sh.y / TS))) { const sx = (sh.x / TS - sourceX) * scale, sy = (sh.y / TS - sourceY) * scale; g.fillStyle = '#d89cff'; g.beginPath(); g.arc(sx, sy, Math.max(2, scale * 1), 0, Math.PI * 2); g.fill(); }
  g.restore();
  if (game.hideMapHero) return;
  const markerX = (px - sourceX) * scale, markerY = (py - sourceY) * scale;
  g.save(); g.beginPath(); g.rect(0, 0, size, size); g.clip(); g.fillStyle = '#fff'; g.beginPath(); g.arc(markerX, markerY, Math.max(2, scale * 0.8), 0, Math.PI * 2); g.fill();
  const camX = (game.cam?.x ?? p.x - game.viewW / 2) / TS, camY = (game.cam?.y ?? p.y - game.viewH / 2) / TS;
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.strokeRect((camX - sourceX) * scale, (camY - sourceY) * scale, game.viewW / TS * scale, game.viewH / TS * scale); g.restore();
}
