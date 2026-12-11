/**
 * Classe Dungeon: grade do andar, colisão, linha de visão, caminhos, salas secretas e serialização do layout para o atlas.
 */
import { packNibbles, unpackNibbles } from '../core/encoding.js';
import { mixin } from '../core/mixin.js';
import { DIRS8, RNG, clamp } from '../core/utils.js';
import { fogMethods } from './fog-of-war.js';
import { generatorMethods } from './map-generator.js';
import { LAYOUT_VERSION, TILE, TS, isWallTile } from './tiles.js';
import { dungeonRenderMethods } from '../render/dungeon-render.js';

// semente de um andar derivada da semente do mundo (fixa para cada save)
export function floorSeed(ws, di, f) { let h = (ws ^ Math.imul(di + 1, 0x9E3779B1)) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x85EBCA6B); h ^= Math.imul(f + 0x632BE5AB, 0xC2B2AE35); h = Math.imul(h ^ (h >>> 13), 0x27D4EB2F); return (h ^ (h >>> 16)) >>> 0; }

// Como o mapa é gerado: cada andar nasce de uma semente (sorteio determinístico de salas, corredores,
// portas, baús, tochas e inimigos). A partir da versão 1.2 a semente vem do save (worldSeed) e o layout
// gerado é gravado no atlas: ao voltar, o andar é reconstruído a partir do layout salvo, nunca sorteado de novo.
export class Dungeon {
  constructor(o) {
    this.seed = o.seed >>> 0; this.danger = o.danger; this.bossKey = o.boss || null; this.theme = o.theme; this.enemyTypes = o.enemies;
    this.W = 64; this.H = 64;
    const N = this.W * this.H;
    this.tiles = new Uint8Array(N); this.locked = new Uint8Array(N); this.explored = new Uint8Array(N);
    this.visible = new Uint32Array(N); this.stamp = 1; this.secretMask = new Uint8Array(N);
    this.flow = new Int16Array(N).fill(-1); this.queue = new Int32Array(N);
    this.rooms = []; this.doors = []; this.chests = []; this.torches = []; this.spawns = []; this.secrets = [];
    this.stairs = null; this.portal = null; this.bossRoom = null; this.minimapDirty = true; this.rev = 0;
    if (o.layout) this.loadLayout(o.layout);
    else { this.rng = new RNG(this.seed); this.generate(); this.generateSecret(); }
    this.baseTiles = this.tiles.slice();
    for (const i of o.secretsFound || []) this.openSecret(i, true);
    this.prerender();
  }
  idx(x, y) { return y * this.W + x; }
  inb(x, y) { return x >= 0 && y >= 0 && x < this.W && y < this.H; }
  get(x, y) { return this.inb(x, y) ? this.tiles[y * this.W + x] : TILE.WALL; }
  solid(x, y) { const t = this.get(x, y); return t === TILE.WALL || t === TILE.DOOR || t === TILE.SECRET; }
  solidAt(px, py) { return this.solid(Math.floor(px / TS), Math.floor(py / TS)); }
  walkable(x, y) { if (!this.inb(x, y)) return false; const i = y * this.W + x; return !isWallTile(this.tiles[i]) && !this.locked[i]; }
  buildSecretMask() {
    this.secretMask.fill(0);
    for (const s of this.secrets) if (!s.found) for (let y = s.room.y; y < s.room.y + s.room.h; y++) for (let x = s.room.x; x < s.room.x + s.room.w; x++) this.secretMask[this.idx(x, y)] = 1;
  }
  openSecret(i, silent) {
    const s = this.secrets[i]; if (!s || s.found) return false;
    s.found = true; this.tiles[this.idx(s.x, s.y)] = TILE.FLOOR; this.buildSecretMask(); this.rev++; this.minimapDirty = true;
    if (!silent) this.prerender();
    return true;
  }
  // ---------------------------------------------------------------- layout salvo (garante o mesmo mapa ao voltar)
  toLayout() {
    const ri = r => this.rooms.indexOf(r);
    return {
      v: LAYOUT_VERSION, seed: this.seed, boss: this.bossKey, tiles: packNibbles(this.baseTiles),
      rooms: this.rooms.map(r => [r.x, r.y, r.w, r.h, r.boss ? 1 : 0]), start: ri(this.startRoom), bossRoom: this.bossRoom ? ri(this.bossRoom) : -1,
      stairs: this.stairs ? [this.stairs.tx, this.stairs.ty] : null,
      doors: this.doors.map(d => [d.x, d.y, ri(d.room)]),
      chests: this.chests.map(c => [c.tx, c.ty, c.ornate ? 1 : 0, c.secret ? 1 : 0]),
      torches: this.torches.map(t => [t.tx, t.ty, Math.round(t.ph * 100) / 100]),
      spawns: this.spawns.map(s => [s.type, Math.round(s.x), Math.round(s.y), s.elite ? 1 : 0]),
      secrets: this.secrets.map(s => [s.x, s.y, s.room.x, s.room.y, s.room.w, s.room.h]),
    };
  }
  loadLayout(L) {
    this.tiles.set(unpackNibbles(L.tiles, this.W * this.H));
    this.bossKey = L.boss || null;
    this.rooms = L.rooms.map(([x, y, w, h, b]) => ({ x, y, w, h, boss: !!b, cx: Math.floor(x + w / 2), cy: Math.floor(y + h / 2), doors: [] }));
    this.startRoom = this.rooms[L.start];
    this.start = { x: (this.startRoom.cx + 0.5) * TS, y: (this.startRoom.cy + 0.5) * TS };
    this.bossRoom = L.bossRoom >= 0 ? this.rooms[L.bossRoom] : null;
    this.stairs = L.stairs ? { tx: L.stairs[0], ty: L.stairs[1], x: (L.stairs[0] + 0.5) * TS, y: (L.stairs[1] + 0.5) * TS } : null;
    this.doors = L.doors.map(([x, y, ri]) => { const d = { x, y, room: this.rooms[ri] }; this.rooms[ri].doors.push(d); return d; });
    this.chests = L.chests.map(([tx, ty, o, s]) => ({ x: (tx + 0.5) * TS, y: (ty + 0.5) * TS, tx, ty, ornate: !!o, secret: !!s, open: false }));
    this.torches = L.torches.map(([tx, ty, ph]) => ({ tx, ty, x: (tx + 0.5) * TS, y: ty * TS + TS - 9, ph }));
    this.spawns = L.spawns.map(([type, x, y, e]) => ({ type, x, y, elite: !!e }));
    this.secrets = L.secrets.map(([x, y, rx, ry, rw, rh]) => ({ x, y, room: { x: rx, y: ry, w: rw, h: rh }, found: false }));
    this.buildSecretMask();
  }
  // pontos de interesse do andar (descobertos quando o tile é visto)
  pois() {
    const out = [{ id: 'start', tx: this.startRoom.cx, ty: this.startRoom.cy, name: 'Entrada do andar' }];
    if (this.stairs) out.push({ id: 'stairs', tx: this.stairs.tx, ty: this.stairs.ty, name: 'Escadas para o próximo andar' });
    if (this.bossRoom) out.push({ id: 'lair', tx: this.bossRoom.cx, ty: this.bossRoom.cy, name: 'Covil do chefe' });
    this.secrets.forEach((s, i) => { if (s.found) out.push({ id: 'secret:' + i, tx: s.room.x + (s.room.w >> 1), ty: s.room.y + (s.room.h >> 1), name: 'Sala secreta' }); });
    return out;
  }
  roomAt(tx, ty) { for (const r of this.rooms) if (tx >= r.x && tx < r.x + r.w && ty >= r.y && ty < r.y + r.h) return r; return null; }
  bfs(sx, sy) {
    const W = this.W, d = new Int16Array(W * this.H).fill(-1), q = this.queue; let h = 0, t = 0;
    const s = sy * W + sx; d[s] = 0; q[t++] = s;
    while (h < t) {
      const i = q[h++], x = i % W, nd = d[i] + 1;
      const tryN = n => { if (d[n] < 0 && !isWallTile(this.tiles[n])) { d[n] = nd; q[t++] = n; } };
      if (x > 0) tryN(i - 1); if (x < W - 1) tryN(i + 1); if (i >= W) tryN(i - W); if (i < W * (this.H - 1)) tryN(i + W);
    }
    return d;
  }
  // mapa de fluxo a partir do jogador — usado pelos inimigos para perseguir pelos corredores
  computeFlow(sx, sy) {
    const W = this.W, f = this.flow, q = this.queue; f.fill(-1);
    if (!this.inb(sx, sy)) return;
    let h = 0, t = 0; const s = sy * W + sx; f[s] = 0; q[t++] = s;
    while (h < t) {
      const i = q[h++]; if (f[i] >= 45) continue;
      const x = i % W, nd = f[i] + 1;
      const tryN = n => { if (f[n] < 0 && !isWallTile(this.tiles[n]) && !this.locked[n]) { f[n] = nd; q[t++] = n; } };
      if (x > 0) tryN(i - 1); if (x < W - 1) tryN(i + 1); if (i >= W) tryN(i - W); if (i < W * (this.H - 1)) tryN(i + W);
    }
  }
  flowNext(px, py) {
    const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
    if (!this.inb(tx, ty)) return null;
    const cur = this.flow[this.idx(tx, ty)]; if (cur <= 0) return null;
    let best = null, bv = cur;
    for (const [dx, dy] of DIRS8) {
      const nx = tx + dx, ny = ty + dy; if (!this.inb(nx, ny)) continue;
      const v = this.flow[this.idx(nx, ny)]; if (v < 0 || v >= bv) continue;
      if (dx && dy && (!this.walkable(tx + dx, ty) || !this.walkable(tx, ty + dy))) continue;
      bv = v; best = [nx, ny];
    }
    return best ? { x: (best[0] + 0.5) * TS, y: (best[1] + 0.5) * TS } : null;
  }
  los(x0, y0, x1, y1) {
    const d = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(d / (TS / 3));
    for (let i = 1; i < n; i++) { const k = i / n; if (this.solidAt(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k)) return false; }
    return true;
  }
  collides(x, y, r) {
    const x0 = Math.floor((x - r) / TS), x1 = Math.floor((x + r) / TS), y0 = Math.floor((y - r) / TS), y1 = Math.floor((y + r) / TS);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      if (!this.solid(tx, ty)) continue;
      const cx = clamp(x, tx * TS, tx * TS + TS), cy = clamp(y, ty * TS, ty * TS + TS);
      const ddx = x - cx, ddy = y - cy; if (ddx * ddx + ddy * ddy < r * r) return true;
    }
    return false;
  }
}

// cada sistema acrescenta seus métodos à classe (ver docs/DEVELOPMENT.md)
mixin(Dungeon, generatorMethods, fogMethods, dungeonRenderMethods);
