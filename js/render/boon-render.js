/**
 * Aparência dos fortalecimentos ativos no herói: auras, escudos, placas, asas e cópias espectrais.
 */
import { TAU, rgba } from '../core/utils.js';
import { circ, ell, ln, tri } from './draw-utils.js';
import { drawHero } from './hero-sprite.js';

function aura(g, y, r, col, a) { const gr = g.createRadialGradient(0, y, 3, 0, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; circ(g, 0, y, r); }

function runeRing(g, r, col, spin, n, flat) {
  g.save(); g.scale(1, flat); g.rotate(spin); g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke();
  for (let i = 0; i < n; i++) { g.save(); g.rotate(i / n * TAU); g.translate(r, 0); ln(g, -3, -3, 3, 3); ln(g, 3, -3, 0, 4); g.restore(); } g.restore();
}

// atrás do herói (chamada com a origem no herói)
export function drawBoonsBack(g, p) {
  if (!p.boons.size) return; const t = p.anim, pulse = 0.5 + Math.sin(t * 8) * 0.2;
  for (const b of p.boons.values()) switch (b.id) {
    case 'relentless': aura(g, -8, 42, '#ff2a10', 0.6 * pulse + 0.15); g.fillStyle = 'rgba(255,90,30,.55)'; for (let i = 0; i < 6; i++) { const x = -15 + i * 6, h = 16 + Math.sin(t * 14 + i * 2) * 8; tri(g, x - 4, 10, x + 4, 10, x, 4 - h); } break;
    case 'war_scar': aura(g, -4, 26, '#c8482f', 0.4 * pulse); break;
    case 'wild_hunt': aura(g, -4, 26, '#8fd06a', 0.45 * pulse); break;
    case 'valhalla_cry': aura(g, -6, 30, '#ffc24a', 0.5 * pulse); break;
    case 'ancient_fury': aura(g, -6, 30, '#6a9aff', 0.5 * pulse); g.save(); g.translate(0, 10); runeRing(g, 22, 'rgba(143,184,255,.7)', t, 6, 0.4); g.restore(); break;
    case 'last_bastion': aura(g, -8, 44, '#ffe08a', 0.55 * pulse); break;
    case 'elemental_avatar': { const c = ['#ff7a2a', '#7fd8ff', '#ffe04a'][b.element || 0]; aura(g, -10, 40, c, 0.7 * pulse + 0.1); break; }
    case 'phantom_hunter':
      for (let k = 0; k < b.copies; k++) { const s = p.phantomSpot(k, b.copies); g.save(); g.translate(s.x - p.x, s.y - p.y); g.globalAlpha = 0.65 * Math.min(1, b.t); drawHero(g, p.cls, { t: p.anim + k, moving: p.moving, aim: p.aim, moveA: p.moveA, swing: p.swingT > 0 ? 1 - p.swingT / p.swingMax : -1, race: p.race, look: p.look, weapon: p.weapon }); g.globalCompositeOperation = 'lighter'; aura(g, -6, 24, '#6a8aff', 0.6); g.restore(); }
      break;
  }
}

// na frente do herói
export function drawBoons(g, p) {
  const t = p.anim;
  if (p.souls > 0) for (let i = 0; i < p.souls; i++) { const a = t * 1.6 + i / p.souls * TAU; g.fillStyle = 'rgba(125,255,202,.85)'; circ(g, Math.cos(a) * 20, -30 + Math.sin(a) * 5, 2.6); }
  if (!p.boons.size) return;
  for (const b of p.boons.values()) {
    if (b.flash > 0) { b.flash -= 0.016; aura(g, -6, 26, b.color || '#ffffff', 0.7); }
    switch (b.id) {
      case 'war_scar': g.strokeStyle = 'rgba(255,90,58,.85)'; g.lineWidth = 1.6; ln(g, -7, -16, -2, -6); ln(g, -3, -17, 2, -7); ln(g, 1, -18, 6, -8); break;
      case 'flesh_wall': g.strokeStyle = `rgba(216,160,120,${0.65 + Math.sin(t * 7) * 0.2})`; g.lineWidth = 5; g.beginPath(); g.ellipse(0, -4, 20, 23, 0, 0, TAU); g.stroke(); break;
      case 'rock_skin': for (let i = 0; i < 6; i++) { const a = t * 0.9 + i / 6 * TAU, x = Math.cos(a) * 21, y = -4 + Math.sin(a) * 15; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = i % 2 ? '#8a8274' : '#a89878'; g.fillRect(-4, -6, 8, 11); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(-4, -6, 3, 11); g.restore(); } break;
      case 'soul_guardian': { const x = Math.cos(t * 1.4) * 20, y = -20 + Math.sin(t * 2.2) * 5; g.save(); g.globalAlpha = 0.8; g.fillStyle = '#7dffca'; g.beginPath(); g.arc(x, y, 6, Math.PI, 0); g.quadraticCurveTo(x + 7, y + 12, x + 1, y + 17 + Math.sin(t * 6) * 3); g.quadraticCurveTo(x - 6, y + 10, x - 6, y); g.fill(); g.fillStyle = '#0a2a22'; circ(g, x - 2.2, y - 1, 1.2); circ(g, x + 2.2, y - 1, 1.2); g.restore(); g.strokeStyle = 'rgba(125,255,202,.5)'; g.lineWidth = 1.6; g.beginPath(); g.arc(0, -5, 21, 0, TAU); g.stroke(); break; }
      case 'forge_shield': for (let i = 0; i < 4; i++) { const a = t * 2.6 + i / 4 * TAU, x = Math.cos(a) * 23, y = -5 + Math.sin(a) * 14; g.save(); g.translate(x, y); g.fillStyle = '#5a5f68'; g.beginPath(); g.moveTo(-6, -8); g.lineTo(6, -8); g.lineTo(6, 2); g.lineTo(0, 9); g.lineTo(-6, 2); g.closePath(); g.fill(); g.strokeStyle = '#ff9a3a'; g.lineWidth = 1.8; g.stroke(); g.restore(); } break;
      case 'steel_counter': g.strokeStyle = 'rgba(223,232,244,.9)'; g.lineWidth = 3; g.beginPath(); g.arc(0, -4, 20, p.aim - 1, p.aim + 1); g.stroke(); g.fillStyle = '#dfe8f4'; for (let i = 0; i < b.counter.hits; i++) circ(g, -6 + i * 6, -34, 2); break;
      case 'relentless': g.fillStyle = '#ff3a1a'; circ(g, -3, -17, 1.4); circ(g, 3, -17, 1.4); break;
      case 'last_bastion': g.strokeStyle = 'rgba(255,224,138,.9)'; g.lineWidth = 2.5; g.beginPath(); for (let i = 0; i <= 6; i++) { const a = i / 6 * TAU + Math.PI / 6; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 25, -6 + Math.sin(a) * 27); } g.stroke(); g.fillStyle = 'rgba(255,224,138,.14)'; g.fill(); break;
      case 'guardian_wrath': g.strokeStyle = `rgba(143,200,255,${0.6 + Math.sin(t * 9) * 0.2})`; g.lineWidth = 2.5; g.beginPath(); g.arc(0, -5, 23, 0, TAU); g.stroke(); g.lineWidth = 1; g.beginPath(); g.arc(0, -5, 18, t * 3, t * 3 + 4); g.stroke(); break;
      case 'elemental_avatar': for (let i = 0; i < 3; i++) { const a = t * 3 + i / 3 * TAU; g.fillStyle = ['#ff7a2a', '#7fd8ff', '#ffe04a'][i]; ell(g, Math.cos(a) * 24, -8 + Math.sin(a) * 11, i === b.element ? 5 : 3, i === b.element ? 5 : 3); } break;
      case 'ancient_fury': g.fillStyle = 'rgba(190,215,255,.9)'; for (let i = 0; i < 3; i++) { const a = -t * 2.4 + i / 3 * TAU; g.fillRect(Math.cos(a) * 20 - 1.5, -24 + Math.sin(a) * 5, 3, 6); } break;
    }
  }
}
