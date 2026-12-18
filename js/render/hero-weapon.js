/**
 * Arma equipada desenhada na mão do herói, por cima das folhas de sprite.
 *
 * As folhas de personagem trazem uma arma pintada na arte. Para mostrar a arma que
 * o jogador equipou, a arma do item é desenhada na mesma mão e na mesma pose da
 * arma pintada, em unidades de pixel da folha (cada quadro tem 76×82 px), e cobre
 * a arma original. Cada tipo de item (ícone) tem o próprio desenho e a raridade
 * muda o metal, a gema e o brilho.
 */
import { RARITY } from '../inventory/items.js';
import { FL } from './draw-utils.js';

// Pose da arma em cada quadro da folha (0 frente, 1 perfil esquerdo, 2 costas, 3 perfil direito).
// hx/hy: posição da mão relativa à caixa visível do quadro (0–1); ang: direção da mão até a ponta;
// behind: desenhar antes do corpo (arma às costas).
export const WEAPON_POSES = {
  warrior: {
    0: { hx: 0.16, hy: 0.62, ang: 1.95, behind: false },
    1: { hx: 0.74, hy: 0.64, ang: 0.95, behind: false },
    2: { hx: 0.86, hy: 0.58, ang: 1.25, behind: true },
    3: { hx: 0.62, hy: 0.62, ang: 1.05, behind: false },
  },
  mage: {
    0: { hx: 0.86, hy: 0.57, ang: -1.5, behind: false },
    1: { hx: 0.78, hy: 0.58, ang: -1.45, behind: false },
    2: { hx: 0.14, hy: 0.55, ang: -1.5, behind: true },
    3: { hx: 0.84, hy: 0.57, ang: -1.5, behind: false },
  },
  archer: {
    0: { hx: 0.82, hy: 0.62, ang: -0.15, behind: false },
    1: { hx: 0.80, hy: 0.66, ang: -0.1, behind: false },
    2: { hx: 0.50, hy: 0.30, ang: 0.95, behind: true },
    3: { hx: 0.84, hy: 0.62, ang: -0.1, behind: false },
  },
};

const METAL = ['#cfd4dc', '#d6dde6', '#c9d8f2', '#ddd0f4', '#f3c86a'];
const METAL_DARK = ['#7e858f', '#7d8a86', '#6d7f9e', '#7d6a9a', '#a0651c'];
const WOOD = '#6b4423', WOOD_DARK = '#3e2614', GRIP = '#4a2d18', GOLD = '#d9a441';

const col = c => (FL ? '#ffffff' : c);

function poly(g, c, pts) { g.fillStyle = col(c); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); }
function outline(g, pts, w) { g.strokeStyle = FL ? '#ffffff' : 'rgba(12,8,10,.92)'; g.lineWidth = w || 1.4; g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.stroke(); }
function shape(g, c, pts, w) { outline(g, pts, (w || 1.4) * 2); poly(g, c, pts); }
function bar(g, c, x0, y0, x1, y1, w) {
  g.lineCap = 'round';
  g.strokeStyle = FL ? '#ffffff' : 'rgba(12,8,10,.92)'; g.lineWidth = w + 2.2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
  g.strokeStyle = col(c); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
}
function dot(g, c, x, y, r) { g.fillStyle = FL ? '#ffffff' : 'rgba(12,8,10,.92)'; g.beginPath(); g.arc(x, y, r + 1.1, 0, Math.PI * 2); g.fill(); g.fillStyle = col(c); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
function glow(g, c, x, y, r, a) {
  if (FL) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, hexA(c, a)); gr.addColorStop(1, hexA(c, 0));
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
}
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; }

