/**
 * Sprites das 16 criaturas dos reinos (mapa aberto), desenhados em canvas: quatro por reino.
 * Origem no centro do corpo, pés perto de y = 12, olhando para a direita (e.face espelha).
 * Toda criatura usada em world/survival.js precisa ter um desenho aqui (ver tools/check-survival-sprites.mjs).
 */
import { TAU } from '../core/utils.js';
import { FL, circ, ell, fs, ln, rrect, shadow, ss, tri } from './draw-utils.js';

const poly = (g, c, pts) => { fs(g, c); g.beginPath(); g.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]); g.closePath(); g.fill(); };
// brilho nas mãos/boca enquanto prepara um poder
function charge(g, e, x, y, color) {
  if (!(e.cast || e.windT > 0) || FL) return;
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.35; fs(g, color); circ(g, x, y, 8 + Math.sin(e.anim * 20) * 1.5); g.globalAlpha = 0.9; circ(g, x, y, 3); g.restore();
}
// moldura comum: sombra, espelhamento e flutuação
const creature = (shadowR, draw, hover = 0) => (g, e, t) => {
  shadow(g, shadowR, 12);
  g.save(); g.scale(e.face || 1, 1); if (hover) g.translate(0, Math.sin(t * 4) * hover - hover - 2);
  draw(g, e, t, e.moving ? Math.sin(t * 13) : 0);
  g.restore();
};

