/**
 * Pré-renderização do andar (chão, paredes, decoração) e objetos do cenário.
 */
import { DIRS8, RNG, TAU, rgba, shade } from '../core/utils.js';
import { TILE, TS, isWallTile } from '../dungeon/tiles.js';
import { RARITY } from '../inventory/items.js';
import { circ, ell } from './draw-utils.js';
import { iconCanvas } from '../ui/icons.js';

// ---------- objetos do cenário ----------
export function drawDoor(g, D, d, t) {
  const px = d.x * TS, py = d.y * TS, tile = D.get(d.x, d.y), locked = D.locked[D.idx(d.x, d.y)];
  const horiz = D.get(d.x - 1, d.y) === TILE.WALL;
  if (tile === TILE.DOOR) {
    g.fillStyle = '#24180e';
    if (horiz) { g.fillRect(px, py + 8, 3, 16); g.fillRect(px + TS - 3, py + 8, 3, 16); g.fillStyle = '#5a3a1e'; g.fillRect(px + 2, py + 10, TS - 4, 12); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 4; i++) g.fillRect(px + 2 + i * 7, py + 10, 1, 12); g.fillStyle = '#6b6f78'; g.fillRect(px + 2, py + 12, TS - 4, 2); g.fillRect(px + 2, py + 18, TS - 4, 2); g.fillStyle = '#d4af37'; g.fillRect(px + 21, py + 15, 3, 3); }
    else { g.fillRect(px + 8, py, 16, 3); g.fillRect(px + 8, py + TS - 3, 16, 3); g.fillStyle = '#5a3a1e'; g.fillRect(px + 10, py + 2, 12, TS - 4); g.fillStyle = 'rgba(0,0,0,.35)'; for (let i = 1; i < 4; i++) g.fillRect(px + 10, py + 2 + i * 7, 12, 1); g.fillStyle = '#6b6f78'; g.fillRect(px + 12, py + 2, 2, TS - 4); g.fillRect(px + 18, py + 2, 2, TS - 4); g.fillStyle = '#d4af37'; g.fillRect(px + 15, py + 21, 3, 3); }
    if (locked) {
      g.strokeStyle = `rgba(255,70,30,${0.55 + Math.sin(t * 6) * 0.3})`; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(px + 5, py + 5); g.lineTo(px + TS - 5, py + TS - 5); g.moveTo(px + TS - 5, py + 5); g.lineTo(px + 5, py + TS - 5); g.stroke();
    }
  } else {
    g.fillStyle = '#4a2f18';
    if (horiz) { g.fillRect(px + 1, py + 2, 5, TS - 4); g.fillStyle = '#24180e'; g.fillRect(px + TS - 3, py + 8, 3, 16); }
    else { g.fillRect(px + 2, py + 1, TS - 4, 5); g.fillStyle = '#24180e'; g.fillRect(px + 8, py + TS - 3, 16, 3); }
  }
}

export function drawTorch(g, tc, t) {
  const fl = Math.sin(t * 13 + tc.ph) * 1.2 + Math.sin(t * 7.3 + tc.ph * 2);
  g.fillStyle = '#2a1d12'; g.fillRect(tc.x - 1.5, tc.y - 2, 3, 8);
  g.fillStyle = '#6b5a3a'; g.fillRect(tc.x - 3.5, tc.y - 3, 7, 2);
  g.fillStyle = 'rgba(255,130,30,.9)'; ell(g, tc.x, tc.y - 7 + fl * 0.3, 3.6, 5.6 + fl * 0.5);
  g.fillStyle = 'rgba(255,230,130,.95)'; ell(g, tc.x, tc.y - 6, 1.8, 3);
}