// Desenha o item com a empunhadura na origem, apontando para +x (unidades: px da folha).
export function drawWeaponShape(g, item, t, o = {}) {
  const r = Math.max(0, Math.min(4, item.rarity | 0)), gem = RARITY[r].color, metal = METAL[r], dark = METAL_DARK[r];
  const pulse = 0.6 + Math.sin((t || 0) * 4) * 0.25;
  g.save(); g.lineJoin = 'round';
  switch (item.icon) {
    case 'sword': case 'sword2': {
      const big = item.icon === 'sword2', L = big ? 40 : 31, W = big ? 4.6 : 3.4;
      if (r >= 3) glow(g, gem, L * 0.6, 0, L * 0.55, 0.28 * pulse);
      bar(g, GRIP, -6, 0, 3, 0, 3);
      dot(g, GOLD, -7, 0, 2.2);
      shape(g, metal, [5, -W, L - 5, -W, L + 1, 0, L - 5, W, 5, W]);
      poly(g, dark, [6, -0.6, L - 4, -0.6, L - 4, 0.6, 6, 0.6]);
      shape(g, r >= 4 ? '#ffd36a' : GOLD, [2.5, -8.5 - (big ? 1 : 0), 5.5, -8.5 - (big ? 1 : 0), 5.5, 8.5 + (big ? 1 : 0), 2.5, 8.5 + (big ? 1 : 0)], 0.9);
      if (r >= 1) dot(g, gem, 4, 0, 1.6);
      break;
    }
    case 'axe': {
      if (r >= 3) glow(g, gem, 26, -3, 18, 0.3 * pulse);
      bar(g, WOOD, -8, 0, 31, 0, 3.2);
      shape(g, metal, [20, -2, 23, -10, 29, -15, 35, -9, 37, 0, 35, 7, 29, 11, 23, 7, 20, 2]);
      poly(g, dark, [22, -1.5, 25, -8, 28, -10, 27, 6, 25, 6, 22, 1.5]);
      g.strokeStyle = col('#ffffff'); g.globalAlpha = FL ? 1 : 0.55; g.lineWidth = 1; g.beginPath(); g.moveTo(31, -12); g.quadraticCurveTo(37, -2, 31, 9); g.stroke(); g.globalAlpha = 1;
      shape(g, metal, [18, -1.5, 13, -5.5, 13, 1.5, 18, 1.5], 0.9);
      if (r >= 1) dot(g, gem, 24, 0, 1.6);
      break;
    }
    case 'mace': {
      if (r >= 3) glow(g, gem, 27, 0, 16, 0.32 * pulse);
      bar(g, GRIP, -6, 0, 22, 0, 3.4);
      dot(g, GOLD, -7, 0, 2);
      for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; shape(g, dark, [27 + Math.cos(a) * 5, Math.sin(a) * 5, 27 + Math.cos(a + 0.3) * 10, Math.sin(a + 0.3) * 10, 27 + Math.cos(a + 0.6) * 5, Math.sin(a + 0.6) * 5], 0.7); }
      dot(g, metal, 27, 0, 6.2);
      if (r >= 1) dot(g, gem, 27, 0, 2);
      break;
    }
    case 'staff': {
      glow(g, r >= 1 ? gem : '#8fd0ff', 38, 0, 13 + r * 2, (0.35 + r * 0.08) * pulse + (o.cast ? 0.25 : 0));
      bar(g, WOOD, -30, 0, 33, 0, 3);
      bar(g, GOLD, 29, 0, 32, 0, 4.2);
      shape(g, WOOD_DARK, [32, -1, 41, -6.5, 38, 0, 41, 6.5, 32, 1], 0.8);
      dot(g, r >= 1 ? gem : '#bfe3ff', 38, 0, 4.2);
      dot(g, '#ffffff', 37, -1.3, 1.3);
      break;
    }
    case 'wand': {
      glow(g, r >= 1 ? gem : '#fff1a8', 26, 0, 12 + r * 2, (0.4 + r * 0.08) * pulse + (o.cast ? 0.25 : 0));
      bar(g, '#3a2414', -4, 0, 22, 0, 2.4);
      bar(g, GOLD, 18, 0, 20, 0, 3.6);
      const s = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? 2.4 : 5.6; s.push(26 + Math.cos(a) * rr, Math.sin(a) * rr); }
      shape(g, r >= 1 ? gem : '#fff6c8', s, 0.8);
      break;
    }
    case 'orb': {
      const bob = Math.sin((t || 0) * 3) * 1.5;
      glow(g, r >= 1 ? gem : '#b48cff', 0, -12 + bob, 11 + r * 1.5, (0.4 + r * 0.07) * pulse + (o.cast ? 0.25 : 0));
      shape(g, GOLD, [-5, -2, 5, -2, 3.5, 3, -3.5, 3], 0.8);
      dot(g, '#2a1740', 0, -11 + bob, 6.4);
      dot(g, r >= 1 ? gem : '#7a48c0', -1.2, -12.2 + bob, 3.6);
      dot(g, '#f0e2ff', -2.4, -13.6 + bob, 1.2);
      break;
    }
    case 'bow': case 'bow2': {
      const H = item.icon === 'bow2' ? 26 : 20, pull = o.pull || 0;
      if (r >= 3) glow(g, gem, 2, 0, H, 0.24 * pulse);
      g.lineCap = 'round';
      g.strokeStyle = FL ? '#fff' : 'rgba(12,8,10,.92)'; g.lineWidth = 5.2; g.beginPath(); g.moveTo(-3, -H); g.quadraticCurveTo(9, 0, -3, H); g.stroke();
      g.strokeStyle = col(item.icon === 'bow2' ? '#5a341a' : '#8a5426'); g.lineWidth = 3; g.beginPath(); g.moveTo(-3, -H); g.quadraticCurveTo(9, 0, -3, H); g.stroke();
      if (r >= 1) { g.strokeStyle = col(gem); g.lineWidth = 1.2; g.beginPath(); g.moveTo(-2, -H + 2); g.quadraticCurveTo(1, -H * 0.6, 3, -H * 0.35); g.moveTo(-2, H - 2); g.quadraticCurveTo(1, H * 0.6, 3, H * 0.35); g.stroke(); }
      g.strokeStyle = col('#ece4cc'); g.lineWidth = 0.9; g.beginPath(); g.moveTo(-3, -H); g.lineTo(-5 - pull * 6, 0); g.lineTo(-3, H); g.stroke();
      bar(g, GRIP, 3, -3, 3, 3, 3.2);
      break;
    }
    case 'crossbow': {
      if (r >= 3) glow(g, gem, 12, 0, 18, 0.26 * pulse);
      bar(g, WOOD, -10, 0, 22, 0, 4.2);
      bar(g, WOOD_DARK, -10, 0, -4, 3, 3.2);
      g.lineCap = 'round';
      g.strokeStyle = FL ? '#fff' : 'rgba(12,8,10,.92)'; g.lineWidth = 4.6; g.beginPath(); g.moveTo(14, -14); g.quadraticCurveTo(24, 0, 14, 14); g.stroke();
      g.strokeStyle = col(metal); g.lineWidth = 2.6; g.beginPath(); g.moveTo(14, -14); g.quadraticCurveTo(24, 0, 14, 14); g.stroke();
      g.strokeStyle = col('#ece4cc'); g.lineWidth = 0.9; g.beginPath(); g.moveTo(14, -14); g.lineTo(6 - (o.pull || 0) * 4, 0); g.lineTo(14, 14); g.stroke();
      if (r >= 1) dot(g, gem, 2, 0, 1.6);
      break;
    }
    default: bar(g, metal, 0, 0, 26, 0, 3);
  }
  if (item.mw && !FL) { g.fillStyle = `rgba(255,236,160,${0.5 + pulse * 0.4})`; g.fillRect(8 + Math.sin((t || 0) * 2) * 6, -1, 2, 2); }
  g.restore();
}

