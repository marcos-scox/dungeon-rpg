/**
 * Ícones das 45 habilidades e das 15 Ultimates, desenhados em canvas de 48×48.
 */
import { TAU, rgba } from '../core/utils.js';

// ferramentas de desenho recebidas por cada ícone
function kit(g) {
  const K = {
    g,
    line: (w, c, p) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); },
    poly: (c, p) => { g.fillStyle = c; g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); },
    dot: (c, x, y, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); },
    arc: (w, c, x, y, r, a, b) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, a == null ? 0 : a, b == null ? TAU : b); g.stroke(); },
    glow: (c, x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(c, 0.85)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); },
    star: (c, x, y, R, r, n) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; p.push(x + Math.cos(a) * q, y + Math.sin(a) * q); } K.poly(c, p); },
    // flecha de (x1,y1) até (x2,y2)
    arrow: (x1, y1, x2, y2, c, shaft, w) => { const a = Math.atan2(y2 - y1, x2 - x1), s = 3 + (w || 2) * 1.1; K.line(w || 2, shaft || '#d9cfb4', [x1, y1, x2, y2]); K.poly(c || '#c7ccd4', [x2 + Math.cos(a) * s * 1.4, y2 + Math.sin(a) * s * 1.4, x2 + Math.cos(a + 2.2) * s, y2 + Math.sin(a + 2.2) * s, x2 + Math.cos(a - 2.2) * s, y2 + Math.sin(a - 2.2) * s]); },
    shield: (c, e) => { g.fillStyle = c; g.beginPath(); g.moveTo(24, 6); g.lineTo(39, 11); g.quadraticCurveTo(39, 32, 24, 43); g.quadraticCurveTo(9, 32, 9, 11); g.closePath(); g.fill(); g.strokeStyle = e; g.lineWidth = 2.5; g.stroke(); },
    skull: (c, x, y, s) => { K.dot(c, x, y, 9 * s); g.fillRect(x - 5 * s, y + 6 * s, 10 * s, 6 * s); K.dot('#120a1c', x - 3.4 * s, y + 0.5 * s, 2.4 * s); K.dot('#120a1c', x + 3.4 * s, y + 0.5 * s, 2.4 * s); K.poly('#120a1c', [x, y + 3 * s, x - 1.4 * s, y + 6 * s, x + 1.4 * s, y + 6 * s]); },
    ghost: (c, x, y, s) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, 9 * s, Math.PI, 0); g.lineTo(x + 9 * s, y + 13 * s); g.lineTo(x + 4.5 * s, y + 9 * s); g.lineTo(x, y + 14 * s); g.lineTo(x - 4.5 * s, y + 9 * s); g.lineTo(x - 9 * s, y + 13 * s); g.closePath(); g.fill(); K.dot('#0a1c1a', x - 3.2 * s, y, 1.9 * s); K.dot('#0a1c1a', x + 3.2 * s, y, 1.9 * s); },
    bolt: (c, x, y, s) => K.poly(c, [x + 4 * s, y - 17 * s, x - 8 * s, y + 3 * s, x - 1 * s, y + 3 * s, x - 5 * s, y + 18 * s, x + 9 * s, y - 4 * s, x + 2 * s, y - 4 * s]),
    rune: (c, x, y, s, w) => { K.line(w || 2.4, c, [x - 5 * s, y - 8 * s, x + 5 * s, y - 2 * s, x - 5 * s, y + 3 * s]); K.line(w || 2.4, c, [x - 5 * s, y - 8 * s, x - 5 * s, y + 9 * s]); },
    ring: (c, x, y, r) => { K.arc(2, c, x, y, r); K.arc(1.2, c, x, y, r * 0.78); K.line(1.2, c, [x, y - r * 0.78, x + r * 0.68, y + r * 0.39, x - r * 0.68, y + r * 0.39, x, y - r * 0.78]); },
    hammer: (h, e) => { K.line(5, '#6b4423', [11, 40, 29, 19]); g.save(); g.translate(30, 17); g.rotate(-0.86); g.fillStyle = h; g.fillRect(-7, -12, 15, 24); g.fillStyle = e; g.fillRect(-7, -12, 15, 4); g.fillRect(-7, 8, 15, 4); g.restore(); },
    axe: (c, e) => { K.line(4.5, '#5a3a1e', [12, 43, 30, 9]); K.poly(c, [27, 6, 42, 9, 45, 24, 35, 28, 23, 20]); K.line(2, e, [42, 9, 45, 24, 35, 28]); },
    sword: c => { K.poly('#dfe3ea', [37, 6, 42, 11, 22, 33, 16, 27]); K.line(1.4, c, [38, 10, 20, 29]); K.line(3.5, '#c9a24a', [11, 25, 23, 37]); K.line(4, '#5a3a1e', [15, 33, 8, 40]); },
    drop: (c, x, y, s) => { g.fillStyle = c; g.beginPath(); g.moveTo(x, y - 9 * s); g.quadraticCurveTo(x + 8 * s, y + 2 * s, x, y + 8 * s); g.quadraticCurveTo(x - 8 * s, y + 2 * s, x, y - 9 * s); g.fill(); },
    rock: (c, x, y, s) => { K.poly(c, [x - 9 * s, y + 6 * s, x - 7 * s, y - 5 * s, x + 1 * s, y - 9 * s, x + 9 * s, y - 2 * s, x + 7 * s, y + 7 * s]); K.poly('rgba(255,255,255,.2)', [x - 7 * s, y - 5 * s, x + 1 * s, y - 9 * s, x, y - 1 * s]); },
    cracks: (c, x, y) => { for (const [dx, dy] of [[-15, 4], [-8, 9], [2, 10], [11, 8], [16, 2]]) K.line(2, c, [x, y, x + dx * 0.5 + 1, y + dy * 0.6, x + dx, y + dy]); },
  };
  return K;
}