export const REALM_SPR = {
  // ---------------------------------------------------------------- Altavento
  airScout: creature(12, (g, e, t, w) => {   // harpia
    const f = Math.sin(t * 9) * 6;
    for (const s of [-1, 1]) { poly(g, s < 0 ? '#2f5d78' : '#3f7391', [s * 4, -8, s * 13, -19 - f, s * 25, -13 - f, s * 21, -5 - f * 0.4, s * 15, -2, s * 6, 2]); poly(g, '#a9d5e2', [s * 9, -11 - f * 0.4, s * 22, -12 - f, s * 14, -6 - f * 0.3]); }
    ss(g, '#d8b45a', 2); ln(g, -3, 5, -4, 12 + w * 1.5); ln(g, 3, 5, 4, 12 - w * 1.5);
    fs(g, '#5f93a8'); ell(g, 0, -2, 6.5, 9); fs(g, '#d7eef2'); ell(g, 1, 0, 4, 6);
    fs(g, '#e9c79c'); circ(g, 1, -14, 5.4); poly(g, '#274d66', [-5, -13, -8, -22, -2, -19, 1, -24, 4, -19, 6, -16, 0, -17]);
    fs(g, '#14232b'); circ(g, 3.4, -14.4, 1.1); fs(g, '#e2a93a'); tri(g, 6, -14, 10, -12.4, 6, -11.6);
    charge(g, e, 12, -6, '#b8f2ff');
  }, 1.5),
  airFalcon: creature(11, (g, e, t) => {   // falcão de nuvem
    const f = Math.sin(t * 11) * 8;
    poly(g, '#c7dce6', [-6, -2, -20, -5, -17, 0, -21, 4, -7, 4]);
    poly(g, '#7d9fb3', [-3, -5, -10, -20 - f, 2, -16 - f, 7, -5]); poly(g, '#eef7fb', [0, -5, -4, -15 - f * 0.8, 3, -13 - f * 0.8, 5, -5]);
    fs(g, '#e6f1f6'); ell(g, 1, -1, 10, 6); fs(g, '#b9d0dc'); ell(g, -1, 2, 7, 3);
    fs(g, '#f6fbfd'); circ(g, 10, -6, 5); poly(g, '#6d90a6', [5, -9, 11, -12, 15, -8, 9, -7.5]);
    fs(g, '#f0b03c'); tri(g, 14, -7, 20, -4, 13.5, -3.5); fs(g, '#142029'); circ(g, 11.6, -6.4, 1.2);
    ss(g, '#e0a83c', 1.8); ln(g, 1, 4, 3, 9); ln(g, 5, 3, 7, 8);
    charge(g, e, 18, -4, '#d8f6ff');
  }, 2.5),
  airSylph: creature(9, (g, e, t) => {   // sílfide
    const s = Math.sin(t * 3) * 2;
    for (const k of [-1, 1]) { g.save(); g.globalAlpha *= 0.62; fs(g, '#bdf3ff'); g.beginPath(); g.ellipse(k * 10, -11, 10, 4.5, k * (-0.65 + Math.sin(t * 16) * 0.22), 0, TAU); g.fill(); g.beginPath(); g.ellipse(k * 8, -2, 7, 3, k * (0.5 - Math.sin(t * 16) * 0.2), 0, TAU); g.fill(); g.restore(); }
    fs(g, '#5fc0d8'); g.beginPath(); g.moveTo(-4, -8); g.quadraticCurveTo(-9, 4, -5 + s, 12); g.quadraticCurveTo(0 + s, 7, 6 + s, 13); g.quadraticCurveTo(8, 2, 4, -8); g.closePath(); g.fill();
    fs(g, '#e6fbff'); ell(g, 0, -5, 3.6, 5); fs(g, '#f4e3d4'); circ(g, 0.5, -14, 4.8);
    fs(g, '#8fe6f7'); g.beginPath(); g.moveTo(4, -18); g.quadraticCurveTo(-6, -23, -9, -10 + s); g.quadraticCurveTo(-5, -11, -4, -15); g.closePath(); g.fill();
    fs(g, '#12495a'); circ(g, 2.2, -14, 1); ss(g, '#dffbff', 1.6); g.beginPath(); g.arc(11, -5, 6, -1.4, 1.5); g.stroke();
    charge(g, e, 11, -5, '#9ff0ff');
  }, 2.5),
  airBat: creature(11, (g, e, t) => {   // morcego do vácuo
    const f = Math.sin(t * 14) * 6;
    for (const s of [-1, 1]) poly(g, s < 0 ? '#33305c' : '#423d74', [s * 3, -7, s * 12, -16 - f, s * 25, -11 - f, s * 21, -5 - f * 0.4, s * 18, -7 - f * 0.4, s * 14, 0, s * 11, -3, s * 5, 2]);
    fs(g, '#5a5196'); ell(g, 0, -4, 7, 8); fs(g, '#8176c0'); ell(g, 0, -1, 4, 4.5);
    tri(g, -6, -9, -7, -20, -1, -11); tri(g, 6, -9, 7, -20, 1, -11);
    fs(g, '#a7f6ff'); circ(g, -2.4, -7, 1.7); circ(g, 3, -7, 1.7); fs(g, '#ffffff'); tri(g, -2, -2.6, 0, -2.6, -1, 0.8); tri(g, 1.4, -2.6, 3.4, -2.6, 2.4, 0.8);
    charge(g, e, 0, -4, '#a9b8ff');
  }, 3),
  // ---------------------------------------------------------------- Maréluz
  waterJelly: creature(10, (g, e, t) => {   // espírito da maré (água-viva)
    ss(g, '#6fe0d6', 1.8);
    for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 3.6, -5); g.quadraticCurveTo(i * 4 + Math.sin(t * 5 + i) * 4, 3, i * 3.2 + Math.sin(t * 5 + i + 1.3) * 4, 12); g.stroke(); }
    const q = 1 + Math.sin(t * 5) * 0.07; g.save(); g.scale(q, 2 - q); g.globalAlpha *= 0.9; fs(g, '#2a9aa6'); g.beginPath(); g.moveTo(-12, -4); g.bezierCurveTo(-13, -24, 13, -24, 12, -4); g.quadraticCurveTo(6, -1, 0, -4); g.quadraticCurveTo(-6, -1, -12, -4); g.fill(); g.restore();
    fs(g, '#a6fff0'); ell(g, -4, -15, 3.4, 2.2); fs(g, '#e9fffb'); circ(g, 1, -9, 2.2); circ(g, 7, -9, 2.2); fs(g, '#0d3b46'); circ(g, 1.7, -9, 1.1); circ(g, 7.7, -9, 1.1);
    charge(g, e, 4, -9, '#9dfff0');
  }, 2),
  waterCoral: creature(12, (g, e, t) => {   // medusa de coral
    fs(g, '#1f6f78'); g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-14, 10, -3, 12); g.quadraticCurveTo(12, 13, 13, 6); g.quadraticCurveTo(7, 9, 6, -4); g.closePath(); g.fill();
    fs(g, '#f3c3a8'); ell(g, 0, -5, 5, 6); poly(g, '#e0607a', [-6, -5, 6, -5, 4, 0, -4, 0]);
    ss(g, '#ef6f86', 2.8); for (let i = 0; i < 7; i++) { const a = -Math.PI + i * Math.PI / 6, o = Math.sin(t * 4 + i) * 2; g.beginPath(); g.moveTo(Math.cos(a) * 5, -14 + Math.sin(a) * 4); g.quadraticCurveTo(Math.cos(a) * 9 + o, -15 + Math.sin(a) * 9, Math.cos(a) * 13, -14 + Math.sin(a) * 11 + o); g.stroke(); }
    fs(g, '#ffd3bb'); circ(g, 0, -13, 5.4); fs(g, '#d8ff7a'); circ(g, -1, -13.4, 1.3); circ(g, 3, -13.4, 1.3); ss(g, '#7a2f3c', 1); ln(g, 0, -10.4, 3, -10.4);
    charge(g, e, 8, -5, '#ffb0c0');
  }),
  waterEel: creature(14, (g, e, t) => {   // enguia rúnica
    const pts = []; for (let i = 0; i <= 9; i++) pts.push([-20 + i * 3.7, 4 + Math.sin(t * 7 - i * 0.8) * 4 - i * 0.7]);
    g.lineCap = 'round'; for (const [c, w] of [['#164e63', 10], ['#2388a0', 6.5]]) { ss(g, c, w); g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke(); }
    fs(g, '#9dfcf0'); for (let i = 1; i < 9; i += 2) circ(g, pts[i][0], pts[i][1], 1.4);
    const [hx, hy] = pts[9]; poly(g, '#1b647c', [hx - 5, hy - 5, hx + 5, hy - 6, hx + 13, hy - 1, hx + 5, hy + 1, hx - 4, hy + 5]); poly(g, '#12465a', [hx - 3, hy + 2, hx + 10, hy + 2, hx + 2, hy + 6]);
    fs(g, '#ffffff'); tri(g, hx + 5, hy, hx + 7, hy, hx + 6, hy + 3); tri(g, hx + 8.5, hy, hx + 10.5, hy, hx + 9.5, hy + 2.5); fs(g, '#fff27a'); circ(g, hx + 3, hy - 3, 1.7);
    charge(g, e, hx + 11, hy, '#a5fff4');
  }),
  waterDrowned: creature(11, (g, e, t, w) => {   // náufrago
    fs(g, '#223a44'); g.fillRect(-6, 4, 4.5, 8 + w * 1.5); g.fillRect(1.5, 4, 4.5, 8 - w * 1.5);
    poly(g, '#2c5561', [-8, -9, 8, -9, 9, 5, 5, 3, 2, 7, -2, 3, -6, 7, -9, 4]); fs(g, '#8a6a3c'); g.fillRect(-8, -1, 16, 2.6);
    ss(g, '#7fb3a4', 3.4); ln(g, -7, -7, -10, 2 + w); ln(g, 7, -7, 13, -4 - w); ss(g, '#b9c4c6', 2.2); g.beginPath(); g.moveTo(14, -15); g.lineTo(14, 1); g.moveTo(9.5, -2); g.quadraticCurveTo(14, 6, 18.5, -2); g.stroke();
    fs(g, '#8fc4b2'); circ(g, 0.5, -14, 5.6); poly(g, '#33272a', [-7, -16, 8, -16, 5, -21, -4, -22]); fs(g, '#2f7d4e'); g.fillRect(-6, -16, 2, 9); g.fillRect(-3, -9, 1.6, 6);
    fs(g, '#d8fff4'); circ(g, 3, -13.6, 1.5); circ(g, -1, -13.6, 1.3);
    charge(g, e, 14, -13, '#9dfff0');
  }),
  // ---------------------------------------------------------------- Velhapedra
  earthClay: creature(16, (g, e, t, w) => {   // golem de pedra
    fs(g, '#55493c'); g.fillRect(-10, 4, 8, 8 + w * 1.5); g.fillRect(2, 4, 8, 8 - w * 1.5);
    fs(g, '#6f6150'); rrect(g, -13, -13, 26, 19, 5); fs(g, '#8a7962'); rrect(g, -10, -12, 18, 9, 4);
    fs(g, '#7a6a56'); rrect(g, -20, -10 + w * 2, 9, 17, 4); rrect(g, 11, -10 - w * 2, 9, 17, 4);
    fs(g, '#94836b'); rrect(g, -7, -24, 15, 12, 4); ss(g, '#ffce6a', 1.6); ln(g, -5, -7, 0, -2); ln(g, 0, -2, 5, -6); ln(g, 0, -2, 0, 4);
    fs(g, '#ffdf8a'); circ(g, -1, -18, 1.7); circ(g, 5, -18, 1.7); fs(g, '#5f7a45'); g.fillRect(-8, -25, 9, 3);
    charge(g, e, 0, -2, '#ffd88a');
  }),
  earthBeetle: creature(16, (g, e, t) => {   // besouro de granito
    const p = e.moving ? t * 18 : t * 2; ss(g, '#2e2823', 2.4);
    for (let i = -1; i <= 1; i++) { const o = Math.sin(p + i * 2) * 2; ln(g, i * 6, 3, i * 8 - 3 + o, 12); }
    fs(g, '#5b5349'); g.beginPath(); g.arc(-2, 5, 15, Math.PI, 0); g.closePath(); g.fill(); fs(g, '#7d7365'); g.beginPath(); g.arc(-4, 3, 10, Math.PI, -0.5); g.closePath(); g.fill();
    ss(g, '#37312b', 1.5); g.beginPath(); g.moveTo(-3, -10); g.quadraticCurveTo(-1, -3, -3, 5); g.stroke(); fs(g, '#e0b45c'); circ(g, -8, -2, 1.6); circ(g, 4, -3, 1.6); circ(g, -11, 2, 1.2);
    fs(g, '#443c34'); circ(g, 13, 1, 5.6); poly(g, '#a39783', [15, -3, 19, -13, 23, -14, 20, -3, 17, 1]); fs(g, '#ff9b3d'); circ(g, 15, 1, 1.4);
    charge(g, e, 20, -8, '#ffd88a');
  }),
  earthObsidian: creature(13, (g, e, t, w) => {   // guardião de barro / obsidiana
    fs(g, '#3a2720'); g.fillRect(-7, 4, 5.5, 8 + w * 1.5); g.fillRect(1.5, 4, 5.5, 8 - w * 1.5);
    poly(g, '#9a5c3c', [-9, -11, 9, -11, 7, 6, -7, 6]); poly(g, '#b97450', [-6, -10, 6, -10, 4, -3, -4, -3]); fs(g, '#2b2433'); g.fillRect(-8, 1, 16, 3);
    ss(g, '#a7653f', 4); ln(g, -9, -8, -12, 1 + w); ln(g, 9, -8, 12, -3 - w); ss(g, '#5a4632', 2.2); ln(g, 13, -20, 13, 11); poly(g, '#3a3050', [13, -30, 17, -20, 13, -17, 9, -20]); poly(g, '#8a78c0', [13, -29, 14.5, -21, 13, -18]);
    poly(g, '#7d4a32', [-6, -11, 7, -11, 8, -21, 1, -25, -7, -21]); poly(g, '#2b2433', [-5, -18, 7, -18, 5, -13, -3, -13]); fs(g, '#ffb84a'); g.fillRect(-2.6, -16.6, 2.6, 1.8); g.fillRect(2.6, -16.6, 2.6, 1.8);
    charge(g, e, 13, -24, '#b8a4ff');
  }),
  earthFossil: creature(14, (g, e, t, w) => {   // mímico fóssil
    const open = 3 + Math.abs(Math.sin(t * (e.moving ? 9 : 3))) * 4, bone = '#d9cdb0';
    ss(g, bone, 2.4); for (const x of [-9, -3, 4, 10]) ln(g, x, 6, x + (x < 0 ? -2 : 2) + w, 12);
    fs(g, '#5f5140'); rrect(g, -14, -2, 28, 10, 3); fs(g, '#7b6a54'); g.fillRect(-14, 1, 28, 2.4); fs(g, '#1c1410'); g.fillRect(-12, -4 - open, 24, 4 + open);
    fs(g, bone); for (let x = -11; x < 11; x += 5) { tri(g, x, -1, x + 4, -1, x + 2, -5); }
    g.save(); g.translate(-13, -4 - open); g.rotate(-0.1); fs(g, '#6d5d49'); g.beginPath(); g.moveTo(0, 2); g.quadraticCurveTo(2, -13, 14, -13); g.quadraticCurveTo(26, -12, 27, 2); g.closePath(); g.fill();
    fs(g, bone); for (let x = 2; x < 25; x += 5) tri(g, x, 1, x + 4, 1, x + 2, 5.5); ss(g, bone, 1.6); g.beginPath(); g.arc(12, -5, 4, 0.2, 5); g.stroke(); g.beginPath(); g.arc(12, -5, 1.6, 0, 4); g.stroke(); g.restore();
    fs(g, '#ff6a3a'); circ(g, -3, -4 - open / 2, 1.7); circ(g, 5, -4 - open / 2, 1.7);
    charge(g, e, 1, -5, '#ffd88a');
  }),
  // ---------------------------------------------------------------- Ignara
  fireSalamander: creature(15, (g, e, t, w) => {   // salamandra
    const s = Math.sin(t * 6) * 3; g.lineCap = 'round'; ss(g, '#8c2f1f', 6); g.beginPath(); g.moveTo(-8, 3); g.quadraticCurveTo(-18, 6 + s, -23, -1 + s); g.stroke(); fs(g, '#ffb23c'); tri(g, -26, 0 + s, -20, 1 + s, -25, -9 + s);
    ss(g, '#6f2418', 3.2); ln(g, -7, 5, -10, 12 + w); ln(g, 6, 5, 9, 12 - w); fs(g, '#c9482a'); ell(g, -1, 1, 12, 7); fs(g, '#f08a3e'); ell(g, 0, 4, 9, 3.4);
    fs(g, '#ffc94f'); for (let i = 0; i < 4; i++) tri(g, -9 + i * 5, -4, -4 + i * 5, -4, -8 + i * 5, -12 - Math.sin(t * 9 + i) * 2.5);
    fs(g, '#d9552f'); ell(g, 13, -3, 7.5, 5.5); fs(g, '#fff0a0'); circ(g, 14, -5.4, 1.9); fs(g, '#2a0f08'); circ(g, 14.6, -5.4, 0.9); ss(g, '#5a1a10', 1); ln(g, 13, 0, 20, -1.4);
    charge(g, e, 20, -2, '#ffb04a');
  }),
  fireHound: creature(15, (g, e, t, w) => {   // cão de cinzas
    ss(g, '#2b2426', 3.4); ln(g, -9, 3, -11 + w * 3, 12); ln(g, -5, 3, -4 - w * 3, 12); ln(g, 6, 3, 5 + w * 3, 12); ln(g, 10, 2, 12 - w * 3, 12);
    fs(g, '#3b3235'); ell(g, 0, -1, 13, 6.5); fs(g, '#ff7a2c'); for (let i = 0; i < 5; i++) tri(g, -12 + i * 5, -5, -7 + i * 5, -5, -12 + i * 5, -13 - Math.sin(t * 11 + i) * 3);
    ss(g, '#ff8f3a', 1.3); ln(g, -7, -1, -2, 2); ln(g, 2, -2, 6, 2);
    fs(g, '#453a3d'); circ(g, 13, -7, 5.6); poly(g, '#453a3d', [14, -9, 23, -6, 22, -2, 13, -2]); tri(g, 8, -10, 9, -18, 13, -11); tri(g, 12, -11, 15, -18, 17, -10); fs(g, '#ffdc5a'); circ(g, 15, -8, 1.5); fs(g, '#ffe9d0'); tri(g, 18, -3, 20, -3, 19, 0.6);
    charge(g, e, 22, -4, '#ff9a4a');
  }),
  fireSerpent: creature(13, (g, e, t) => {   // serpente de brasa
    g.lineCap = 'round'; const s = Math.sin(t * 4) * 2;
    for (const [c, w] of [['#7a2214', 9.5], ['#d8562a', 6], ['#ffb347', 2]]) { ss(g, c, w); g.beginPath(); g.moveTo(-17, 9); g.quadraticCurveTo(-6, 14, 4, 8); g.quadraticCurveTo(14, 2, 2, -3); g.quadraticCurveTo(-7, -8 + s * 0.4, 3 + s, -15); g.stroke(); }
    poly(g, '#b23c1f', [-6 + s, -12, -5 + s, -21, 3 + s, -25, 11 + s, -20, 11 + s, -12, 3 + s, -8]); fs(g, '#f28b3c'); ell(g, 4 + s, -17, 5.6, 4.6); fs(g, '#fff3a6'); circ(g, 2.4 + s, -18, 1.5); circ(g, 7 + s, -18, 1.5);
    ss(g, '#ffdf6a', 1.2); ln(g, 8 + s, -14, 14 + s, -13); ln(g, 14 + s, -13, 17 + s, -15); ln(g, 14 + s, -13, 17 + s, -11);
    charge(g, e, 12 + s, -14, '#ffc05a');
  }),
  fireLarva: creature(14, (g, e, t) => {   // larva de magma
    for (let i = 4; i >= 0; i--) { const x = -14 + i * 6, y = 4 + Math.sin(t * (e.moving ? 10 : 3) - i) * 2, r = 5.4 + i * 0.7; fs(g, '#4a2a26'); circ(g, x, y, r); fs(g, i % 2 ? '#ff7d2e' : '#ffa63f'); ell(g, x, y + 1.5, r * 0.62, r * 0.42); fs(g, '#6b3a30'); tri(g, x - 3, y - r + 1, x + 3, y - r + 1, x, y - r - 4); }
    fs(g, '#2a1512'); ell(g, 15.5, 5, 3.2, 3.8); fs(g, '#fff0a8'); circ(g, 9, -1, 1.5); circ(g, 14, -1.6, 1.5); fs(g, '#ffe7c4'); tri(g, 14, 2, 16, 2, 15, 5); tri(g, 14.5, 8.6, 16.5, 8.6, 15.5, 5.8);
    charge(g, e, 16, 5, '#ff8a3a');
  }),
};
