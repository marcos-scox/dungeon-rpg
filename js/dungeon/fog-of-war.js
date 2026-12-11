/**
 * Neblina de guerra: campo de visão do herói e área explorada.
 */
import { DIRS8, TAU } from '../core/utils.js';
import { TS, isWallTile } from './tiles.js';

// métodos de Dungeon definidos neste módulo (instalados na classe com mixin())
export const fogMethods = {
  // campo de visão por lançamento de raios
  computeFOV(px, py, radius) {
    this.stamp++; const s = this.stamp, R = radius * TS, step = TS / 4, W = this.W;
    const vis = [];
    for (let k = 0; k < 220; k++) {
      const a = k / 220 * TAU, dx = Math.cos(a) * step, dy = Math.sin(a) * step;
      let x = px, y = py;
      for (let d = 0; d <= R; d += step) {
        const tx = Math.floor(x / TS), ty = Math.floor(y / TS); if (!this.inb(tx, ty)) break;
        const i = ty * W + tx;
        if (this.visible[i] !== s) { this.visible[i] = s; vis.push(i); if (!this.explored[i]) { this.explored[i] = 1; this.minimapDirty = true; this.rev++; } }
        if (this.solid(tx, ty)) break;
        x += dx; y += dy;
      }
    }
    // revela paredes vizinhas aos pisos visíveis (contorno completo)
    for (const i of vis) {
      if (isWallTile(this.tiles[i])) continue;
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of DIRS8) {
        const nx = x + dx, ny = y + dy; if (!this.inb(nx, ny)) continue;
        const n = ny * W + nx;
        if (isWallTile(this.tiles[n]) && this.visible[n] !== s) { this.visible[n] = s; if (!this.explored[n]) { this.explored[n] = 1; this.minimapDirty = true; this.rev++; } }
      }
    }
  },
  isVisible(tx, ty) { return this.inb(tx, ty) && this.visible[ty * this.W + tx] === this.stamp; },
  isVisibleAt(px, py) { return this.isVisible(Math.floor(px / TS), Math.floor(py / TS)); },
  // o pergaminho revela o andar, mas não entrega salas secretas ainda não encontradas
  revealAll() { for (let i = 0; i < this.tiles.length; i++) { if (!isWallTile(this.tiles[i]) && !this.secretMask[i]) { this.explored[i] = 1; const x = i % this.W, y = (i / this.W) | 0; for (const [dx, dy] of DIRS8) { const n = this.idx(x + dx, y + dy); if (this.inb(x + dx, y + dy) && !this.secretMask[n]) this.explored[n] = 1; } } } this.minimapDirty = true; this.rev++; },
  exploredPct() { let a = 0, b = 0; for (let i = 0; i < this.tiles.length; i++) if (!isWallTile(this.tiles[i]) && !this.secretMask[i]) { a++; if (this.explored[i]) b++; } return a ? b / a : 0; },
};