export function drawChest(g, c, t) {
  g.save(); g.translate(c.x, c.y);
  g.fillStyle = 'rgba(0,0,0,.4)'; ell(g, 0, 9, 14, 4.5);
  const body = c.ornate ? '#2a1d3a' : '#6b4423', trim = c.ornate ? '#e0b84a' : '#a07a3a';
  if (c.open) { g.fillStyle = shade(body, -0.15); g.fillRect(-12, -17, 24, 11); g.fillStyle = trim; g.fillRect(-12, -17, 24, 2); }
  g.fillStyle = body; g.fillRect(-12, -4, 24, 13);
  g.fillStyle = trim; g.fillRect(-12, -4, 24, 2); g.fillRect(-12, 7, 24, 2); g.fillRect(-12, -4, 2, 13); g.fillRect(10, -4, 2, 13);
  if (!c.open) {
    g.fillStyle = shade(body, 0.18); g.beginPath(); g.moveTo(-12, -4); g.lineTo(-12, -9); g.quadraticCurveTo(0, -15, 12, -9); g.lineTo(12, -4); g.closePath(); g.fill();
    g.fillStyle = trim; g.fillRect(-7, -12, 2, 8); g.fillRect(5, -12, 2, 8);
    g.fillStyle = '#d4af37'; g.fillRect(-2.5, -6, 5, 6); g.fillStyle = '#1a0f05'; g.fillRect(-0.6, -4.5, 1.2, 2.5);
    if (c.ornate) { const p = 0.5 + Math.sin(t * 4) * 0.5; g.fillStyle = `rgba(255,220,120,${0.3 + p * 0.5})`; circ(g, -9 + p * 2, -11, 1.4); circ(g, 8, -7 + p, 1.1); g.fillStyle = '#ff4a6a'; circ(g, 0, -10, 1.6); }
  } else { g.fillStyle = '#120a06'; g.fillRect(-10, -4, 20, 4); }
  g.restore();
}

