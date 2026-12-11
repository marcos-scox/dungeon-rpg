/**
 * Geração procedural dos andares: salas, corredores, portas, baús, tochas, inimigos e sala secreta.
 */
import { DIRS8 } from '../core/utils.js';
import { TILE, TS } from './tiles.js';

// métodos de Dungeon definidos neste módulo (instalados na classe com mixin())
export const generatorMethods = {
  // ---------------------------------------------------------------- passagem secreta (gerada depois de tudo, sem alterar o restante do sorteio)
  generateSecret() {
    const r = this.rng, W = this.W, H = this.H;
    if (!r.chance(0.6)) return;
    const cands = this.rooms.filter(rm => !rm.boss && rm !== this.startRoom && rm.w >= 4 && rm.h >= 4);
    for (let tries = 0; tries < 80 && cands.length; tries++) {
      const rm = r.pick(cands), side = r.int(0, 3), w = r.int(3, 5), h = r.int(3, 4);
      let dx, dy, sx, sy;
      if (side === 0) { dx = r.int(rm.x + 1, rm.x + rm.w - 2); dy = rm.y - 1; sx = dx - (w >> 1); sy = dy - h; }
      else if (side === 1) { dx = r.int(rm.x + 1, rm.x + rm.w - 2); dy = rm.y + rm.h; sx = dx - (w >> 1); sy = dy + 1; }
      else if (side === 2) { dy = r.int(rm.y + 1, rm.y + rm.h - 2); dx = rm.x - 1; sy = dy - (h >> 1); sx = dx - w; }
      else { dy = r.int(rm.y + 1, rm.y + rm.h - 2); dx = rm.x + rm.w; sy = dy - (h >> 1); sx = dx + 1; }
      if (sx < 2 || sy < 2 || sx + w > W - 2 || sy + h > H - 2) continue;
      let ok = true;   // sala secreta + margem de 1 tile e a própria passagem precisam ser parede maciça
      for (let y = sy - 1; y <= sy + h && ok; y++) for (let x = sx - 1; x <= sx + w; x++) if (this.get(x, y) !== TILE.WALL) { ok = false; break; }
      if (!ok || this.get(dx, dy) !== TILE.WALL) continue;
      if (this.get(dx + (side < 2 ? 1 : 0), dy + (side < 2 ? 0 : 1)) !== TILE.WALL || this.get(dx - (side < 2 ? 1 : 0), dy - (side < 2 ? 0 : 1)) !== TILE.WALL) continue;
      if (this.torches.some(t => t.tx === dx && t.ty === dy)) continue;
      for (let y = sy; y < sy + h; y++) for (let x = sx; x < sx + w; x++) this.tiles[this.idx(x, y)] = TILE.FLOOR;
      this.tiles[this.idx(dx, dy)] = TILE.SECRET;
      const cx = sx + (w >> 1), cy = sy + (h >> 1);
      this.chests.push({ x: (cx + 0.5) * TS, y: (cy + 0.5) * TS, tx: cx, ty: cy, ornate: true, secret: true, open: false });
      this.secrets.push({ x: dx, y: dy, room: { x: sx, y: sy, w, h }, found: false });
      break;
    }
    this.buildSecretMask();
  },
  generate() {
    const r = this.rng, W = this.W, H = this.H, rooms = this.rooms;
    const overlaps = a => rooms.some(b => a.x - 2 < b.x + b.w && a.x + a.w + 2 > b.x && a.y - 2 < b.y + b.h && a.y + a.h + 2 > b.y);
    if (this.bossKey) { const w = 17, h = 15; rooms.push({ x: r.int(3, W - w - 4), y: r.int(3, H - h - 4), w, h, boss: true }); }
    const target = this.bossKey ? 11 : r.int(12, 15);
    for (let tries = 0; rooms.length < target && tries < 600; tries++) {
      const w = r.int(6, 12), h = r.int(5, 10);
      const room = { x: r.int(2, W - w - 3), y: r.int(2, H - h - 3), w, h };
      if (!overlaps(room)) rooms.push(room);
    }
    for (const rm of rooms) {
      rm.cx = Math.floor(rm.x + rm.w / 2); rm.cy = Math.floor(rm.y + rm.h / 2); rm.doors = [];
      for (let y = rm.y; y < rm.y + rm.h; y++) for (let x = rm.x; x < rm.x + rm.w; x++) this.tiles[this.idx(x, y)] = TILE.FLOOR;
    }
    // conecta as salas (árvore geradora mínima) e adiciona alguns laços
    const connected = [0], rest = rooms.map((_, i) => i).slice(1);
    while (rest.length) {
      let best = null, bd = 1e9;
      for (const a of connected) for (const b of rest) {
        const d = Math.abs(rooms[a].cx - rooms[b].cx) + Math.abs(rooms[a].cy - rooms[b].cy);
        if (d < bd) { bd = d; best = [a, b]; }
      }
      this.corridor(rooms[best[0]], rooms[best[1]]);
      connected.push(best[1]); rest.splice(rest.indexOf(best[1]), 1);
    }
    for (let i = 0; i < 3; i++) { const a = r.pick(rooms), b = r.pick(rooms); if (a !== b && !a.boss && !b.boss) this.corridor(a, b); }
    // portas nas entradas das salas
    for (const rm of rooms) {
      const tryDoor = (x, y, horizRing) => {
        if (this.get(x, y) !== TILE.FLOOR) return;
        if (horizRing) { if (this.get(x - 1, y) !== TILE.WALL || this.get(x + 1, y) !== TILE.WALL) return; }
        else if (this.get(x, y - 1) !== TILE.WALL || this.get(x, y + 1) !== TILE.WALL) return;
        for (const [dx, dy] of DIRS8) if (this.get(x + dx, y + dy) === TILE.DOOR) return;
        if (!rm.boss && !r.chance(0.72)) return;
        this.tiles[this.idx(x, y)] = TILE.DOOR;
        const d = { x, y, room: rm }; this.doors.push(d); rm.doors.push(d);
      };
      for (let x = rm.x; x < rm.x + rm.w; x++) { tryDoor(x, rm.y - 1, true); tryDoor(x, rm.y + rm.h, true); }
      for (let y = rm.y; y < rm.y + rm.h; y++) { tryDoor(rm.x - 1, y, false); tryDoor(rm.x + rm.w, y, false); }
    }
    // sala inicial e sala mais distante
    let start, far;
    if (this.bossKey) {
      this.bossRoom = rooms[0];
      const d = this.bfs(this.bossRoom.cx, this.bossRoom.cy);
      start = rooms.slice(1).reduce((a, b) => d[this.idx(b.cx, b.cy)] > d[this.idx(a.cx, a.cy)] ? b : a);
    } else {
      start = r.pick(rooms);
      const d = this.bfs(start.cx, start.cy);
      far = rooms.reduce((a, b) => d[this.idx(b.cx, b.cy)] > d[this.idx(a.cx, a.cy)] ? b : a);
      this.stairs = { x: (far.cx + 0.5) * TS, y: (far.cy + 0.5) * TS, tx: far.cx, ty: far.cy };
    }
    this.startRoom = start;
    this.start = { x: (start.cx + 0.5) * TS, y: (start.cy + 0.5) * TS };
    const startDist = this.bfs(start.cx, start.cy);
    const used = new Set([this.idx(start.cx, start.cy)]);
    if (this.stairs) used.add(this.idx(this.stairs.tx, this.stairs.ty));
    const freeSpot = (rm, margin) => {
      for (let k = 0; k < 30; k++) {
        const x = r.int(rm.x + margin, rm.x + rm.w - 1 - margin), y = r.int(rm.y + margin, rm.y + rm.h - 1 - margin);
        const i = this.idx(x, y); if (used.has(i)) continue;
        let nearDoor = false; for (const [dx, dy] of DIRS8) if (this.get(x + dx, y + dy) === TILE.DOOR) nearDoor = true;
        if (nearDoor) continue;
        used.add(i); return { x, y };
      }
      return null;
    };
    // baús
    const chestRooms = rooms.filter(rm => rm !== start && !rm.boss);
    const nChests = r.int(3, 5) + (this.danger > 6 ? 1 : 0);
    for (let i = 0; i < nChests && chestRooms.length; i++) {
      const rm = r.pick(chestRooms); const s = freeSpot(rm, 1); if (!s) continue;
      this.chests.push({ x: (s.x + 0.5) * TS, y: (s.y + 0.5) * TS, tx: s.x, ty: s.y, ornate: r.chance(0.16 + this.danger * 0.015), open: false });
    }
    // tochas nas paredes superiores
    for (const rm of rooms) {
      const cand = [];
      for (let x = rm.x; x < rm.x + rm.w; x++) if (this.get(x, rm.y - 1) === TILE.WALL) cand.push(x);
      const n = rm.boss ? 4 : Math.min(2, Math.floor(rm.w / 4));
      for (let i = 0; i < n && cand.length; i++) {
        const x = cand.splice(r.int(0, cand.length - 1), 1)[0];
        if (this.torches.some(t => t.ty === rm.y - 1 && Math.abs(t.tx - x) < 3)) continue;
        this.torches.push({ tx: x, ty: rm.y - 1, x: (x + 0.5) * TS, y: (rm.y - 1) * TS + TS - 9, ph: r.range(0, 10) });
      }
    }
    // inimigos
    const types = this.enemyTypes;
    for (const rm of rooms) {
      if (rm === start || rm.boss) continue;
      const n = Math.min(6, r.int(1, 3) + Math.floor(this.danger / 6) + (rm.w * rm.h > 70 ? 1 : 0));
      for (let i = 0; i < n; i++) { const s = freeSpot(rm, 1) || { x: rm.cx, y: rm.cy }; this.spawns.push({ type: r.pick(types), x: (s.x + 0.5) * TS, y: (s.y + 0.5) * TS, elite: r.chance(0.05 + this.danger * 0.004) }); }
    }
    let wanderers = 2 + Math.floor(this.danger / 4);
    for (let k = 0; k < 400 && wanderers > 0; k++) {
      const x = r.int(1, W - 2), y = r.int(1, H - 2), i = this.idx(x, y);
      if (this.tiles[i] !== TILE.FLOOR || this.roomAt(x, y) || startDist[i] < 14) continue;
      if (this.bossRoom && Math.abs(x - this.bossRoom.cx) < 12 && Math.abs(y - this.bossRoom.cy) < 12) continue;
      this.spawns.push({ type: r.pick(types), x: (x + 0.5) * TS, y: (y + 0.5) * TS, elite: false }); wanderers--;
    }
  },
  corridor(a, b) {
    const r = this.rng, W = this.W, H = this.H;
    let x = a.cx, y = a.cy;
    const carve = (x, y) => { if (x > 0 && y > 0 && x < W - 1 && y < H - 1) this.tiles[this.idx(x, y)] = TILE.FLOOR; };
    if (r.chance(0.5)) {
      while (x !== b.cx) { carve(x, y); x += Math.sign(b.cx - x); }
      while (y !== b.cy) { carve(x, y); y += Math.sign(b.cy - y); }
    } else {
      while (y !== b.cy) { carve(x, y); y += Math.sign(b.cy - y); }
      while (x !== b.cx) { carve(x, y); x += Math.sign(b.cx - x); }
    }
    carve(x, y);
  },
};