const ICONS = {
  // Troll
  sk_seismic_fist: K => { K.glow('#8fd06a', 24, 30, 22); K.g.fillStyle = '#6f9a5a'; K.g.fillRect(15, 9, 19, 17); K.g.fillRect(19, 2, 11, 9); for (let i = 0; i < 4; i++) K.dot('#86b56e', 17 + i * 4.9, 26, 3.2); K.cracks('#d8ffb0', 24, 33); },
  sk_war_scar: K => { K.glow('#ff5a3a', 24, 24, 23); K.dot('#6f9a5a', 24, 24, 15); for (let i = 0; i < 3; i++) K.line(3.4, '#ff4a2a', [12 + i * 7, 11 + i, 22 + i * 7, 37 - i]); },
  sk_regen_impact: K => { K.glow('#6dff7a', 24, 24, 23); K.hammer('#7a8a6a', '#a8d67a'); K.line(5, '#6dff7a', [35, 31, 35, 45]); K.line(5, '#6dff7a', [28, 38, 42, 38]); },
  sk_blood_totem: K => { K.glow('#ff3a3a', 24, 22, 22); K.g.fillStyle = '#6a4030'; K.g.fillRect(17, 20, 14, 24); K.skull('#e8dcc0', 24, 13, 0.95); K.line(2, '#ff4a4a', [20, 29, 28, 35]); K.line(2, '#ff4a4a', [28, 29, 20, 35]); K.drop('#ff3a3a', 39, 32, 0.8); K.drop('#ff3a3a', 9, 32, 0.8); },
  sk_thunder_wave: K => { K.glow('#8fd0ff', 24, 24, 23); for (const r of [10, 16, 22]) { K.arc(2.6, '#bfe6ff', 24, 24, r, -0.6, 0.6); K.arc(2.6, '#bfe6ff', 24, 24, r, 2.54, 3.74); } K.bolt('#ffffff', 24, 24, 0.85); },
  sk_vital_transfusion: K => { K.glow('#ff4a6a', 15, 24, 17); K.glow('#4a8aff', 34, 24, 17); K.drop('#ff4a6a', 14, 23, 1.4); K.drop('#5a9aff', 34, 23, 1.4); K.arc(2, '#ffffff', 24, 24, 19, -2.4, -0.7); K.arc(2, '#ffffff', 24, 24, 19, 0.7, 2.4); },
  sk_brutal_arrow: K => { K.glow('#a8d67a', 24, 24, 22); K.arrow(8, 40, 33, 15, '#dfe8d0', '#7a5a34', 5.5); K.poly('#5f8a44', [8, 40, 4, 30, 16, 33]); K.poly('#5f8a44', [8, 40, 18, 44, 15, 33]); },
  sk_thorn_rain: K => { K.glow('#8fd06a', 24, 36, 20); for (let i = 0; i < 5; i++) { const x = 6 + i * 9, y = 5 + (i % 2) * 8; K.poly('#a8d67a', [x - 3.5, y, x + 3.5, y, x, y + 21]); } K.arc(2, '#8fd06a', 24, 41, 14, Math.PI, 0); },
  sk_wild_hunt: K => { K.glow('#a8ff6a', 24, 24, 23); for (let i = 0; i < 4; i++) { K.g.lineWidth = 3.4; K.g.strokeStyle = '#d8ffb0'; K.g.beginPath(); K.g.moveTo(17 + i * 8, 6); K.g.quadraticCurveTo(14 + i * 8, 26, 4 + i * 8, 42); K.g.stroke(); } },
  // Ogro
  sk_crushing_hammer: K => { K.glow('#ffb04a', 28, 20, 22); K.hammer('#8d939c', '#c8a878'); K.star('#ffe08a', 11, 12, 7, 3, 5); K.star('#ffe08a', 40, 38, 5, 2, 5); },
  sk_flesh_wall: K => { K.glow('#d8a078', 24, 24, 23); K.shield('#b07a58', '#f0c8a0'); K.arc(2.4, '#7a4a30', 24, 18, 6, 0.2, 2.9); K.arc(2.4, '#7a4a30', 24, 26, 7, 0.2, 2.9); },
  sk_ogre_quake: K => { K.glow('#c89a5a', 24, 32, 22); K.poly('#8a6a48', [17, 4, 32, 4, 32, 20, 39, 26, 16, 26]); for (let i = 0; i < 3; i++) K.line(2.2, '#ffd9a0', [4 + i * 3, 32 + i * 5, 13 + i, 36 + i * 4, 24, 31 + i * 5, 35 - i, 36 + i * 4, 44 - i * 3, 32 + i * 5]); },
  sk_rock_skin: K => { K.glow('#c8b89a', 24, 24, 22); K.rock('#8a8274', 15, 17, 1.05); K.rock('#a09884', 33, 17, 1.05); K.rock('#a09884', 15, 34, 1.05); K.rock('#8a8274', 33, 34, 1.05); K.line(1.6, '#ffd9a0', [24, 6, 24, 42]); },
  sk_gravity_orb: K => { K.glow('#9a6aff', 24, 24, 23); K.dot('#16052a', 24, 24, 10); for (let i = 0; i < 3; i++) { K.g.save(); K.g.translate(24, 24); K.g.rotate(i * 1.05); K.g.lineWidth = 2; K.g.strokeStyle = '#d2b8ff'; K.g.beginPath(); K.g.ellipse(0, 0, 20, 7, 0, 0, TAU); K.g.stroke(); K.g.restore(); } },
  sk_stone_prison: K => { K.glow('#c8a878', 24, 28, 22); K.dot('#5a2a2a', 24, 26, 7); for (const [x, h] of [[8, 24], [16, 32], [32, 32], [40, 24]]) K.poly('#a08c6c', [x - 5, 43, x - 2, 43 - h, x + 2, 41 - h, x + 5, 43]); K.poly('#7a6c56', [20, 44, 23, 28, 28, 44]); },
  sk_crusher_shot: K => { K.glow('#c8a878', 28, 20, 22); K.rock('#8a7862', 30, 18, 1.4); for (let i = 0; i < 3; i++) K.line(2.4, '#e8d0a8', [5 + i * 6, 32 + i * 5, 14 + i * 5, 24 + i * 5]); },
  sk_colossal_trap: K => { K.glow('#c03a2a', 24, 26, 20); K.arc(4, '#8d939c', 24, 26, 17); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; K.poly('#dfe3ea', [24 + Math.cos(a - 0.16) * 16, 26 + Math.sin(a - 0.16) * 16, 24 + Math.cos(a + 0.16) * 16, 26 + Math.sin(a + 0.16) * 16, 24 + Math.cos(a) * 8, 26 + Math.sin(a) * 8]); } K.dot('#c03a2a', 24, 26, 3.5); },
  sk_demolisher: K => { K.glow('#ff7a2a', 26, 24, 23); K.star('#ff8a2a', 27, 23, 20, 10, 8); K.dot('#2a2422', 25, 25, 9); K.line(2, '#d9cfb4', [30, 18, 36, 11]); K.dot('#fff3c0', 37, 10, 3); },
  // Elfo
  sk_spectral_blade: K => { K.glow('#5affc8', 26, 22, 23); K.sword('#5affc8'); K.arc(3, 'rgba(90,255,200,.8)', 16, 34, 28, -1.35, -0.2); },
  sk_soul_guardian: K => { K.glow('#7dffca', 24, 24, 22); K.arc(2.6, '#bfffe6', 24, 24, 20); K.ghost('#7dffca', 24, 20, 1.15); },
  sk_reaper: K => { K.glow('#5affc8', 24, 20, 23); K.line(3.4, '#6a4a7a', [13, 44, 31, 7]); K.g.fillStyle = '#d8fff0'; K.g.beginPath(); K.g.moveTo(33, 6); K.g.quadraticCurveTo(12, 3, 4, 24); K.g.quadraticCurveTo(16, 12, 30, 14); K.g.fill(); },
  sk_dark_summon: K => { K.glow('#7a4aff', 24, 24, 23); K.ghost('#8a5aff', 24, 17, 1.25); K.line(2.6, '#c8a8ff', [10, 22, 5, 32]); K.line(2.6, '#c8a8ff', [38, 22, 43, 32]); K.arc(1.6, '#c8a8ff', 24, 40, 12, Math.PI, 0); },
  sk_soul_chain: K => { K.glow('#5affc8', 24, 24, 22); K.skull('#7dffca', 11, 12, 0.75); K.skull('#7dffca', 37, 32, 0.75); for (let i = 0; i < 4; i++) { K.g.save(); K.g.translate(17 + i * 4.6, 17 + i * 4); K.g.rotate(0.7 + (i % 2) * 1.2); K.g.lineWidth = 2; K.g.strokeStyle = '#d8fff0'; K.g.beginPath(); K.g.ellipse(0, 0, 4.4, 2.6, 0, 0, TAU); K.g.stroke(); K.g.restore(); } },
  sk_necro_burst: K => { K.glow('#5affc8', 24, 24, 24); K.star('rgba(106,58,255,.8)', 24, 24, 22, 11, 9); K.skull('#c8ffe8', 24, 21, 1.2); },
  sk_soul_arrow: K => { K.glow('#5affc8', 27, 21, 21); K.poly('rgba(90,255,200,.45)', [6, 44, 20, 17, 40, 8, 31, 28]); K.arrow(10, 38, 36, 12, '#eafff6', '#7dffca', 3); },
  sk_ghost_step: K => { K.glow('#7dffca', 14, 26, 18); K.g.globalAlpha = 0.5; K.ghost('#7dffca', 13, 20, 0.95); K.g.globalAlpha = 1; K.ghost('#eafff6', 34, 17, 1.05); K.line(2.2, '#7dffca', [17, 41, 34, 41]); K.poly('#7dffca', [40, 41, 33, 37, 33, 45]); },
  sk_spirit_rain: K => { K.glow('#5affc8', 24, 34, 22); for (let i = 0; i < 4; i++) { const x = 8 + i * 10.6, y = 4 + (i % 2) * 7; K.line(4, 'rgba(90,255,200,.4)', [x, y, x, y + 18]); K.arrow(x, y, x, y + 20, '#eafff6', '#7dffca', 1.8); } },
  // Anão
  sk_rune_hammer: K => { K.glow('#ff9a3a', 30, 18, 22); K.hammer('#7a808a', '#c9a24a'); K.rune('#ffd24a', 31, 17, 0.75); },
  sk_forge_shield: K => { K.glow('#ff7a2a', 24, 24, 23); K.shield('#4e535c', '#ff9a3a'); K.poly('#ff9a3a', [24, 13, 31, 25, 28, 34, 20, 34, 17, 25]); K.poly('#ffe08a', [24, 22, 28, 29, 24, 34, 20, 29]); },
  sk_steel_counter: K => { K.glow('#dfe8f4', 24, 24, 22); K.shield('#7d8794', '#dfe8f4'); K.sword('#ffffff'); K.star('#ffe08a', 13, 13, 7, 3, 4); },
  sk_rune_bomb: K => { K.glow('#ff7a2a', 24, 24, 23); K.ring('#ffb24a', 24, 24, 19); K.rune('#fff3c0', 24, 24, 0.9, 3); },
  sk_stone_golem: K => { K.glow('#c8b89a', 24, 24, 22); K.g.fillStyle = '#8a8274'; K.g.fillRect(13, 18, 22, 18); K.g.fillStyle = '#a09884'; K.g.fillRect(17, 6, 14, 12); K.dot('#6e6858', 9, 26, 6); K.dot('#6e6858', 39, 26, 6); K.g.fillStyle = '#6e6858'; K.g.fillRect(15, 36, 7, 8); K.g.fillRect(26, 36, 7, 8); K.g.fillStyle = '#ffae3a'; K.g.fillRect(19, 10, 4, 3); K.g.fillRect(25, 10, 4, 3); K.rune('#ffae3a', 24, 27, 0.6, 2); },
  sk_arcane_forge: K => { K.glow('#ff7a2a', 24, 26, 23); K.ring('rgba(255,178,74,.8)', 24, 27, 19); K.poly('#6a707a', [9, 18, 37, 18, 42, 22, 32, 26, 30, 34, 35, 39, 14, 39, 19, 34, 18, 26, 9, 24]); K.star('#ffe08a', 28, 11, 6, 2.4, 4); },
  sk_piercing_bolt: K => { K.glow('#ffd28a', 28, 20, 20); K.arrow(5, 43, 37, 11, '#ffe9b0', '#8d939c', 3.6); K.arc(2, '#ffd28a', 15, 33, 6, -2.4, 0.8); K.arc(2, '#ffd28a', 25, 23, 7, -2.4, 0.8); },
  sk_rune_mine: K => { K.glow('#ff9a3a', 24, 27, 21); K.g.fillStyle = '#4e535c'; K.g.beginPath(); K.g.ellipse(24, 30, 18, 11, 0, 0, TAU); K.g.fill(); K.g.fillStyle = '#7d838d'; K.g.beginPath(); K.g.ellipse(24, 26, 15, 9, 0, 0, TAU); K.g.fill(); K.rune('#ffb24a', 24, 26, 0.65, 2.4); K.dot('#ff4a2a', 24, 11, 3.5); K.line(2, '#8d939c', [24, 14, 24, 19]); },
  sk_turret: K => { K.glow('#ffd28a', 28, 18, 20); K.line(4, '#5a4a3a', [22, 24, 11, 43]); K.line(4, '#5a4a3a', [22, 24, 33, 43]); K.line(4, '#5a4a3a', [22, 24, 22, 43]); K.line(7, '#7d838d', [16, 25, 34, 14]); K.dot('#a8aeb8', 21, 22, 7); K.dot('#ff9a3a', 21, 22, 3); K.poly('#ffd28a', [43, 8, 33, 10, 37, 18]); },
  // Viking
  sk_berserk_cut: K => { K.glow('#ff4a2a', 24, 24, 23); for (const s of [1, -1]) { K.g.save(); K.g.translate(24, 24); K.g.scale(s, 1); K.g.fillStyle = '#ffd9c8'; K.g.beginPath(); K.g.moveTo(-19, -17); K.g.quadraticCurveTo(6, -4, 18, 19); K.g.quadraticCurveTo(-3, 3, -19, -17); K.g.fill(); K.g.restore(); } K.dot('#ff4a2a', 24, 23, 4); },
  sk_valhalla_cry: K => { K.glow('#ffc24a', 24, 24, 23); K.g.fillStyle = '#d9b06a'; K.g.beginPath(); K.g.moveTo(7, 34); K.g.quadraticCurveTo(20, 38, 32, 11); K.g.lineTo(43, 21); K.g.quadraticCurveTo(28, 46, 7, 38); K.g.fill(); K.line(2.6, '#8a5a2a', [18, 31, 23, 39]); for (const r of [5, 10]) K.arc(2, '#fff0c0', 37, 15, r, -1.7, 0.2); },
  sk_nordic_execution: K => { K.glow('#ff4a2a', 28, 20, 22); K.axe('#c7ccd4', '#ff5a3a'); K.drop('#c01a1a', 14, 17, 0.9); K.drop('#c01a1a', 39, 38, 0.7); },
  sk_ancestral_ray: K => { K.glow('#8fc8ff', 24, 24, 23); K.bolt('#f4fbff', 24, 22, 1.2); K.dot('#8fc8ff', 9, 38, 3); K.dot('#8fc8ff', 39, 38, 3); K.line(1.6, '#bfe2ff', [18, 41, 9, 38]); K.line(1.6, '#bfe2ff', [20, 41, 39, 38]); },
  sk_rune_storm: K => { K.glow('#6a8ac8', 24, 18, 22); for (const [x, y, r] of [[14, 17, 9], [24, 12, 10], [34, 17, 9]]) K.dot('#6a7aa0', x, y, r); K.bolt('#dff0ff', 15, 33, 0.65); K.bolt('#dff0ff', 33, 33, 0.65); K.rune('#bfe2ff', 24, 15, 0.6, 2); },
  sk_ancient_fury: K => { K.glow('#6a9aff', 24, 24, 24); K.star('rgba(143,184,255,.55)', 24, 24, 22, 13, 8); K.poly('#e8d8c0', [14, 20, 24, 8, 34, 20, 31, 34, 24, 41, 17, 34]); K.dot('#3a6aff', 20, 21, 2.4); K.dot('#3a6aff', 28, 21, 2.4); K.poly('#b8a890', [17, 28, 31, 28, 24, 41]); K.poly('#c8b89a', [14, 20, 5, 11, 10, 25]); K.poly('#c8b89a', [34, 20, 43, 11, 38, 25]); },
  sk_hunter_arrow: K => { K.glow('#ff5a3a', 29, 19, 21); K.arc(2.4, '#ff7a5a', 30, 18, 12); K.arc(1.6, '#ff7a5a', 30, 18, 6); K.arrow(5, 43, 27, 21, '#ffd9c8', '#d9cfb4', 2.6); },
  sk_nordic_harpoon: K => { K.glow('#c7ccd4', 30, 18, 19); K.arc(2, '#b89a6a', 13, 36, 6); K.arc(2, '#b89a6a', 13, 36, 3); K.line(3.4, '#6b4a2a', [16, 32, 32, 16]); K.poly('#dfe3ea', [43, 5, 30, 11, 37, 18]); K.poly('#dfe3ea', [30, 11, 24, 17, 33, 16]); K.poly('#dfe3ea', [37, 18, 31, 24, 32, 15]); },
  sk_raven_rain: K => { K.glow('#6a78b8', 24, 24, 23); for (const [x, y, s] of [[24, 15, 1.25], [12, 33, 0.8], [37, 34, 0.8]]) { K.poly('#454d7a', [x, y + 5 * s, x - 13 * s, y - 7 * s, x - 5 * s, y - 2 * s, x, y - 4 * s, x + 5 * s, y - 2 * s, x + 13 * s, y - 7 * s]); K.line(1.2, '#aeb8e8', [x - 13 * s, y - 7 * s, x - 5 * s, y - 2 * s, x, y - 4 * s, x + 5 * s, y - 2 * s, x + 13 * s, y - 7 * s]); K.dot('#ff5a3a', x, y - 1 * s, 1.2 * s); } },
  // Ultimates do Cavaleiro
  ul_relentless: K => { K.glow('#ff2a10', 24, 26, 24); for (let i = 0; i < 5; i++) K.poly(i % 2 ? '#ffb04a' : '#ff5a1a', [4 + i * 8, 42, 12 + i * 8, 42, 8 + i * 8, 8 + Math.abs(i - 2) * 7]); K.poly('#7d838d', [15, 20, 33, 20, 32, 36, 24, 42, 16, 36]); K.line(3, '#ff2a10', [18, 28, 30, 28]); },
  ul_last_bastion: K => { K.glow('#ffe08a', 24, 24, 24); K.shield('#d9a441', '#fff3c0'); K.poly('#7a5a1e', [16, 32, 16, 17, 20, 17, 20, 21, 22, 21, 22, 17, 26, 17, 26, 21, 28, 21, 28, 17, 32, 17, 32, 32]); },
  ul_blade_judgement: K => { K.glow('#ffd24a', 24, 24, 24); K.poly('#eef2fa', [24, 42, 30, 34, 30, 13, 18, 13, 18, 34]); K.line(2, '#ffd24a', [24, 14, 24, 38]); K.line(4.5, '#d9a441', [11, 12, 37, 12]); K.line(4, '#5a3a1e', [24, 3, 24, 11]); K.line(2, '#ffe9a8', [6, 26, 12, 32]); K.line(2, '#ffe9a8', [42, 26, 36, 32]); K.cracks('#ffd24a', 24, 37); },
  ul_colossal_charge: K => { K.glow('#ffb04a', 30, 24, 22); for (let i = 0; i < 3; i++) K.line(3, '#ffd9a0', [3, 14 + i * 10, 14 + i * 2, 14 + i * 10]); K.poly('#8d939c', [18, 9, 35, 12, 45, 24, 35, 36, 18, 39, 24, 24]); K.poly('#ffb04a', [31, 17, 40, 24, 31, 31]); },
  ul_guardian_wrath: K => { K.glow('#8fc8ff', 24, 24, 24); for (const r of [21, 16]) K.arc(2.4, '#cfe6ff', 24, 24, r); K.poly('#5a86c8', [24, 11, 34, 15, 32, 29, 24, 36, 16, 29, 14, 15]); K.star('#ffffff', 24, 22, 8, 3, 4); },
  // Ultimates do Mago
  ul_drain_circle: K => { K.glow('#ff2a5a', 24, 24, 24); K.ring('#ff7a9a', 24, 24, 21); K.drop('#ff2a5a', 24, 24, 1.3); },
  ul_meteor_rain: K => { K.glow('#ff6a1a', 24, 26, 24); for (const [x, y, s] of [[17, 32, 1], [36, 22, 0.75], [15, 13, 0.6]]) { K.poly('rgba(255,150,50,.85)', [x - 6 * s, y - 3 * s, x + 4 * s, y + 6 * s, x + 17 * s, y - 20 * s]); K.dot('#5a2a1a', x, y, 7 * s); K.dot('#ffb84a', x - 2 * s, y + 2 * s, 3 * s); } },
  ul_arcane_collapse: K => { K.glow('#b48cff', 24, 24, 24); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.poly('#e6d8ff', [24 + Math.cos(a) * 10, 24 + Math.sin(a) * 10, 24 + Math.cos(a - 0.14) * 21, 24 + Math.sin(a - 0.14) * 21, 24 + Math.cos(a + 0.14) * 21, 24 + Math.sin(a + 0.14) * 21]); } K.dot('#ffffff', 24, 24, 6.5); },
  ul_dimensional_abyss: K => { K.glow('#9a3aff', 24, 24, 24); K.poly('#07000f', [24, 3, 33, 18, 29, 25, 35, 32, 24, 45, 17, 31, 20, 23, 14, 15]); K.line(2.2, '#d9a8ff', [24, 3, 33, 18, 29, 25, 35, 32, 24, 45, 17, 31, 20, 23, 14, 15, 24, 3]); for (const [x, y] of [[7, 13], [41, 12], [7, 36], [42, 38]]) K.dot('#d9a8ff', x, y, 2.4); },
  ul_elemental_avatar: K => { K.glow('#c8a8ff', 24, 24, 24); K.dot('#ff7a2a', 24, 13, 8.5); K.dot('#7fd8ff', 13, 32, 8.5); K.dot('#ffe04a', 35, 32, 8.5); K.poly('#fff3c0', [24, 6, 28, 15, 24, 19, 20, 15]); K.star('#ffffff', 13, 32, 6, 1.8, 6); K.bolt('#a86a00', 35, 32, 0.4); K.dot('#ffffff', 24, 26, 3.4); },
  // Ultimates do Arqueiro
  ul_arrow_storm: K => { K.glow('#c9e27a', 24, 24, 24); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; K.arrow(24 + Math.cos(a) * 6, 24 + Math.sin(a) * 6, 24 + Math.cos(a) * 16, 24 + Math.sin(a) * 16, '#f0f8c0', '#d9cfb4', 1.8); } K.dot('#c9e27a', 24, 24, 4); },
  ul_extermination_rain: K => { K.glow('#ffd24a', 24, 34, 24); for (let i = 0; i < 7; i++) K.arrow(5 + i * 6.4, 2 + (i * 5) % 9, 5 + i * 6.4, 23 + (i * 7) % 13, '#fff0b0', '#d9a441', 1.7); K.arc(2.2, '#ffd24a', 24, 46, 19, Math.PI, 0); },
  ul_horizon_shot: K => { K.glow('#ffe9a8', 24, 24, 24); K.poly('rgba(255,210,74,.6)', [2, 24, 30, 14, 46, 24, 30, 34]); K.poly('#ffffff', [4, 24, 30, 20, 45, 24, 30, 28]); K.line(1.6, '#ffd24a', [2, 38, 46, 38]); K.arc(1.8, '#ffd24a', 24, 38, 9, Math.PI, 0); },
  ul_phantom_hunter: K => { K.glow('#6a8aff', 24, 24, 24); for (const [x, a] of [[8, 0.4], [16, 0.65], [26, 1]]) { K.g.globalAlpha = a; K.arc(3, a === 1 ? '#e6eeff' : '#8fb0ff', x, 24, 17, -1.2, 1.2); K.line(1.3, '#ffffff', [x + 6, 8, x + 6, 40]); } K.g.globalAlpha = 1; K.arrow(24, 24, 40, 24, '#ffffff', '#8fb0ff', 2.2); },
  ul_perfect_execution: K => { K.glow('#ff4a3a', 24, 24, 24); K.arc(2.6, '#ffd24a', 24, 24, 17); K.arc(1.6, '#ffd24a', 24, 24, 9); for (const [x, y] of [[24, 2], [24, 46], [2, 24], [46, 24]]) K.line(2.4, '#ffd24a', [x, y, 24 + (x - 24) * 0.55, 24 + (y - 24) * 0.55]); K.skull('#fff0d8', 24, 22, 0.62); },
  // espaço vazio e habilidade não descoberta
  ul_unknown: K => { K.glow('#6a5a3a', 24, 24, 23); K.arc(2, '#8a7a5a', 24, 24, 17); K.g.fillStyle = '#c9b88a'; K.g.font = 'bold 26px Georgia,serif'; K.g.textAlign = 'center'; K.g.textBaseline = 'middle'; K.g.fillText('?', 24, 25); },
};

export const hasSkillIcon = id => !!ICONS[id];

export function drawSkillIcon(g, id) { g.save(); g.lineCap = 'round'; g.lineJoin = 'round'; ICONS[id](kit(g)); g.restore(); }
