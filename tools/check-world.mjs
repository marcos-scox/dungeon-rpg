// Verifica conectividade e densidade do mundo aberto sem dependências externas.
// Execute com: node tools/check-world.mjs
// As 200 janelas 40x24 por reino são amostradas sem reposição, com seed reproduzível.
import { DIRS8, RNG } from '../js/core/utils.js';
import { REALM_ORDER, SURVIVAL_CONFIG, WORLD_SEED } from '../js/world/world-data.js';
import { OpenWorld } from '../js/world/world.js';
import { WORLD_TILE } from '../js/world/world-generator.js';

const WINDOW_W = 40, WINDOW_H = 24, SAMPLE_COUNT = 200;
const world = new OpenWorld(WORLD_SEED);
const landmarkCounts = Object.fromEntries(REALM_ORDER.map(id => [id, 0]));
if (!Array.isArray(world.landmarks) || world.landmarks.length !== 13) throw new Error(`Marcos do Cartógrafo inválidos: ${world.landmarks?.length || 0}`);
for (const lm of world.landmarks) { const i = world.idx(lm.tx, lm.ty); landmarkCounts[lm.realm]++; if (world.isLavaTile(lm.tx, lm.ty) || !world.walkableFor(lm.tx, lm.ty)) throw new Error(`Marco bloqueado ou em lava: ${lm.id}`); }
if (landmarkCounts.crossroads !== 1 || REALM_ORDER.slice(1).some(id => landmarkCounts[id] !== 3)) throw new Error(`Distribuição de marcos inválida: ${JSON.stringify(landmarkCounts)}`);
const total = world.W * world.H, reachable = new Uint8Array(total), queue = new Int32Array(total);
const startX = Math.floor(world.start.x / 32), startY = Math.floor(world.start.y / 32);
const start = world.idx(startX, startY);
const isWalkable = (x, y) => world.walkableFor(x, y);

let head = 0, tail = 0;
if (!isWalkable(startX, startY)) throw new Error(`O início (${startX}, ${startY}) não é caminhável.`);
reachable[start] = 1; queue[tail++] = start;
while (head < tail) {
  const index = queue[head++], x = index % world.W, y = Math.floor(index / world.W);
  for (const [dx, dy] of DIRS8) {
    const nx = x + dx, ny = y + dy;
    if (!isWalkable(nx, ny)) continue;
    if (dx && dy && (!isWalkable(x + dx, y) || !isWalkable(x, y + dy))) continue;
    const next = world.idx(nx, ny);
    if (reachable[next]) continue;
    reachable[next] = 1; queue[tail++] = next;
  }
}
for (const lm of world.landmarks) if (!reachable[world.idx(lm.tx, lm.ty)]) throw new Error(`Marco inalcançável: ${lm.id}`);

const walkableByRealm = Object.fromEntries(REALM_ORDER.map(id => [id, { walkable: 0, reachable: 0, tiles: 0 }]));
const disconnected = [];
for (let i = 0; i < total; i++) {
  const realm = world.realmAt(i % world.W, Math.floor(i / world.W)), stats = walkableByRealm[realm];
  stats.tiles++;
  if (!isWalkable(i % world.W, Math.floor(i / world.W))) continue;
  stats.walkable++;
  if (reachable[i]) stats.reachable++;
  else if (disconnected.length < 12) disconnected.push({ x: i % world.W, y: Math.floor(i / world.W), realm });
}

const heartFailures = [];
for (const realm of REALM_ORDER) {
  const { x, y } = world.regionCenter(realm), index = world.idx(x, y);
  if (!isWalkable(x, y) || !reachable[index]) heartFailures.push(`${realm} (${x}, ${y})${!isWalkable(x, y) ? ' não caminhável sem lava' : ' inalcançável'}`);
}
if (world.isLavaAt(world.start.x, world.start.y) || !reachable[start]) heartFailures.push(`início (${startX}, ${startY}) em lava ou inalcançável`);
for (const shrine of world.sanctuaries) {
  const x = Math.floor(shrine.x / 32), y = Math.floor(shrine.y / 32), index = world.idx(x, y);
  if (world.isLavaTile(x, y) || !reachable[index]) heartFailures.push(`${shrine.name} em lava ou inalcançável`);
}
world.computeFlow(startX, startY);
const campsByRealm = Object.fromEntries(REALM_ORDER.map(id => [id, 0]));
const campFailures = [];
for (const camp of world.camps || []) {
  campsByRealm[camp.realmId] = (campsByRealm[camp.realmId] || 0) + 1;
  const tile = world.get(camp.tx, camp.ty), distance = Math.hypot(camp.tx - startX, camp.ty - startY);
  if (!world.walkableFor(camp.tx, camp.ty) || [WORLD_TILE.BRIDGE, WORLD_TILE.FORD, WORLD_TILE.PLAZA].includes(tile)) campFailures.push(`${camp.id} bloqueado`);
  if (distance < SURVIVAL_CONFIG.campSafeRadius || camp.size < SURVIVAL_CONFIG.campSizeMin || camp.size > SURVIVAL_CONFIG.campSizeMax) campFailures.push(`${camp.id} fora dos limites`);
  if (!reachable[world.idx(camp.tx, camp.ty)]) campFailures.push(`${camp.id} inalcançável`);
}
const fireBridges = world.terrain.reduce((count, tile, i) => count + (tile === WORLD_TILE.BRIDGE && world.realmAt(i % world.W, Math.floor(i / world.W)) === 'fire' ? 1 : 0), 0);

