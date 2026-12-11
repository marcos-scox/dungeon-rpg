/**
 * Desenho do atlas (mapa grande) a partir das descobertas salvas.
 */
import { unpackBits, unpackNibbles } from '../core/encoding.js';
import { TAU } from '../core/utils.js';
import { TILE, TS, isWallTile } from '../dungeon/tiles.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const atlasRenderMethods = {
  // desenha um andar do atlas: nunca visto = oculto; já descoberto = revelado; visível agora = destacado
  drawAtlas(g, size, key) {
    const e = this.atlas[key]; g.clearRect(0, 0, size, size); g.fillStyle = '#050405'; g.fillRect(0, 0, size, size);
    if (!e) return;
    const live = this.state === 'play' && this.dungeon && this.dungeon.atlasKey === key ? this.dungeon : null;
    if (live) this.syncDiscovery();
    const L = e.layout, disc = e.disc, W = 64, s = size / W;
    let tiles, explored;
    if (live) { tiles = live.tiles; explored = live.explored; }
    else {
      tiles = unpackNibbles(L.tiles, W * W);
      for (const i of disc.doors) { const d = L.doors[i]; if (d) tiles[d[1] * W + d[0]] = TILE.OPEN; }
      for (const i of disc.secrets) { const sc = L.secrets[i]; if (sc) tiles[sc[1] * W + sc[0]] = TILE.FLOOR; }
      explored = (disc.explored && unpackBits(disc.explored, W * W)) || new Uint8Array(W * W);
    }
    for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x; if (!explored[i]) continue;
      const t = tiles[i], vis = live && live.visible[i] === live.stamp;
      g.fillStyle = isWallTile(t) ? (vis ? '#5a4a3a' : '#3a3028') : t === TILE.DOOR ? (live && live.locked[i] ? '#c03020' : '#c08040') : t === TILE.OPEN ? '#8a6a40' : (vis ? '#b8a88e' : '#6e6252');
      g.fillRect(x * s, y * s, Math.ceil(s), Math.ceil(s));
    }
    const seen = (tx, ty) => explored[ty * W + tx];
    const dot = (tx, ty, r, c) => { g.fillStyle = c; g.beginPath(); g.arc((tx + 0.5) * s, (ty + 0.5) * s, Math.max(1.6, r), 0, TAU); g.fill(); };
    g.strokeStyle = '#c77dff'; g.lineWidth = Math.max(1, s * 0.2);
    L.secrets.forEach((sc, i) => { if (disc.secrets.includes(i) || (live && live.secrets[i].found)) g.strokeRect(sc[2] * s, sc[3] * s, sc[4] * s, sc[5] * s); });
    L.chests.forEach((c, i) => { if (!seen(c[0], c[1])) return; const open = live ? live.chests[i].open : disc.chests.includes(i); dot(c[0], c[1], s * 0.45, open ? '#6a6a6a' : '#ffd24a'); });
    const sr = L.rooms[L.start]; if (sr) { const cx = Math.floor(sr[0] + sr[2] / 2), cy = Math.floor(sr[1] + sr[3] / 2); if (seen(cx, cy)) dot(cx, cy, s * 0.4, '#7fd67a'); }
    if (L.stairs && seen(L.stairs[0], L.stairs[1])) { g.fillStyle = '#5fe0ff'; g.fillRect((L.stairs[0] + 0.1) * s, (L.stairs[1] + 0.1) * s, s * 0.8 + 1, s * 0.8 + 1); }
    if (L.bossRoom >= 0) {
      const r = L.rooms[L.bossRoom], cx = Math.floor(r[0] + r[2] / 2), cy = Math.floor(r[1] + r[3] / 2);
      if (seen(cx, cy)) { g.strokeStyle = '#ff6a4a'; g.lineWidth = Math.max(1, s * 0.25); g.strokeRect(r[0] * s, r[1] * s, r[2] * s, r[3] * s); }
      if (disc.boss || (live && live.portal)) dot(cx, cy, s * 0.8, '#c77dff');
    }
    if (live) {
      const ds = Math.max(1.6, s * 0.5);
      for (const en of this.enemies) if (!en.dead && live.isVisibleAt(en.x, en.y)) dot(en.x / TS - 0.5, en.y / TS - 0.5, en.isBoss ? ds * 2 : ds, en.isBoss ? '#ff9a3a' : '#ff4a3a');
      const p = this.player; g.save(); g.translate(p.x / TS * s, p.y / TS * s); g.rotate(p.aim); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1;
      const q = Math.max(4, s * 1.2); g.beginPath(); g.moveTo(q * 1.2, 0); g.lineTo(-q * 0.8, -q * 0.8); g.lineTo(-q * 0.4, 0); g.lineTo(-q * 0.8, q * 0.8); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
  },
};
