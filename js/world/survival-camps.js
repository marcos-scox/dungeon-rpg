import { RNG } from '../core/utils.js';
import { TS } from '../dungeon/tiles.js';
import { REALMS, REALM_ORDER, SANCTUARY_TILES, SURVIVAL_CONFIG } from './world-data.js';
import { WORLD_TILE } from './world-generator.js';

function squareWalkable(world, tx, ty) {
  let count = 0;
  for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) {
    if (world.walkableFor(x, y)) count++;
  }
  return count;
}

function sanctuaryClear(world, tx, ty) {
  return Object.values(SANCTUARY_TILES).every(s => Math.hypot(tx - s.x, ty - s.y) >= SURVIVAL_CONFIG.campShrineClearance);
}

export function survivalCampSize(realmDanger, roll = 0) {
  return Math.max(SURVIVAL_CONFIG.campSizeMin, Math.min(SURVIVAL_CONFIG.campSizeMax,
    SURVIVAL_CONFIG.campSizeMin + Math.floor(Math.max(0, realmDanger) / 2) + (roll ? 1 : 0)));
}

export function generateSurvivalCamps(world) {
  const rng = new RNG((world.seed ^ 0x6C41A115) >>> 0);
  const camps = [];
  const start = world.start || { x: (world.W >> 1) * TS, y: (world.H >> 1) * TS };
  const startTx = Math.floor(start.x / TS), startTy = Math.floor(start.y / TS);
  const spacing = SURVIVAL_CONFIG.campSpacing;
  let serial = 0;
  for (let gy = 0; gy < world.H; gy += spacing) for (let gx = 0; gx < world.W; gx += spacing) {
    for (let attempt = 0; attempt < 14; attempt++) {
      const tx = Math.max(3, Math.min(world.W - 4, gx + rng.int(2, spacing - 3)));
      const ty = Math.max(3, Math.min(world.H - 4, gy + rng.int(2, spacing - 3)));
      const tile = world.get(tx, ty);
      if (!world.walkableFor(tx, ty) || [WORLD_TILE.BRIDGE, WORLD_TILE.FORD, WORLD_TILE.PLAZA].includes(tile)) continue;
      if (Math.hypot(tx - startTx, ty - startTy) < SURVIVAL_CONFIG.campSafeRadius || !sanctuaryClear(world, tx, ty)) continue;
      if (squareWalkable(world, tx, ty) < 18) continue;
      if (camps.some(c => Math.hypot(c.tx - tx, c.ty - ty) < SURVIVAL_CONFIG.campMinGap)) continue;
      const realmId = world.realmAt(tx, ty);
      const realmDanger = REALMS[realmId]?.danger || 0;
      camps.push({
        id: `camp:${serial++}`,
        tx, ty, x: (tx + .5) * TS, y: (ty + .5) * TS,
        realmId, danger: realmDanger, size: survivalCampSize(realmDanger, rng.int(0, 1)), seed: rng.int(0, 0x7fffffff),
      });
      break;
    }
  }
  return camps;
}
