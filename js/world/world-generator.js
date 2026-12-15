import { RNG } from '../core/utils.js';
import { REALMS, SURVIVAL_CONFIG, WORLD_SEED } from './world-data.js';

export const WORLD_TILE = { VOID: 0, GROUND: 1, ROAD: 2, WATER: 3, BRIDGE: 4, LAVA: 5, RUIN: 6, ISLAND: 7 };

const hash = (x, y) => { let h = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y ^ 0xc2b2ae35, 0x27d4eb2f); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const nearRoad = (x, y, c, width = 3) => Math.abs(x - c) <= width || Math.abs(y - c) <= width;

export function generateWorld(seed = WORLD_SEED) {
  const W = SURVIVAL_CONFIG.width, H = SURVIVAL_CONFIG.height, N = W * H, cx = W >> 1, cy = H >> 1;
  const terrain = new Uint8Array(N), regions = new Uint8Array(N), rng = new RNG(seed >>> 0);
  const realmById = { crossroads: 0, air: 1, water: 2, earth: 3, fire: 4 };
  const realmAt = (x, y) => {
    const dx = x - cx, dy = y - cy;
    if (Math.hypot(dx, dy) < 34) return REALMS.crossroads;
    if (dy < 0 && Math.abs(dx) < Math.abs(dy) * 1.28) return REALMS.air;
    if (dx < 0 && Math.abs(dy) < Math.abs(dx) * 1.28) return REALMS.water;
    if (dx > 0 && Math.abs(dy) < Math.abs(dx) * 1.28) return REALMS.earth;
    return REALMS.fire;
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, r = realmAt(x, y); regions[i] = realmById[r.id];
    let t = WORLD_TILE.GROUND;
    if (r.id === 'air') t = WORLD_TILE.ISLAND;
    if (r.id === 'water') {
      const river = Math.abs(x - (67 + Math.sin(y * .055) * 14)) < 7 || Math.abs(y - (257 + Math.sin(x * .047) * 15)) < 6;
      if (river && Math.hypot(x - cx, y - cy) > 34) t = WORLD_TILE.WATER;
    }
    if (r.id === 'fire') {
      const lava = Math.abs(y - (302 + Math.sin(x * .08) * 13)) < 3 || Math.abs(x - (273 + Math.sin(y * .06) * 12)) < 3;
      if (lava) t = WORLD_TILE.LAVA;
    }
    if (r.id === 'earth' && hash(x, y) > .975) t = WORLD_TILE.RUIN;
    const road = nearRoad(x, y, cx, 3) || nearRoad(y, x, cy, 3);
    if (road && t !== WORLD_TILE.RUIN) t = (t === WORLD_TILE.WATER ? WORLD_TILE.BRIDGE : WORLD_TILE.ROAD);
    if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3) t = WORLD_TILE.VOID;
    terrain[i] = t;
  }
  // A few fixed clearings make each heart readable without random generation cost.
  const clear = (x0, y0, rw, rh, value = WORLD_TILE.GROUND) => { for (let y = y0; y < y0 + rh; y++) for (let x = x0; x < x0 + rw; x++) if (x > 3 && y > 3 && x < W - 3 && y < H - 3) terrain[y * W + x] = value; };
  clear(cx - 18, cy - 18, 36, 36, WORLD_TILE.ROAD);
  clear(cx - 4, 4, 8, 28, WORLD_TILE.ROAD); clear(cx - 4, H - 32, 8, 28, WORLD_TILE.ROAD);
  clear(4, cy - 4, 28, 8, WORLD_TILE.ROAD); clear(W - 32, cy - 4, 28, 8, WORLD_TILE.ROAD);
  // Consume a deterministic sequence so future decorative passes can extend safely.
  for (let i = 0; i < 16; i++) rng.next();
  return { W, H, terrain, regions, seed: seed >>> 0, start: { x: (cx + .5) * 32, y: (cy + .5) * 32 } };
}
