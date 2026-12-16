/**
 * Movimento com colisão contra paredes, separação entre criaturas e busca de posições livres.
 */
import { TAU, dist, rand } from './utils.js';
import { TS } from '../dungeon/tiles.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const physicsMethods = {
  move(e, dx, dy) {
    const D = this.dungeon, r = Math.min(e.r, 13); let hx = false, hy = false;
    const collides = (x, y) => D.collidesFor ? D.collidesFor(e, x, y, r) : D.collides(x, y, r);
    const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6)), sx = dx / steps, sy = dy / steps;
    for (let i = 0; i < steps; i++) {
      if (sx) { e.x += sx; if (collides(e.x, e.y)) { e.x -= sx; hx = true; if (!sy) this.nudge(e, r, 'y', Math.abs(sx), Math.sign(sx)); } }
      if (sy) { e.y += sy; if (collides(e.x, e.y)) { e.y -= sy; hy = true; if (!sx) this.nudge(e, r, 'x', Math.abs(sy), Math.sign(sy)); } }
    }
    return { x: hx, y: hy, hit: hx || hy };
  },
  // ajuda a contornar quinas: desliza em direção à passagem livre mais próxima
  nudge(e, r, axis, amt, dir) {
    const D = this.dungeon;
    const along = axis === 'y' ? 'x' : 'y';
    const front = Math.floor((e[along] + dir * (r + 2)) / TS), cur = Math.floor(e[axis] / TS);
    let best = null, bd = 1e9;
    for (let k = -1; k <= 1; k++) {
      const solid = axis === 'y' ? D.solid(front, cur + k) : D.solid(cur + k, front);
      if (solid) continue;
      const c = (cur + k + 0.5) * TS, d = Math.abs(c - e[axis]); if (d < bd) { bd = d; best = c; }
    }
    if (best === null || bd > 22 || bd < 0.5) return;
    const step = Math.sign(best - e[axis]) * Math.min(bd, amt * 0.9);
    e[axis] += step; if (D.collidesFor ? D.collidesFor(e, e.x, e.y, r) : D.collides(e.x, e.y, r)) e[axis] -= step;
  },
  separate() {
    const E = this.enemies, p = this.player;
    for (let i = 0; i < E.length; i++) {
      const a = E[i]; if (a.dead || !a.active) continue;
      for (let j = i + 1; j < E.length; j++) {
        const b = E[j]; if (b.dead || !b.active) continue;
        const dx = b.x - a.x, dy = b.y - a.y, rr = (a.r + b.r) * 0.9;
        if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue;
        const d = Math.hypot(dx, dy) || 0.01; if (d >= rr) continue;
        const push = rr - d, nx = dx / d, ny = dy / d;
        const wa = a.isBoss ? 0 : b.isBoss ? 1 : 0.5, wb = b.isBoss ? 0 : a.isBoss ? 1 : 0.5;
        if (wa) this.move(a, -nx * push * wa, -ny * push * wa);
        if (wb) this.move(b, nx * push * wb, ny * push * wb);
      }
      if (p.dead || a.z > 0) continue;
      const dx = a.x - p.x, dy = a.y - p.y, rr = a.r + p.r - 2, d = Math.hypot(dx, dy) || 0.01;
      if (d < rr) { if (a.isBoss) this.move(p, -dx / d * (rr - d), -dy / d * (rr - d)); else this.move(a, dx / d * (rr - d), dy / d * (rr - d)); }
    }
  },
  screenToWorld(sx, sy) { return { x: this.cam.x + sx / this.zoom, y: this.cam.y + sy / this.zoom }; },
  findSpotAround(x, y, r, actor = null) { const D = this.dungeon; for (let i = 0; i < 14; i++) { const px = x + (i ? rand(-24, 24) : 0), py = y + (i ? rand(-24, 24) : 0); const lavaBlocked = D.isOpenWorld && D.lavaCollides(px, py, r) && !(actor?.isEnemy && (actor.isBoss || actor.lavaImmune)); if (!lavaBlocked && !(D.collidesFor ? D.collidesFor(actor, px, py, r) : D.collides(px, py, r))) return { x: px, y: py }; } return null; },
  findSpotNear(x, y, minD, maxD, needLos, actor = null) {
    const D = this.dungeon;
    for (let i = 0; i < 30; i++) { const a = rand(0, TAU), d = rand(minD, maxD), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; const lavaBlocked = D.isOpenWorld && D.lavaCollides(px, py, 13) && !(actor?.isEnemy && (actor.isBoss || actor.lavaImmune)); if (lavaBlocked || (D.collidesFor ? D.collidesFor(actor, px, py, 13) : D.collides(px, py, 13))) continue; if (needLos && !D.los(px, py, x, y)) continue; return { x: px, y: py }; }
    return null;
  },
  findSpotInRoom(rm, p, minD) { for (let i = 0; i < 30; i++) { const px = (rm.x + 1.5 + Math.random() * (rm.w - 3)) * TS, py = (rm.y + 1.5 + Math.random() * (rm.h - 3)) * TS; if (dist(px, py, p.x, p.y) >= minD) return { x: px, y: py }; } return null; },
};