export function drawStairs(g, s, t) {
  g.save(); g.translate(s.x, s.y);
  g.fillStyle = '#050405'; g.fillRect(-15, -15, 30, 30);
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(140,128,115,${0.6 - i * 0.11})`; g.fillRect(-14 + i * 1.5, -14 + i * 6, 28 - i * 3, 4); }
  g.strokeStyle = `rgba(95,224,255,${0.35 + Math.sin(t * 3) * 0.2})`; g.lineWidth = 2; g.strokeRect(-16, -16, 32, 32);
  g.restore();
}

export function drawPortal(g, p, t) {
  g.save(); g.translate(p.x, p.y);
  const gr = g.createRadialGradient(0, 0, 2, 0, 0, 30); gr.addColorStop(0, 'rgba(240,200,255,.9)'); gr.addColorStop(0.5, 'rgba(150,60,220,.6)'); gr.addColorStop(1, 'rgba(60,0,120,0)');
  g.fillStyle = gr; ell(g, 0, 0, 22, 30);
  for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(210,150,255,${0.75 - i * 0.2})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(0, 0, 14 + i * 5, 22 + i * 5, 0, t * (2 + i) + i, t * (2 + i) + i + 4.4); g.stroke(); }
  g.restore();
}

export function drawGround(g, d, t) {
  const bob = Math.sin(t * 3 + d.x * 0.1) * 2;
  g.save(); g.translate(d.x, d.y);
  if (d.gold) {
    g.fillStyle = 'rgba(0,0,0,.35)'; ell(g, 0, 5, 7, 2.5);
    g.fillStyle = '#b8861a'; circ(g, -2, 2, 4); circ(g, 3, 3, 3.6); g.fillStyle = '#ffd24a'; circ(g, 0, 0, 4.2); g.fillStyle = '#fff3b0'; circ(g, -1, -1, 1.3);
  } else {
    const it = d.item, col = RARITY[it.rarity].color;
    if (it.rarity >= 2) { const a = 0.18 + Math.sin(t * 3) * 0.06; const gr = g.createLinearGradient(0, -60, 0, 8); gr.addColorStop(0, rgba(col, 0)); gr.addColorStop(1, rgba(col, a * 2)); g.fillStyle = gr; g.fillRect(-5, -60, 10, 66); }
    g.fillStyle = 'rgba(0,0,0,.35)'; ell(g, 0, 7, 9, 3);
    g.strokeStyle = rgba(col, 0.7); g.lineWidth = 1.2; g.beginPath(); g.ellipse(0, 7, 11, 4, 0, 0, TAU); g.stroke();
    g.drawImage(iconCanvas(it.icon, col), -11, -14 + bob, 22, 22);
  }
  g.restore();
}

// métodos de Dungeon definidos neste módulo (instalados na classe com mixin())
export const dungeonRenderMethods = {
  // pré-renderiza o mapa estático em um canvas fora da tela
  prerender() {
    const c = document.createElement('canvas'); c.width = this.W * TS; c.height = this.H * TS;
    const g = c.getContext('2d'), th = this.theme, r = new RNG(this.seed ^ 0x9e3779b9);
    g.fillStyle = '#040305'; g.fillRect(0, 0, c.width, c.height);
    const deco = th.deco === 'mixed' ? ['bones', 'webs', 'blood', 'runes'] : [th.deco];
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      const t = this.get(x, y), px = x * TS, py = y * TS;
      if (!isWallTile(t)) {
        g.fillStyle = shade(th.floor, r.range(-0.07, 0.07)); g.fillRect(px, py, TS, TS);
        // lajotas
        g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(px, py, TS, 1); g.fillRect(px, py, 1, TS);
        if (r.chance(0.5)) g.fillRect(px + 1, py + 16, TS - 1, 1); else g.fillRect(px + 16, py + 1, 1, TS - 1);
        g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(px + 1, py + 1, TS - 2, 1);
        for (let k = 0; k < 4; k++) { g.fillStyle = r.chance(0.5) ? 'rgba(0,0,0,0.18)' : 'rgba(255,255,255,0.05)'; g.fillRect(px + r.int(2, 29), py + r.int(2, 29), r.int(1, 2), r.int(1, 2)); }
        if (r.chance(0.1)) { g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1; g.beginPath(); let cx = px + r.int(4, 28), cy = py + r.int(4, 28); g.moveTo(cx, cy); for (let k = 0; k < 3; k++) { cx += r.int(-7, 7); cy += r.int(-7, 7); g.lineTo(cx, cy); } g.stroke(); }
        if (r.chance(0.05)) { g.fillStyle = 'rgba(90,90,90,0.5)'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(px + r.int(5, 27), py + r.int(5, 27), r.range(1, 2.5), 0, TAU); g.fill(); } }
        if (r.chance(0.055)) this.drawDecor(g, r.pick(deco), px, py, r);
      } else {
        let adj = false;
        for (const [dx, dy] of DIRS8) { const n = this.get(x + dx, y + dy); if (this.inb(x + dx, y + dy) && !isWallTile(n)) { adj = true; break; } }
        if (!adj) continue;
        g.fillStyle = shade(th.top, r.range(-0.08, 0.08)); g.fillRect(px, py, TS, TS);
        g.fillStyle = 'rgba(0,0,0,0.28)';
        for (let by = 0; by < TS; by += 8) { g.fillRect(px, py + by, TS, 1); const off = (by / 8) % 2 ? 8 : 0; for (let bx = off; bx < TS; bx += 16) g.fillRect(px + bx, py + by, 1, 8); }
        g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(px, py, TS, 1);
        const below = this.get(x, y + 1);
        if (this.inb(x, y + 1) && !isWallTile(below)) {
          const fy = py + TS - 14;
          g.fillStyle = shade(th.face, r.range(-0.06, 0.06)); g.fillRect(px, fy, TS, 14);
          g.fillStyle = 'rgba(0,0,0,0.32)';
          for (let by = 0; by < 14; by += 7) { g.fillRect(px, fy + by, TS, 1); const off = (by / 7) % 2 ? 6 : 0; for (let bx = off; bx < TS; bx += 12) g.fillRect(px + bx, fy + by, 1, 7); }
          g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(px, fy, TS, 2);
          g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(px, py + TS - 2, TS, 2);
        }
        if (t === TILE.SECRET) {   // rachaduras discretas: o jogador atento percebe
          g.strokeStyle = 'rgba(0,0,0,0.7)'; g.lineWidth = 1.4; g.beginPath();
          g.moveTo(px + 6, py + 5); g.lineTo(px + 13, py + 13); g.lineTo(px + 10, py + 20); g.lineTo(px + 17, py + 27);
          g.moveTo(px + 13, py + 13); g.lineTo(px + 22, py + 11); g.lineTo(px + 27, py + 17); g.stroke();
          g.strokeStyle = 'rgba(200,170,255,0.22)'; g.lineWidth = 0.8; g.stroke();
        }
      }
    }
    // sombras projetadas pelas paredes
    for (let y = 0; y < this.H; y++) for (let x = 0; x < this.W; x++) {
      if (isWallTile(this.get(x, y))) continue;
      const px = x * TS, py = y * TS;
      if (isWallTile(this.get(x, y - 1))) { const gr = g.createLinearGradient(0, py, 0, py + 10); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px, py, TS, 10); }
      if (isWallTile(this.get(x - 1, y))) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px, py, 5, TS); }
      if (isWallTile(this.get(x + 1, y))) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(px + TS - 4, py, 4, TS); }
    }
    // círculo ritual na sala do chefe
    if (this.bossRoom) {
      const b = this.bossRoom, cx = (b.cx + 0.5) * TS, cy = (b.cy + 0.5) * TS;
      g.strokeStyle = 'rgba(160,30,30,0.45)'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 110, 0, TAU); g.stroke();
      g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, 96, 0, TAU); g.stroke();
      g.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * TAU * 2 / 5; const X = cx + Math.cos(a) * 96, Y = cy + Math.sin(a) * 96; i ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke();
    }
    this.canvas = c;
  },
  drawDecor(g, type, px, py, r) {
    const cx = px + r.int(8, 24), cy = py + r.int(8, 24);
    g.save();
    if (type === 'bones') {
      g.strokeStyle = 'rgba(220,210,190,0.55)'; g.lineWidth = 2; g.lineCap = 'round';
      const a = r.range(0, TAU); g.beginPath(); g.moveTo(cx - Math.cos(a) * 6, cy - Math.sin(a) * 6); g.lineTo(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6); g.stroke();
      if (r.chance(0.35)) { g.fillStyle = 'rgba(220,210,190,0.6)'; g.beginPath(); g.arc(cx + 6, cy - 4, 4, 0, TAU); g.fill(); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(cx + 4, cy - 5, 1.5, 1.5); g.fillRect(cx + 7, cy - 5, 1.5, 1.5); }
    } else if (type === 'webs') {
      g.strokeStyle = 'rgba(230,230,230,0.22)'; g.lineWidth = 0.8;
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 14, cy + Math.sin(a) * 14); g.stroke(); }
      for (let rr = 4; rr < 14; rr += 4) { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * TAU; const X = cx + Math.cos(a) * rr, Y = cy + Math.sin(a) * rr; k ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.stroke(); }
    } else if (type === 'blood') {
      g.fillStyle = 'rgba(110,10,10,0.5)'; g.beginPath(); g.ellipse(cx, cy, r.range(4, 9), r.range(3, 6), r.range(0, 3), 0, TAU); g.fill();
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(cx + r.int(-9, 9), cy + r.int(-9, 9), r.range(1, 2), 0, TAU); g.fill(); }
    } else if (type === 'lava') {
      g.strokeStyle = 'rgba(255,90,20,0.55)'; g.lineWidth = 1.5; g.beginPath(); let x = cx - 8, y = cy; g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += r.int(3, 6); y += r.int(-4, 4); g.lineTo(x, y); } g.stroke();
      g.strokeStyle = 'rgba(255,200,80,0.35)'; g.lineWidth = 0.6; g.stroke();
    } else if (type === 'runes') {
      g.strokeStyle = 'rgba(180,120,255,0.3)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, 7, 0, TAU); g.stroke();
      g.beginPath(); g.moveTo(cx - 4, cy + 3); g.lineTo(cx, cy - 5); g.lineTo(cx + 4, cy + 3); g.moveTo(cx - 3, cy); g.lineTo(cx + 3, cy); g.stroke();
    }
    g.restore();
  },
};