// Desenha a arma no espaço do quadro do sprite (já transladado/espelhado pelo chamador).
// box: caixa visível do quadro {x0,y0,x1,y1} em px da folha; k: escala px da folha → mundo.
export function drawHeldWeapon(g, cls, frame, box, k, ox, oy, item, o) {
  const P = WEAPON_POSES[cls] && WEAPON_POSES[cls][frame];
  if (!P || !item) return;
  const hx = ox + (box.x0 + P.hx * (box.x1 - box.x0)) * k, hy = oy + (box.y0 + P.hy * (box.y1 - box.y0)) * k;
  let a = P.ang, pull = 0;
  if (o.swing >= 0) {
    if (cls === 'warrior') a += Math.sin(o.swing * Math.PI) * (o.big ? -2.0 : -1.4) * (o.dir || 1);
    else pull = Math.sin(o.swing * Math.PI);
  }
  if (item.icon === 'orb') a = (o.swing >= 0 ? Math.sin(o.swing * Math.PI) * 0.25 : 0);   // o orbe flutua acima da mão, sem girar
  g.save(); g.translate(hx, hy); g.rotate(a); g.scale(k, k);
  drawWeaponShape(g, item, o.t, { pull, cast: o.swing >= 0 || o.skill });
  g.restore();
}

// Arma padrão para prévias sem item (criação de personagem).
export const DEFAULT_WEAPON = {
  warrior: { icon: 'sword', rarity: 0 }, mage: { icon: 'staff', rarity: 0 }, archer: { icon: 'bow', rarity: 0 },
};