const sampleRng = new RNG((WORLD_SEED ^ 0x51A7E123) >>> 0);
const samples = {};
for (const realm of REALM_ORDER) {
  const candidates = [];
  for (let y = WINDOW_H / 2; y < world.H - WINDOW_H / 2; y++) for (let x = WINDOW_W / 2; x < world.W - WINDOW_W / 2; x++) {
    if (world.realmAt(x, y) === realm) candidates.push([x, y]);
  }
  if (candidates.length < SAMPLE_COUNT) throw new Error(`${realm}: há apenas ${candidates.length} centros elegíveis para ${SAMPLE_COUNT} janelas únicas.`);
  const chosen = new Set(), counts = [];
  while (chosen.size < SAMPLE_COUNT) chosen.add(sampleRng.int(0, candidates.length - 1));
  for (const candidateIndex of chosen) {
    const [centerX, centerY] = candidates[candidateIndex], x0 = centerX - WINDOW_W / 2, y0 = centerY - WINDOW_H / 2;
    const x1 = x0 + WINDOW_W, y1 = y0 + WINDOW_H, size = world.chunkSize || SURVIVAL_CONFIG.chunkSize;
    const props = new Set();
    for (let cy = Math.floor(y0 / size); cy <= Math.floor((y1 - 1) / size); cy++) for (let cx = Math.floor(x0 / size); cx <= Math.floor((x1 - 1) / size); cx++) {
      for (const prop of world.propsByChunk.get(cx + ',' + cy) || []) props.add(prop);
    }
    let visible = 0;
    for (const prop of props) if (prop.tx < x1 && prop.tx + prop.w > x0 && prop.ty < y1 && prop.ty + prop.h > y0) visible++;
    counts.push(visible);
  }
  counts.sort((a, b) => a - b);
  const median = (counts[SAMPLE_COUNT / 2 - 1] + counts[SAMPLE_COUNT / 2]) / 2;
  const underSix = counts.filter(n => n < 6).length;
  samples[realm] = { median, underSix, underSixPct: underSix / SAMPLE_COUNT * 100, min: counts[0], max: counts.at(-1) };
}

const air = walkableByRealm.air, airRatio = air.walkable / air.tiles;
const failures = [];
if (disconnected.length || tail !== Object.values(walkableByRealm).reduce((sum, stats) => sum + stats.walkable, 0)) {
  failures.push(`Há ${Object.values(walkableByRealm).reduce((sum, stats) => sum + stats.walkable, 0) - tail} tiles caminháveis inalcançáveis; exemplos: ${disconnected.map(p => `(${p.x},${p.y}) ${p.realm}`).join(', ') || 'nenhum registrado'}.`);
}
if (heartFailures.length) failures.push('Corações inválidos: ' + heartFailures.join('; ') + '.');
if (!fireBridges) failures.push('Ignara não tem pontes de pedra na área do rio de lava.');
if (!world.lavaBridgeCount) failures.push('Nenhum tile originalmente de lava foi convertido em ponte de pedra.');
if (world.lavaRoadCount) failures.push(`Há ${world.lavaRoadCount} tiles originalmente de lava convertidos em estrada comum.`);
if (campFailures.length) failures.push(`Covis inválidos: ${campFailures.slice(0, 8).join('; ')}.`);
for (const realm of REALM_ORDER.slice(1)) if ((campsByRealm[realm] || 0) < 20) failures.push(`${realm}: apenas ${campsByRealm[realm] || 0} covis; mínimo 20.`);
if (airRatio < 0.4) failures.push(`Altavento tem ${(airRatio * 100).toFixed(2)}% de tiles caminháveis; mínimo 40%.`);
if (world.ruinCount < 12) failures.push(`Velhapedra tem ${world.ruinCount} ruínas; mínimo 12.`);
if (world.statueFragmentCount !== 3) failures.push(`Foram geradas ${world.statueFragmentCount} das 3 peças de estátua distintas.`);
for (const realm of REALM_ORDER) {
  const metric = samples[realm];
  if (metric.median < 15) failures.push(`${realm}: mediana ${metric.median} objetos por janela; mínimo 15.`);
  if (metric.underSixPct > 10) failures.push(`${realm}: ${metric.underSixPct.toFixed(1)}% das janelas têm menos de 6 objetos; máximo 10%.`);
}

