import { DIRS8, clamp } from '../core/utils.js';
import { TS } from '../dungeon/tiles.js';
import { REALMS, SANCTUARY_TILES, SURVIVAL_CONFIG, WORLD_LAYOUT_VERSION, WORLD_SEED } from './world-data.js';
import { packBits, unpackBits } from '../core/encoding.js';
import { generateWorld, WORLD_TILE } from './world-generator.js';
import { generateSurvivalCamps } from './survival-camps.js';

const REALM_IDS = ['crossroads', 'air', 'water', 'earth', 'fire'];

export class OpenWorld {
  constructor(seed = WORLD_SEED) {
    const map = generateWorld(seed); Object.assign(this, map);
    this.isOpenWorld = true; this.seed = seed >>> 0; this.chunkSize = SURVIVAL_CONFIG.chunkSize; this.theme = { dark: '0,0,0', light: '218,190,155' };
    this.tiles = this.terrain; this.locked = new Uint8Array(this.W * this.H); this.explored = new Uint8Array(this.W * this.H);
    this.visible = new Uint32Array(this.W * this.H); this.stamp = 1; this.flow = new Int16Array(this.W * this.H).fill(-1); this.queue = new Int32Array((SURVIVAL_CONFIG.flowWindow + 1) ** 2);
    this.exploredTiles = []; this.savedExplored = new Uint8Array(this.W * this.H); this.savedRevision = 0; this.landmarks = this.landmarks || []; this.landmarkState = new Set();
    this.sanctuaries = REALM_IDS.map(id => { const tile = SANCTUARY_TILES[id]; return { id, x: (tile.x + 0.5) * TS, y: (tile.y + 0.5) * TS, name: 'Santuário de ' + REALMS[id].name }; });
    this.doors = []; this.chests = []; this.torches = []; this.spawns = []; this.secrets = []; this.stairs = null; this.portal = null; this.rooms = [];
    this.minimapDirty = true; this.rev = 0; this.chunkCache = new Map(); this.chunkCacheLimit = 64; this.chunkJob = null; this.startRoom = null;
    this.camps = generateSurvivalCamps(this);
    this.prerender();
  }
  idx(x, y) { return y * this.W + x; }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
  get(x, y) { return this.inb(x, y) ? this.terrain[this.idx(x, y)] : WORLD_TILE.VOID; }
  solid(x, y) {
    if (!this.inb(x, y)) return true;
    const i = this.idx(x, y), t = this.terrain[i];
    return t === WORLD_TILE.VOID || t === WORLD_TILE.WATER || !!this.propBlocks?.[i];
  }
  solidAt(px, py) { return this.solid(Math.floor(px / TS), Math.floor(py / TS)); }
  walkable(x, y) { return this.inb(x, y) && !this.solid(x, y) && !this.locked[this.idx(x, y)]; }
  isLavaTile(x, y) { return this.inb(x, y) && this.get(x, y) === WORLD_TILE.LAVA; }
  isLavaAt(px, py) { return this.isLavaTile(Math.floor(px / TS), Math.floor(py / TS)); }
  walkableFor(x, y, allowLava = false) { return this.walkable(x, y) && (allowLava || !this.isLavaTile(x, y)); }
  lavaCollides(x, y, r) {
    const x0 = Math.floor((x - r) / TS), x1 = Math.floor((x + r) / TS), y0 = Math.floor((y - r) / TS), y1 = Math.floor((y + r) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.isLavaTile(tx, ty)) {
      const cx = clamp(x, tx * TS, tx * TS + TS), cy = clamp(y, ty * TS, ty * TS + TS);
      if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true;
    }
    return false;
  }
  collidesFor(actor, x, y, r) {
    if (this.collides(x, y, r)) return true;
    return !!(this.isOpenWorld && actor?.isEnemy && !actor.isBoss && !actor.lavaImmune && this.lavaCollides(x, y, r));
  }
  lineCrossesLava(x0, y0, x1, y1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 8));
    for (let i = 0; i <= n; i++) { const k = i / n; if (this.isLavaAt(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) return true; }
    return false;
  }
  isVisible(tx, ty) { return this.inb(tx, ty) && this.visible[this.idx(tx, ty)] === this.stamp; }
  isVisibleAt(px, py) { return this.isVisible(Math.floor(px / TS), Math.floor(py / TS)); }
  computeFOV(px, py) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    this.stamp++; if (this.stamp === 0xffffffff) { this.visible.fill(0); this.stamp = 1; }
    const r = SURVIVAL_CONFIG.visionTiles, exploredBefore = this.exploredTiles.length;
    for (let y = Math.max(0, ty - r); y <= Math.min(this.H - 1, ty + r); y++) for (let x = Math.max(0, tx - r); x <= Math.min(this.W - 1, tx + r); x++) {
      if (Math.hypot(x - tx, y - ty) <= r) { const i = this.idx(x, y); this.visible[i] = this.stamp; if (!this.explored[i]) { this.explored[i] = 1; this.exploredTiles.push(i); } }
    }
    if (this.exploredTiles.length !== exploredBefore) this.minimapDirty = true;
  }
  computeFlow(sx, sy) {
    this.flow.fill(-1); const r = Math.floor(SURVIVAL_CONFIG.flowWindow / 2); const x0 = Math.max(0, sx - r), y0 = Math.max(0, sy - r), x1 = Math.min(this.W - 1, sx + r), y1 = Math.min(this.H - 1, sy + r);
    let h = 0, t = 0; if (!this.walkable(sx, sy)) return; const start = this.idx(sx, sy); this.flow[start] = 0; this.queue[t++] = start;
    while (h < t) { const i = this.queue[h++], x = i % this.W, y = Math.floor(i / this.W), d = this.flow[i]; if (d >= r) continue;
      for (const [dx, dy] of DIRS8) { const nx = x + dx, ny = y + dy; if (nx < x0 || nx > x1 || ny < y0 || ny > y1 || !this.walkableFor(nx, ny)) continue; const ni = this.idx(nx, ny); if (this.flow[ni] >= 0) continue; if (dx && dy && (!this.walkableFor(x + dx, y) || !this.walkableFor(x, y + dy))) continue; this.flow[ni] = d + 1; this.queue[t++] = ni; }
    }
  }
  flowNext(px, py) { const tx = Math.floor(px / TS), ty = Math.floor(py / TS); if (!this.inb(tx, ty)) return null; const cur = this.flow[this.idx(tx, ty)]; if (cur <= 0) return null; let best = null, val = cur; for (const [dx, dy] of DIRS8) { const x = tx + dx, y = ty + dy; if (!this.inb(x, y) || !this.walkableFor(x, y)) continue; const v = this.flow[this.idx(x, y)]; if (v >= 0 && v < val) { val = v; best = [x, y]; } } return best ? { x: (best[0] + .5) * TS, y: (best[1] + .5) * TS } : null; }
  los(x0, y0, x1, y1) { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / (TS / 3)); for (let i = 1; i < n; i++) { const k = i / n; if (this.solidAt(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) return false; } return true; }
  collides(x, y, r) { const x0 = Math.floor((x - r) / TS), x1 = Math.floor((x + r) / TS), y0 = Math.floor((y - r) / TS), y1 = Math.floor((y + r) / TS); for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.solid(tx, ty)) { const cx = clamp(x, tx * TS, tx * TS + TS), cy = clamp(y, ty * TS, ty * TS + TS); if ((x - cx) ** 2 + (y - cy) ** 2 < r * r) return true; } return false; }
  realmAt(tx, ty) { return REALM_IDS[this.regions[this.inb(tx, ty) ? this.idx(tx, ty) : 0]] || 'crossroads'; }
  realm(tx, ty) { return REALMS[this.realmAt(tx, ty)]; }
  pois() { return REALM_IDS.map(id => { const r = this.regionCenter(id); return { id: 'heart:' + id, tx: r.x, ty: r.y, name: 'Santuário de ' + REALMS[id].name }; }); }
  regionCenter(id) { const c = { crossroads: [192, 192], air: [192, 64], water: [64, 192], earth: [320, 192], fire: [192, 320] }[id] || [192, 192]; return { x: c[0], y: c[1] }; }

  loadSavedExploration(entry) {
    if (!entry || entry.worldSeed !== this.seed || entry.layoutVersion !== WORLD_LAYOUT_VERSION) return false;
    const bits = unpackBits(entry.packBits, this.explored.length); if (!bits) return false;
    this.savedExplored.set(bits); this.explored.set(bits); this.exploredTiles = [];
    for (let i = 0; i < bits.length; i++) if (bits[i]) this.exploredTiles.push(i);
    this.landmarkState = new Set(Array.isArray(entry.landmarks) ? entry.landmarks : []); this.savedRevision++; this.minimapDirty = true; return true;
  }
  savedExplorationEntry() { return { key: 'survival:world', worldSeed: this.seed, layoutVersion: WORLD_LAYOUT_VERSION, packBits: packBits(this.savedExplored), landmarks: Array.from(this.landmarkState).slice(0, 64) }; }

  prerender() {}
}
