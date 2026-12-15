import { RNG } from '../core/utils.js';
import { SURVIVAL_CONFIG, WORLD_SEED } from './world-data.js';

export const WORLD_TILE = {
  VOID: 0, GROUND: 1, ROAD: 2, WATER: 3, BRIDGE: 4, LAVA: 5, RUIN: 6, ISLAND: 7, FORD: 8, BASALT: 9, CRATER_RIM: 10, PLAZA: 11,
};

const TILE_REALM = { crossroads: 0, air: 1, water: 2, earth: 3, fire: 4 };
const SECTOR_REALM = ['earth', 'fire', 'water', 'air'];
const TAU = Math.PI * 2;
const AIR_ISLANDS = [
  [192, 61, 28, 19], [159, 78, 12, 10], [222, 77, 13, 11], [174, 112, 16, 12],
  [214, 117, 15, 12], [192, 143, 17, 11], [151, 43, 12, 10], [232, 43, 11, 9], [196, 91, 8, 7],
];
const hash = (x, y) => { let h = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(y ^ 0xc2b2ae35, 0x27d4eb2f); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const angleDistance = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
const smooth = t => t * t * (3 - 2 * t);

function valueNoise(x, y, scale) {
  const fx = x / scale, fy = y / scale, x0 = Math.floor(fx), y0 = Math.floor(fy);
  const u = smooth(fx - x0), v = smooth(fy - y0);
  const top = hash(x0, y0) * (1 - u) + hash(x0 + 1, y0) * u;
  const bottom = hash(x0, y0 + 1) * (1 - u) + hash(x0 + 1, y0 + 1) * u;
  return top * (1 - v) + bottom * v;
}

function realmWarp(x, y) {
  return (valueNoise(x, y, 38) - 0.5) * 0.22 + (valueNoise(x + 29, y - 17, 13) - 0.5) * 0.12;
}

function islandAt(x, y) {
  for (const [cx, cy, rx, ry] of AIR_ISLANDS) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) return true;
  return false;
}

function realmFor(x, y, cx, cy) {
  const dx = x - cx, dy = y - cy, radius = Math.hypot(dx, dy);
  const hubEdge = 34 + Math.sin(x * 0.12) * Math.sin(y * 0.095) * 2.2 + Math.sin((x + y) * 0.07) * 1.4;
  if (radius <= hubEdge) return 'crossroads';
  const angle = Math.atan2(dy, dx);
  const warp = realmWarp(x, y);
  const sector = Math.floor(((angle + Math.PI / 4 + warp + TAU * 2) % TAU) / (Math.PI / 2));
  return SECTOR_REALM[sector];
}

function markPath(terrain, W, H, points, radius, realmAt, ford = false) {
  for (let n = 1; n < points.length; n++) {
    const [ax, ay] = points[n - 1], [bx, by] = points[n];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) * 1.4));
    for (let s = 0; s <= steps; s++) {
      const x = ax + (bx - ax) * s / steps, y = ay + (by - ay) * s / steps;
      for (let oy = -radius; oy <= radius; oy++) for (let ox = -radius; ox <= radius; ox++) {
        if (ox * ox + oy * oy > radius * radius + 0.55) continue;
        const tx = Math.round(x + ox), ty = Math.round(y + oy);
        if (tx < 3 || ty < 3 || tx >= W - 3 || ty >= H - 3) continue;
        const i = ty * W + tx, tile = terrain[i], realm = realmAt(tx, ty);
        if (tile === WORLD_TILE.WATER) terrain[i] = ford && (ox === 0 || oy === 0) ? WORLD_TILE.FORD : WORLD_TILE.BRIDGE;
        else if (tile === WORLD_TILE.VOID || realm === 'air') terrain[i] = WORLD_TILE.BRIDGE;
        else if (tile === WORLD_TILE.LAVA) terrain[i] = WORLD_TILE.BRIDGE;
        else if (tile !== WORLD_TILE.CRATER_RIM) terrain[i] = WORLD_TILE.ROAD;
      }
    }
  }
}

function curve(start, end, bend, samples = 30) {
  const points = [];
  for (let i = 0; i <= samples; i++) {
    const t = i / samples, s = Math.sin(Math.PI * t);
    points.push([start[0] + (end[0] - start[0]) * t + bend[0] * s, start[1] + (end[1] - start[1]) * t + bend[1] * s]);
  }
  return points;
}