for (const seed of [(WORLD_SEED ^ 0x55555555) >>> 0, (WORLD_SEED ^ 0xa5a5a5a5) >>> 0]) {
  const alternate = new OpenWorld(seed), ax = Math.floor(alternate.start.x / 32), ay = Math.floor(alternate.start.y / 32);
  const seen = new Uint8Array(alternate.W * alternate.H), q = new Int32Array(seen.length); let h = 0, t = 0, walkable = 0;
  const startIndex = alternate.idx(ax, ay); seen[startIndex] = 1; q[t++] = startIndex;
  while (h < t) {
    const i = q[h++], x = i % alternate.W, y = Math.floor(i / alternate.W);
    for (const [dx, dy] of DIRS8) {
      const nx = x + dx, ny = y + dy;
      if (!alternate.walkableFor(nx, ny) || (dx && dy && (!alternate.walkableFor(x + dx, y) || !alternate.walkableFor(x, y + dy)))) continue;
      const next = alternate.idx(nx, ny); if (!seen[next]) { seen[next] = 1; q[t++] = next; }
    }
  }
  for (let i = 0; i < seen.length; i++) if (alternate.walkableFor(i % alternate.W, Math.floor(i / alternate.W))) walkable++;
  if (t !== walkable) failures.push(`Seed ${seed}: ${walkable - t} tiles caminháveis sem lava inalcançáveis.`);
  for (const realm of REALM_ORDER) {
    const { x, y } = alternate.regionCenter(realm);
    if (!alternate.walkableFor(x, y) || !seen[alternate.idx(x, y)]) failures.push(`Seed ${seed}: coração ${realm} em lava/inalcançável.`);
  }
  for (const shrine of alternate.sanctuaries) {
    const x = Math.floor(shrine.x / 32), y = Math.floor(shrine.y / 32);
    if (alternate.isLavaTile(x, y) || !seen[alternate.idx(x, y)]) failures.push(`Seed ${seed}: ${shrine.name} em lava/inalcançável.`);
  }
  if (!alternate.lavaBridgeCount || alternate.lavaRoadCount) failures.push(`Seed ${seed}: cruzamentos de lava sem ponte de pedra.`);
  console.log(`seed extra ${seed}: caminháveis sem lava=${walkable} | alcançados=${t} | pontes sobre lava=${alternate.lavaBridgeCount}`);
}

console.log(`Mundo seed=${WORLD_SEED} | janelas=${SAMPLE_COUNT} por reino | tamanho=${WINDOW_W}x${WINDOW_H} tiles | props=${world.props.length}`);
for (const realm of REALM_ORDER) {
  const stats = walkableByRealm[realm], sample = samples[realm];
  console.log(`${realm.padEnd(10)} caminháveis=${String(stats.walkable).padStart(5)}/${String(stats.tiles).padEnd(5)} (${(stats.walkable / stats.tiles * 100).toFixed(1)}%) | objetos mediana=${String(sample.median).padStart(4)} | <6=${sample.underSix}/${SAMPLE_COUNT} (${sample.underSixPct.toFixed(1)}%) | faixa=${sample.min}–${sample.max}`);
}
console.log(`Altavento: ${(airRatio * 100).toFixed(2)}% caminhável | pontes em Ignara=${fireBridges} (lava=${world.lavaBridgeCount}) | covis=${world.camps.length} | ruínas Velhapedra=${world.ruinCount} | crateras Ignara=${world.craters.length} | peças de estátua=${world.statueFragmentCount}`);
console.log(`Covis por reino: ${REALM_ORDER.map(realm => `${realm}=${campsByRealm[realm] || 0}`).join(' | ')}`);
if (failures.length) {
  console.error('\nFALHOU:\n- ' + failures.join('\n- '));
  process.exitCode = 1;
} else console.log('\nTudo certo: conectividade, corações, expansão de Altavento, ruínas, estátuas e densidade dentro das metas.');
