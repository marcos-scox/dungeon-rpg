/**
 * Ícones de itens e habilidades desenhados em canvas e convertidos em imagem.
 */
import { TAU, rgba } from '../core/utils.js';

export function starPts(cx, cy, R, r, n) { const p = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r : R; p.push(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } return p; }

export function drawIcon(g, type, col) {
  col = col || '#ffffff';
  g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (w, c, p) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
  const poly = (c, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
  const dot = (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
  const glow = (c, x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(c, 0.85)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const arrow = (x1, y1, x2, y2, c) => { line(2, '#d9cfb4', [x1, y1, x2, y2]); const a = Math.atan2(y2 - y1, x2 - x1); poly(c || '#c7ccd4', [x2 + Math.cos(a) * 5, y2 + Math.sin(a) * 5, x2 + Math.cos(a + 2.5) * 5, y2 + Math.sin(a + 2.5) * 5, x2 + Math.cos(a - 2.5) * 5, y2 + Math.sin(a - 2.5) * 5]); line(2, '#b33', [x1, y1, x1 + Math.cos(a) * 5, y1 + Math.sin(a) * 5]); };
  switch (type) {
    case 'sword': case 'sword2': {
      const k = type === 'sword2' ? 1.3 : 1;
      g.translate(24, 24); g.rotate(Math.PI / 4);
      poly('#dfe3ea', [-3.5 * k, 5, -3.5 * k, -17, 0, -22, 3.5 * k, -17, 3.5 * k, 5]);
      g.fillStyle = '#9aa1ad'; g.fillRect(-0.8, -18, 1.6, 22);
      g.fillStyle = '#c9a24a'; g.fillRect(-10 * k, 5, 20 * k, 4);
      g.fillStyle = '#5a3a1e'; g.fillRect(-2.2, 9, 4.4, 9);
      dot('#c9a24a', 0, 20, 3.2); break;
    }
    case 'axe': {
      g.translate(24, 24); g.rotate(Math.PI / 4);
      g.fillStyle = '#6b4423'; g.fillRect(-2, -18, 4, 38);
      poly('#c7ccd4', [2, -18, 14, -22, 17, -10, 14, 2, 2, -4]);
      poly('#8d939c', [2, -16, 9, -17, 9, -6, 2, -6]);
      poly('#c7ccd4', [-2, -16, -8, -14, -8, -8, -2, -8]); break;
    }
    case 'mace': {
      g.translate(24, 24); g.rotate(Math.PI / 4);
      g.fillStyle = '#5a3a1e'; g.fillRect(-2, -6, 4, 26); dot('#c9a24a', 0, 21, 3);
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; poly('#9aa1ad', [Math.cos(a) * 7, -14 + Math.sin(a) * 7, Math.cos(a + 0.25) * 13, -14 + Math.sin(a + 0.25) * 13, Math.cos(a + 0.5) * 7, -14 + Math.sin(a + 0.5) * 7]); }
      dot('#b9bec7', 0, -14, 8.5); dot('#7e848e', 2, -12, 3); break;
    }
    case 'staff': {
      line(4, '#6b4423', [12, 42, 33, 13]); line(2, '#c9a24a', [29, 18, 34, 21]);
      glow(col, 35, 11, 13); dot('#bfe3ff', 35, 11, 5.5); dot('#fff', 33.5, 9.5, 2); break;
    }
    case 'wand': { line(3, '#4a2d18', [12, 38, 31, 17]); glow(col, 33, 14, 12); poly('#fff6c8', starPts(33, 14, 7.5, 3, 5)); break; }
    case 'orb': {
      glow(col, 24, 21, 21); dot('#2a1740', 24, 21, 12); dot('#5d2d8a', 21, 18, 8); dot('#d9b6ff', 19, 15, 3);
      poly('#c9a24a', [14, 32, 34, 32, 30, 40, 18, 40]); break;
    }
    case 'bow': case 'bow2': {
      g.lineWidth = type === 'bow2' ? 4.5 : 3.5; g.strokeStyle = type === 'bow2' ? '#5a341a' : '#8a5426';
      g.beginPath(); g.arc(14, 24, 20, -1.15, 1.15); g.stroke();
      const ex = 14 + Math.cos(1.15) * 20, ey = Math.sin(1.15) * 20;
      line(1, '#e8e0c8', [ex, 24 - ey, ex, 24 + ey]);
      arrow(8, 24, 40, 24, col); break;
    }
    case 'crossbow': {
      g.fillStyle = '#6b4423'; g.fillRect(8, 21, 30, 6); g.fillStyle = '#3a2a1a'; g.fillRect(8, 27, 6, 8);
      g.strokeStyle = '#8a8f98'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(31, 7); g.quadraticCurveTo(41, 24, 31, 41); g.stroke();
      line(1, '#e8e0c8', [31, 7, 22, 24, 31, 41]); arrow(16, 24, 42, 24, col); break;
    }
    case 'armor': {
      poly('#7c818b', [14, 10, 20, 8, 24, 12, 28, 8, 34, 10, 40, 16, 36, 22, 34, 20, 34, 40, 14, 40, 14, 20, 12, 22, 8, 16]);
      poly('#a3a9b3', [18, 12, 24, 16, 30, 12, 30, 36, 18, 36]);
      g.fillStyle = col; g.globalAlpha = 0.85; g.fillRect(22, 18, 4, 16); g.globalAlpha = 1;
      line(1.5, 'rgba(0,0,0,.4)', [18, 27, 30, 27]); break;
    }
    case 'helmet': {
      g.fillStyle = '#8f959f'; g.beginPath(); g.arc(24, 27, 15, Math.PI, 0); g.lineTo(39, 37); g.lineTo(9, 37); g.closePath(); g.fill();
      g.fillStyle = '#b9bec7'; g.beginPath(); g.moveTo(24, 27); g.arc(24, 27, 15, Math.PI, Math.PI * 1.45); g.closePath(); g.fill();
      g.fillStyle = '#1a1418'; g.fillRect(14, 27, 20, 3.5); g.fillRect(22.5, 27, 3, 9);
      poly(col, [24, 5, 28, 13, 20, 13]); break;
    }
    case 'boots': {
      poly('#6b4a2e', [12, 8, 26, 8, 26, 30, 38, 33, 41, 40, 12, 40]);
      g.fillStyle = '#3d2a18'; g.fillRect(12, 37, 29, 4);
      g.fillStyle = col; g.fillRect(12, 12, 14, 3);
      line(1.2, 'rgba(0,0,0,.35)', [14, 21, 24, 21]); break;
    }
    case 'ring': {
      g.lineWidth = 5; g.strokeStyle = '#d4af37'; g.beginPath(); g.ellipse(24, 29, 12, 10, 0, 0, TAU); g.stroke();
      g.lineWidth = 1.5; g.strokeStyle = '#fff1b0'; g.beginPath(); g.ellipse(24, 29, 12, 10, 0, Math.PI * 1.1, Math.PI * 1.5); g.stroke();
      glow(col, 24, 16, 13); poly(col, [24, 8, 31, 16, 24, 23, 17, 16]); poly('rgba(255,255,255,.75)', [24, 9.5, 27.5, 14, 24, 16]); break;
    }
    case 'potion_hp': case 'potion_mp': case 'elixir': {
      const liq = type === 'potion_hp' ? '#d22b35' : type === 'potion_mp' ? '#2f6bea' : '#ff8a1e';
      glow(liq, 24, 30, 19);
      g.fillStyle = 'rgba(210,230,255,.35)'; g.beginPath(); g.arc(24, 30, 12, 0, TAU); g.fill(); g.fillRect(20, 10, 8, 10);
      g.fillStyle = liq; g.beginPath(); g.arc(24, 30, 10.5, -0.25, Math.PI + 0.25); g.fill();
      g.fillStyle = '#7a5130'; g.fillRect(19, 6, 10, 5);
      dot('rgba(255,255,255,.75)', 19, 26, 2.5); break;
    }
    case 'tome': {
      g.fillStyle = '#5a1f2a'; g.fillRect(10, 8, 26, 34); g.fillStyle = '#e8dcc0'; g.fillRect(36, 10, 3, 30);
      g.strokeStyle = '#d4af37'; g.lineWidth = 1.5; g.strokeRect(13, 11, 20, 28);
      glow(col, 23, 25, 13); poly('#ffd96a', starPts(23, 25, 7, 3, 5)); break;
    }
    case 'scroll': case 'map': {
      g.fillStyle = '#d9c79a'; g.fillRect(12, 12, 24, 24); g.fillStyle = '#b89f6a'; g.fillRect(9, 9, 30, 6); g.fillRect(9, 33, 30, 6);
      if (type === 'map') { line(1.5, '#7a5a30', [15, 21, 20, 25, 26, 19, 32, 28]); line(2, '#a02a1e', [29, 23, 33, 27]); line(2, '#a02a1e', [33, 23, 29, 27]); }
      else { line(1.2, '#6b5330', [15, 19, 33, 19]); line(1.2, '#6b5330', [15, 24, 31, 24]); line(1.2, '#6b5330', [15, 29, 28, 29]); glow('#7fd0ff', 24, 24, 12); }
      break;
    }
    case 'rune_shard': case 'rune_air': case 'rune_water': case 'rune_earth': case 'rune_fire': case 'rune_ancient': {
      const P = { rune_shard: ['#8c7c68', '#d8c7a8', '#f3e6c8'], rune_air: ['#3f8fb0', '#bff0ff', '#ffffff'], rune_water: ['#1f6f7a', '#7ff5e0', '#e8fffb'],
        rune_earth: ['#6b4f2e', '#e1bd7d', '#fff0c8'], rune_fire: ['#8a2414', '#ff8a3a', '#ffe7a0'], rune_ancient: ['#4a2a6a', '#ffb24a', '#fff2c0'] }[type];
      glow(P[1], 24, 25, type === 'rune_ancient' ? 24 : 18);
      const stone = type === 'rune_shard' ? [16, 12, 31, 9, 36, 22, 30, 39, 15, 36, 11, 24] : [24, 5, 38, 15, 36, 34, 24, 43, 12, 34, 10, 15];
      poly('#140e0a', stone.map((v, i) => v + (i % 2 ? 1.5 : 1.5)));
      poly(P[0], stone);
      poly(rgba(P[1], 0.35), stone.slice(0, 6).concat([24, 24]));
      g.lineWidth = 2.4; g.strokeStyle = P[2];
      g.beginPath();
      if (type === 'rune_air') { g.moveTo(16, 20); g.quadraticCurveTo(24, 14, 32, 20); g.moveTo(15, 27); g.quadraticCurveTo(24, 21, 33, 27); g.moveTo(18, 33); g.quadraticCurveTo(24, 29, 30, 33); }
      else if (type === 'rune_water') { g.moveTo(24, 14); g.quadraticCurveTo(32, 26, 24, 34); g.quadraticCurveTo(16, 26, 24, 14); g.moveTo(17, 37); g.quadraticCurveTo(24, 33, 31, 37); }
      else if (type === 'rune_earth') { g.moveTo(16, 33); g.lineTo(24, 15); g.lineTo(32, 33); g.closePath(); g.moveTo(20, 27); g.lineTo(28, 27); }
      else if (type === 'rune_fire') { g.moveTo(24, 13); g.quadraticCurveTo(33, 24, 27, 34); g.quadraticCurveTo(24, 28, 21, 34); g.quadraticCurveTo(15, 24, 24, 13); }
      else if (type === 'rune_ancient') { g.arc(24, 24, 8, 0, TAU); g.moveTo(24, 11); g.lineTo(24, 37); g.moveTo(11, 24); g.lineTo(37, 24); }
      else { g.moveTo(19, 18); g.lineTo(28, 30); g.moveTo(28, 18); g.lineTo(21, 31); }
      g.stroke();
      if (type === 'rune_ancient') poly('#ffffff', starPts(24, 24, 4, 1.6, 4));
      break;
    }
    // ---------- ícones de habilidades ----------
    case 'arcane': { glow('#7fb8ff', 24, 24, 22); dot('#cfe6ff', 24, 24, 7); poly('#ffffff', starPts(24, 24, 13, 3, 4)); break; }
    case 'arrow': { arrow(9, 39, 39, 9, '#e0e0e0'); break; }
    case 'cleave': {
      glow('#ff9a3a', 24, 26, 22); g.lineWidth = 6; g.strokeStyle = '#ffd08a'; g.beginPath(); g.arc(17, 31, 18, -1.7, 0.35); g.stroke();
      g.lineWidth = 2; g.strokeStyle = '#fff'; g.beginPath(); g.arc(17, 31, 12, -1.5, 0.15); g.stroke(); break;
    }
    case 'charge': { glow('#ffb04a', 24, 24, 20); line(4, '#a86a2a', [6, 14, 17, 24, 6, 34]); line(4, '#ffb04a', [17, 14, 28, 24, 17, 34]); line(4, '#fff3d0', [28, 14, 39, 24, 28, 34]); break; }
    case 'quake': {
      glow('#c98a3a', 24, 32, 22); g.fillStyle = '#6a4a2a'; g.fillRect(4, 33, 40, 9);
      line(2.5, '#ffcf7a', [24, 34, 20, 28, 26, 21, 21, 12]); line(2, '#ffcf7a', [24, 34, 31, 29, 29, 23]); line(2, '#ffcf7a', [18, 34, 11, 29]);
      dot('#8a6a4a', 10, 20, 2.5); dot('#8a6a4a', 37, 16, 2); dot('#8a6a4a', 33, 9, 1.5); break;
    }
    case 'fire': {
      glow('#ff5a1a', 24, 28, 23);
      g.fillStyle = '#ff6a1a'; g.beginPath(); g.moveTo(24, 5); g.bezierCurveTo(37, 18, 38, 31, 24, 43); g.bezierCurveTo(10, 31, 12, 18, 24, 5); g.fill();
      g.fillStyle = '#ffd24a'; g.beginPath(); g.moveTo(24, 18); g.bezierCurveTo(31, 26, 31, 34, 24, 41); g.bezierCurveTo(17, 34, 17, 26, 24, 18); g.fill(); break;
    }
    case 'ice': {
      glow('#7fd8ff', 24, 24, 23);
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; const ex = 24 + Math.cos(a) * 17, ey = 24 + Math.sin(a) * 17; line(3, '#e8f8ff', [24, 24, ex, ey]); const mx = 24 + Math.cos(a) * 10, my = 24 + Math.sin(a) * 10; line(2, '#bfeaff', [mx, my, mx + Math.cos(a + 0.8) * 5, my + Math.sin(a + 0.8) * 5]); line(2, '#bfeaff', [mx, my, mx + Math.cos(a - 0.8) * 5, my + Math.sin(a - 0.8) * 5]); }
      dot('#fff', 24, 24, 3); break;
    }
    case 'zap': { glow('#8fd0ff', 24, 24, 23); poly('#f4fbff', [29, 3, 13, 26, 23, 26, 17, 45, 35, 19, 25, 19, 31, 3]); break; }
    case 'multi': { glow('#c9e27a', 14, 34, 16); arrow(10, 38, 40, 8); arrow(10, 38, 42, 24); arrow(10, 38, 24, 6); break; }
    case 'pierce': { glow('#8fffd0', 24, 24, 22); g.strokeStyle = '#8fffd0'; g.lineWidth = 2; g.beginPath(); g.ellipse(20, 28, 4, 9, 0.8, 0, TAU); g.stroke(); g.beginPath(); g.ellipse(30, 18, 4, 9, 0.8, 0, TAU); g.stroke(); arrow(6, 42, 42, 6, '#ffffff'); break; }
    case 'rain': { glow('#c9e27a', 24, 38, 18); for (let i = 0; i < 4; i++) arrow(8 + i * 10, 4 + (i % 2) * 6, 8 + i * 10, 24 + (i % 2) * 6 + 10); g.strokeStyle = 'rgba(255,240,200,.5)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(24, 42, 18, 4, 0, 0, TAU); g.stroke(); break; }
    case 'shield': {
      glow('#ffd36a', 24, 24, 23);
      g.fillStyle = '#8a8e96'; g.beginPath(); g.moveTo(24, 5); g.lineTo(40, 11); g.quadraticCurveTo(40, 33, 24, 44); g.quadraticCurveTo(8, 33, 8, 11); g.closePath(); g.fill();
      g.fillStyle = '#9b2d22'; g.beginPath(); g.moveTo(24, 9); g.lineTo(36, 13.5); g.quadraticCurveTo(36, 31, 24, 40); g.quadraticCurveTo(12, 31, 12, 13.5); g.closePath(); g.fill();
      line(3, '#d9a441', [24, 12, 24, 36]); line(3, '#d9a441', [15, 21, 33, 21]); break;
    }
    case 'arcburst': { glow('#b48cff', 24, 24, 23); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(2.5, '#e6d8ff', [24 + Math.cos(a) * 8, 24 + Math.sin(a) * 8, 24 + Math.cos(a) * 19, 24 + Math.sin(a) * 19]); } g.strokeStyle = '#c9a8ff'; g.lineWidth = 2.5; g.beginPath(); g.arc(24, 24, 12, 0, TAU); g.stroke(); poly('#ffffff', starPts(24, 24, 7, 3, 4)); break; }
    case 'snipe': { glow('#ffd24a', 30, 18, 18); g.strokeStyle = '#ffd24a'; g.lineWidth = 2; g.beginPath(); g.arc(30, 18, 9, 0, TAU); g.stroke(); line(1.5, '#ffd24a', [30, 6, 30, 30]); line(1.5, '#ffd24a', [18, 18, 42, 18]); arrow(6, 42, 30, 18, '#ffffff'); break; }
    case 'regen': { glow('#6dff7a', 24, 26, 23); g.fillStyle = '#3fbf4a'; g.beginPath(); g.moveTo(24, 41); g.bezierCurveTo(4, 27, 10, 8, 24, 17); g.bezierCurveTo(38, 8, 44, 27, 24, 41); g.fill(); line(4, '#eaffea', [24, 19, 24, 35]); line(4, '#eaffea', [16, 27, 32, 27]); break; }
    case 'devastate': { glow('#ff7a3a', 24, 28, 23); g.fillStyle = '#7a5a3a'; g.fillRect(6, 36, 36, 6); line(5, '#6b4423', [12, 8, 26, 30]); g.fillStyle = '#9aa0a8'; g.beginPath(); g.ellipse(28, 31, 9, 6, 0.6, 0, TAU); g.fill(); line(2.5, '#ffcf7a', [33, 38, 40, 30]); line(2.5, '#ffcf7a', [24, 39, 18, 33]); line(2, '#ffcf7a', [36, 41, 44, 39]); break; }
    case 'elfstep': { glow('#9affc8', 24, 24, 22); g.fillStyle = '#6fe0a0'; g.beginPath(); g.moveTo(10, 38); g.quadraticCurveTo(14, 10, 40, 8); g.quadraticCurveTo(34, 32, 10, 38); g.fill(); line(1.5, '#eafff3', [12, 36, 36, 11]); line(2.5, 'rgba(220,255,240,.8)', [4, 26, 14, 26]); line(2.5, 'rgba(220,255,240,.6)', [6, 32, 16, 32]); break; }
    case 'stoneskin': { glow('#c8b89a', 24, 24, 22); poly('#8a8274', [10, 14, 22, 6, 38, 10, 42, 26, 34, 40, 16, 42, 6, 28]); line(2, '#5a5448', [22, 6, 20, 20, 30, 28, 34, 40]); line(2, '#5a5448', [20, 20, 8, 24]); line(2, '#b8ad98', [30, 28, 41, 24]); break; }
    case 'nordic': { glow('#ff4a2a', 24, 26, 23); g.fillStyle = '#9aa0a8'; g.beginPath(); g.arc(24, 28, 12, Math.PI, 0); g.fill(); g.fillRect(12, 27, 24, 5); g.fillStyle = '#e8dcc0'; g.beginPath(); g.moveTo(13, 24); g.quadraticCurveTo(4, 18, 6, 6); g.quadraticCurveTo(10, 16, 16, 19); g.fill(); g.beginPath(); g.moveTo(35, 24); g.quadraticCurveTo(44, 18, 42, 6); g.quadraticCurveTo(38, 16, 32, 19); g.fill(); line(2, '#ffd24a', [24, 16, 24, 32]); break; }
    case 'dodge': { glow('#9fd8ff', 24, 24, 20); g.lineWidth = 3.5; g.strokeStyle = '#dff3ff'; g.beginPath(); g.arc(24, 24, 14, -2.6, 0.8); g.stroke(); g.lineWidth = 2; g.strokeStyle = '#7fbfff'; g.beginPath(); g.arc(24, 24, 8, 0.6, 3.8); g.stroke(); poly('#dff3ff', [38, 30, 31, 33, 35, 26]); break; }
  }
  g.restore();
}

export const ICON_CV = {}, ICON_URL = {};

export function iconCanvas(type, col) { const k = type + '|' + col; if (!ICON_CV[k]) { const c = document.createElement('canvas'); c.width = c.height = 48; drawIcon(c.getContext('2d'), type, col); ICON_CV[k] = c; } return ICON_CV[k]; }

export function iconURL(type, col) { const k = type + '|' + col; if (!ICON_URL[k]) ICON_URL[k] = iconCanvas(type, col).toDataURL(); return ICON_URL[k]; }

export function paintIcon(canvas, type, col) { const g = canvas.getContext('2d'); g.clearRect(0, 0, canvas.width, canvas.height); g.drawImage(iconCanvas(type, col), 0, 0, canvas.width, canvas.height); }