export function generateWorld(seed = WORLD_SEED) {
  const W = SURVIVAL_CONFIG.width, H = SURVIVAL_CONFIG.height, N = W * H, cx = W >> 1, cy = H >> 1;
  const terrain = new Uint8Array(N), regions = new Uint8Array(N), transitions = new Uint8Array(N), rng = new RNG(seed >>> 0);
  const realmAt = (x, y) => realmFor(x, y, cx, cy);

  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, realm = realmAt(x, y), r = Math.hypot(x - cx, y - cy), a = Math.atan2(y - cy, x - cx);
    regions[i] = TILE_REALM[realm];
    let tile = WORLD_TILE.GROUND;
    if (realm === 'air') tile = islandAt(x, y) ? WORLD_TILE.ISLAND : WORLD_TILE.VOID;
    if (realm === 'water') {
      const vertical = Math.abs(x - (83 + Math.sin(y * 0.036) * 13 + Math.sin(y * 0.091) * 3)) < 2.5;
      const horizontal = Math.abs(y - (246 + Math.sin(x * 0.041) * 13 + Math.sin(x * 0.083) * 3)) < 2.2 && x < 145;
      const lakeA = ((x - 41) / 12) ** 2 + ((y - 146) / 9) ** 2 < 1;
      const lakeB = ((x - 112) / 13) ** 2 + ((y - 221) / 10) ** 2 < 1;
      const lakeC = ((x - 42) / 10) ** 2 + ((y - 273) / 12) ** 2 < 1;
      if (vertical || horizontal || lakeA || lakeB || lakeC) tile = WORLD_TILE.WATER;
    }
    if (realm === 'fire') {
      const lavaRiver = Math.abs(y - (292 + Math.sin(x * 0.042) * 14 + Math.sin(x * 0.093) * 3)) < 2.2;
      const lavaBranch = Math.abs(x - (236 + Math.sin(y * 0.049) * 11)) < 1.7 && y > 220;
      const pool = ((x - 245) / 11) ** 2 + ((y - 334) / 7) ** 2 < 1;
      if (lavaRiver || lavaBranch || pool) tile = WORLD_TILE.LAVA;
      else if (hash(x, y) > 0.89 && r > 45) tile = WORLD_TILE.BASALT;
    }
    if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3) tile = WORLD_TILE.VOID;
    const warpedAngle = a + realmWarp(x, y);
    const boundaryAngle = Math.PI / 4 + Math.round((warpedAngle - Math.PI / 4) / (Math.PI / 2)) * Math.PI / 2;
    const boundaryDist = angleDistance(warpedAngle, boundaryAngle) * Math.max(35, r);
    if (r > 28 && (boundaryDist < 7.5 || Math.abs(r - 34) < 4.5)) transitions[i] = Math.round(255 * (1 - Math.min(boundaryDist, Math.abs(r - 34)) / 8));
    terrain[i] = tile;
  }

  // Rotas sinuosas, trilhas secundárias e bifurcações. Pontes são colocadas sobre água e vazio.
  const paths = [
    { a: [192, 192], b: [192, 37], bend: [9, 0], r: 3 },
    { a: [192, 192], b: [35, 192], bend: [0, 13], r: 3 },
    { a: [192, 192], b: [348, 192], bend: [0, -10], r: 3 },
    { a: [192, 192], b: [192, 350], bend: [-11, 0], r: 3 },
    { a: [190, 178], b: [168, 111], bend: [-11, -3], r: 1 },
    { a: [198, 177], b: [221, 117], bend: [9, 3], r: 1 },
    { a: [178, 191], b: [112, 168], bend: [-4, -9], r: 1 },
    { a: [179, 201], b: [111, 225], bend: [-5, 8], r: 1 },
    { a: [211, 187], b: [278, 158], bend: [4, -9], r: 1 },
    { a: [214, 200], b: [278, 229], bend: [5, 8], r: 1 },
    { a: [185, 212], b: [163, 277], bend: [-9, 3], r: 1 },
    { a: [200, 212], b: [220, 278], bend: [8, -3], r: 1 },
    { a: [177, 187], b: [145, 183], bend: [-4, -5], r: 1 },
  ];
  for (let i = 0; i < paths.length; i++) {
    const p = paths[i]; markPath(terrain, W, H, curve(p.a, p.b, p.bend), p.r, realmAt, i > 3);
  }

  // Travessias rasas adicionais cruzam os rios de Maréluz sem criar becos sem saída.
  for (const p of [
    { a: [24, 158], b: [140, 158], bend: [0, 3] },
    { a: [23, 231], b: [141, 231], bend: [0, -4] },
    { a: [90, 207], b: [90, 279], bend: [2, 0] },
  ]) markPath(terrain, W, H, curve(p.a, p.b, p.bend, 24), 1, realmAt, true);

  // Praças de combate abertas nos cinco corações do mundo.
  const clearings = [
    [192, 192, 10, 'crossroads'], [192, 62, 12, 'air'], [64, 192, 11, 'water'], [320, 192, 11, 'earth'], [192, 320, 11, 'fire'],
  ];
  for (const [x0, y0, radius, realm] of clearings) for (let y = y0 - radius; y <= y0 + radius; y++) for (let x = x0 - radius; x <= x0 + radius; x++) {
    if (x < 3 || y < 3 || x >= W - 3 || y >= H - 3 || Math.hypot(x - x0, y - y0) > radius) continue;
    if (realmAt(x, y) !== realm) continue;
    const i = y * W + x;
    terrain[i] = realm === 'air' ? WORLD_TILE.ISLAND : realm === 'crossroads' ? WORLD_TILE.ROAD : WORLD_TILE.GROUND;
  }
  // Reapply the central crossroads so every main route begins on a broad plaza.
  for (let y = cy - 10; y <= cy + 10; y++) for (let x = cx - 10; x <= cx + 10; x++) if (Math.hypot(x - cx, y - cy) <= 10) terrain[y * W + x] = WORLD_TILE.ROAD;
  for (let y = cy - 5; y <= cy + 5; y++) for (let x = cx - 5; x <= cx + 5; x++) if (Math.hypot(x - cx, y - cy) <= 5) terrain[y * W + x] = WORLD_TILE.PLAZA;

  // Dezenas de crateras; o anel é basaltoso e o interior de lava continua caminhável.
  const craters = [];
  for (let attempt = 0; attempt < 2200 && craters.length < 32; attempt++) {
    const x = rng.int(112, 272), y = rng.int(218, 370), radius = rng.int(2, 4);
    if (realmAt(x, y) !== 'fire' || terrain[y * W + x] === WORLD_TILE.ROAD || terrain[y * W + x] === WORLD_TILE.BRIDGE) continue;
    if (craters.some(c => Math.hypot(c.x - x, c.y - y) < c.r + radius + 2)) continue;
    let valid = true;
    for (let oy = -radius - 1; oy <= radius + 1; oy++) for (let ox = -radius - 1; ox <= radius + 1; ox++) {
      const tx = x + ox, ty = y + oy;
      if (tx < 3 || ty < 3 || tx >= W - 3 || ty >= H - 3 || realmAt(tx, ty) !== 'fire' || terrain[ty * W + tx] === WORLD_TILE.ROAD || terrain[ty * W + tx] === WORLD_TILE.BRIDGE) valid = false;
    }
    if (!valid) continue;
    for (let oy = -radius; oy <= radius; oy++) for (let ox = -radius; ox <= radius; ox++) {
      const d = Math.hypot(ox, oy), i = (y + oy) * W + x + ox;
      if (d < radius - 0.7) terrain[i] = WORLD_TILE.LAVA;
      else if (d < radius + 0.2) terrain[i] = WORLD_TILE.CRATER_RIM;
    }
    craters.push({ x, y, r: radius });
  }

  const props = [], propBlocks = new Uint8Array(N), lowPropsByChunk = new Map(), highProps = [];
  const addProp = (type, tx, ty, w = 1, h = 1, options = {}) => {
    if (tx < 4 || ty < 4 || tx + w >= W - 3 || ty + h >= H - 3) return null;
    const realm = realmAt(tx + Math.floor(w / 2), ty + h - 1);
    if (options.realm && realm !== options.realm) return null;
    for (let oy = 0; oy < h; oy++) for (let ox = 0; ox < w; ox++) {
      const x = tx + ox, y = ty + oy, i = y * W + x, tile = terrain[i];
      if (realmAt(x, y) !== realm) return null;
      if (options.low && ((tile === WORLD_TILE.VOID && !options.overVoid) || (tile === WORLD_TILE.WATER && !options.overWater))) return null;
      if (tile === WORLD_TILE.ROAD || tile === WORLD_TILE.BRIDGE || tile === WORLD_TILE.FORD) return null;
      if (options.solid && (tile === WORLD_TILE.VOID || tile === WORLD_TILE.WATER || propBlocks[i])) return null;
      if (!options.low && propBlocks[i]) return null;
    }
    const p = { type, tx, ty, w, h, realm, x: tx * 32, y: ty * 32, width: w * 32, height: h * 32,
      sortY: (ty + h) * 32, solid: !!options.solid, low: !!options.low, seed: Math.floor(rng.next() * 0x7fffffff), variant: options.variant || 0 };
    props.push(p);
    if (p.solid) for (let oy = 0; oy < h; oy++) for (let ox = 0; ox < w; ox++) propBlocks[(ty + oy) * W + tx + ox] = 1;
    if (p.low) {
      const size = SURVIVAL_CONFIG.chunkSize;
      for (let cy = Math.floor(ty / size); cy <= Math.floor((ty + h - 1) / size); cy++) for (let cx = Math.floor(tx / size); cx <= Math.floor((tx + w - 1) / size); cx++) {
        const key = cx + ',' + cy;
        if (!lowPropsByChunk.has(key)) lowPropsByChunk.set(key, []);
        lowPropsByChunk.get(key).push(p);
      }
    } else highProps.push(p);
    return p;
  };

  // Quatro marcos baixos ladeiam a praça sem obstruir as estradas principais.
  for (const [x, y] of [[179, 182], [203, 182], [179, 198], [203, 198]]) {
    for (let oy = 0; oy < 2; oy++) for (let ox = 0; ox < 2; ox++) terrain[(y + oy) * W + x + ox] = WORLD_TILE.GROUND;
    addProp('lamp-stone', x, y, 1, 2, { realm: 'crossroads', solid: true });
  }

  // Estátuas marinhas monumentais: oito ou mais em volta do coração de Maréluz.
  const statueSites = [[65, 163], [45, 180], [79, 178], [36, 201], [82, 207], [58, 222], [102, 196], [33, 222], [96, 232], [44, 248], [118, 177], [24, 162]];
  let statues = 0;
  for (const [x, y] of statueSites) if (addProp('statue', x, y, 2, 3, { realm: 'water', solid: true })) statues++;
  for (let y = 130; y < 275 && statues < 8; y += 5) for (let x = 18; x < 142 && statues < 8; x += 5) {
    if (Math.hypot(x - 64, y - 192) > 62) continue;
    if (addProp('statue', x, y, 2, 3, { realm: 'water', solid: true })) statues++;
  }

  // Ruínas em dois pátios com corredores e vãos de entrada; os muros têm colisão própria.
  const wall = (x, y) => addProp('ruin-wall', x, y, 1, 1, { realm: 'earth', solid: true });
  for (let x = 284; x <= 324; x++) { if (x < 299 || x > 303) wall(x, 144); if (x < 310 || x > 314) wall(x, 170); }
  for (let y = 145; y < 170; y++) { if (y < 154 || y > 157) wall(284, y); if (y < 162 || y > 165) wall(324, y); }
  for (let x = 288; x <= 320; x++) if (x < 300 || x > 304) wall(x, 205);
  for (let y = 180; y < 205; y++) if (y < 190 || y > 194) wall(288, y);
  for (const [x, y] of [[290, 148], [317, 148], [289, 166], [319, 166], [294, 183], [311, 183], [314, 198]]) addProp('broken-column', x, y, 1, 2, { realm: 'earth', solid: true });
  for (const [x, y] of [[297, 157], [309, 157], [300, 190], [304, 190]]) addProp('stair', x, y, 3, 2, { realm: 'earth' });
  for (const [x, y] of [[305, 151], [315, 185], [293, 197]]) addProp('broken-statue', x, y, 2, 2, { realm: 'earth', solid: true });
  for (let i = 0; i < 28; i++) {
    const x = rng.int(278, 338), y = rng.int(137, 213);
    if (realmAt(x, y) === 'earth' && terrain[y * W + x] !== WORLD_TILE.ROAD) addProp('rubble', x, y, 1, 1, { realm: 'earth', low: true });
  }

  // Florestas de Maréluz e Ignara, rochedos e cristais que também funcionam como barreiras.
  const scatter = (realm, count, kinds) => {
    let placed = 0;
    for (let attempt = 0; attempt < count * 9 && placed < count; attempt++) {
      const x = rng.int(8, W - 9), y = rng.int(8, H - 9);
      if (realmAt(x, y) !== realm) continue;
      const tile = terrain[y * W + x];
      if (tile === WORLD_TILE.VOID || tile === WORLD_TILE.WATER || tile === WORLD_TILE.LAVA || tile === WORLD_TILE.ROAD || tile === WORLD_TILE.BRIDGE || tile === WORLD_TILE.FORD || tile === WORLD_TILE.CRATER_RIM) continue;
      const [type, w, h, low, solid] = rng.pick(kinds);
      if (addProp(type, x, y, w, h, { realm, low, solid })) placed++;
    }
  };
  scatter('water', 280, [['fern', 1, 1, true, false], ['flower', 1, 1, true, false], ['reed', 1, 1, true, false], ['moss-rock', 1, 1, true, false], ['mangrove', 1, 2, false, true]]);
  scatter('earth', 132, [['rubble', 1, 1, true, false], ['broken-column', 1, 2, false, true], ['rock', 1, 1, true, false], ['broken-statue', 2, 2, false, true]]);
  scatter('fire', 128, [['basalt-rock', 1, 1, true, false], ['burnt-tree', 1, 2, false, true], ['ember-vent', 1, 1, true, false], ['charred-stump', 1, 1, true, true]]);
  scatter('air', 78, [['crystal', 1, 2, false, true], ['energy-pillar', 1, 3, false, true], ['wind-flower', 1, 1, true, false], ['cloud', 2, 1, true, false]]);
  scatter('crossroads', 44, [['flower', 1, 1, true, false], ['rock', 1, 1, true, false], ['lamp-stone', 1, 2, false, true]]);

  // Pontes adicionais entre ilhas e nuvens sobre o vazio, fora das faixas de passagem.
  for (const [a, b, bend] of [
    [[192, 67], [159, 78], [-2, -2]], [[194, 69], [222, 77], [2, -2]], [[190, 92], [174, 112], [-2, 1]],
    [[195, 94], [214, 117], [2, 1]], [[192, 112], [192, 143], [0, 1]],
  ]) markPath(terrain, W, H, curve(a, b, bend, 12), 1, realmAt);
  for (let i = 0; i < 42; i++) {
    const x = rng.int(138, 246), y = rng.int(28, 150);
    if (realmAt(x, y) === 'air' && terrain[y * W + x] === WORLD_TILE.VOID) addProp('cloud', x, y, rng.int(1, 2), 1, { realm: 'air', low: true, overVoid: true });
  }

  // Detalhes aquáticos baixos: vitórias-régias nos lagos e flores nas clareiras.
  for (let y = 132; y < 282; y += 3) for (let x = 22; x < 137; x += 3) {
    const i = y * W + x;
    if (terrain[i] === WORLD_TILE.WATER && hash(x, y) > 0.94) addProp('lily', x, y, 1, 1, { realm: 'water', low: true, overWater: true });
  }
  for (let i = 0; i < 68; i++) {
    const x = rng.int(12, W - 13), y = rng.int(12, H - 13);
    if (realmAt(x, y) === 'water' && terrain[y * W + x] === WORLD_TILE.GROUND && hash(x + i, y - i) > 0.72) addProp('flower', x, y, 1, 1, { realm: 'water', low: true });
  }

  return {
    W, H, terrain, regions, transitions, props, propBlocks, lowPropsByChunk, highProps, craters,
    seed: seed >>> 0, start: { x: (cx + 0.5) * 32, y: (cy + 0.5) * 32 }, statueCount: statues,
  };
}
