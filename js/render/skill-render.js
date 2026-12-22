/**
 * Desenho das habilidades: projéteis, efeitos, criações no mapa (totem, golem, torreta, runas...) e relíquias.
 */
import { TAU, clamp, easeOut, lerp, rand, rgba } from '../core/utils.js';
import { circ, ell, ln, rrect, shadow, tri } from './draw-utils.js';
import { drawHero } from './hero-sprite.js';

const poly = (g, p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); g.fill(); };
const disc = (g, x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, r * 0.1, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; circ(g, x, y, r); };

// círculo rúnico: dois anéis, um polígono estrelado e marcas
function glyph(g, x, y, r, col, a, spin, n) {
  g.save(); g.translate(x, y); g.rotate(spin); g.strokeStyle = rgba(col, a); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(0, 0, r * 0.82, 0, TAU); g.stroke();
  g.beginPath(); for (let i = 0; i <= n; i++) { const q = i * 2 % n / n * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * r * 0.8, Math.sin(q) * r * 0.8); } g.stroke();
  for (let i = 0; i < n * 2; i++) { const q = i / (n * 2) * TAU; g.save(); g.rotate(q); g.translate(r * 0.91, 0); const s = Math.min(6, r * 0.07 + 1); ln(g, -s, -s, s, 0); ln(g, s, 0, -s, s * (i % 2 ? 1 : 0.2)); g.restore(); }
  g.restore();
}

// ferramentas gigantes que caem do céu (lâmina para baixo, origem na ponta)
const TOOLS = {
  hammer(g, c) { g.fillStyle = '#6b4a2a'; g.fillRect(-3, -70, 6, 54); g.fillStyle = '#6e6a64'; rrect(g, -20, -26, 40, 26, 4); g.fill(); g.fillStyle = rgba(c, 0.8); g.fillRect(-20, -6, 40, 6); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-20, -26, 40, 4); },
  axe(g, c) { g.fillStyle = '#5a3a1e'; g.fillRect(-2.5, -76, 5, 70); g.fillStyle = '#c7ccd4'; poly(g, [-3, -34, -22, -30, -26, -8, -14, 2, -3, -8]); poly(g, [3, -34, 22, -30, 26, -8, 14, 2, 3, -8]); g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(-26, -8); g.lineTo(-14, 2); g.moveTo(26, -8); g.lineTo(14, 2); g.stroke(); },
  sword(g, c) { g.fillStyle = '#eef2fa'; poly(g, [0, 0, 7, -12, 7, -62, -7, -62, -7, -12]); g.fillStyle = rgba(c, 0.8); poly(g, [0, 0, 2, -12, 2, -62, -2, -62, -2, -12]); g.fillStyle = '#d9a441'; g.fillRect(-17, -67, 34, 6); g.fillStyle = '#5a3a1e'; g.fillRect(-2.5, -82, 5, 15); g.fillStyle = '#d9a441'; circ(g, 0, -84, 4); },
};

const FALL = {
  arrow(g) { g.strokeStyle = '#e8dfc4'; g.lineWidth = 1.6; ln(g, 0, -13, 0, 0); g.fillStyle = '#c7ccd4'; tri(g, -2.5, 0, 2.5, 0, 0, 5); },
  thorn(g) { g.fillStyle = '#5a7a3a'; tri(g, -3.5, -16, 3.5, -16, 0, 5); g.fillStyle = '#a8d67a'; tri(g, -1, -16, 1.5, -16, 0, 3); },
  spirit(g) { g.strokeStyle = 'rgba(125,255,202,.9)'; g.lineWidth = 2; ln(g, 0, -16, 0, 0); g.fillStyle = '#d8fff0'; tri(g, -3, 0, 3, 0, 0, 6); g.fillStyle = 'rgba(90,255,200,.35)'; ell(g, 0, -8, 4, 11); },
};

const SHOTS = {
  brutal(g) { g.strokeStyle = '#7a5a34'; g.lineWidth = 5; ln(g, -26, 0, 12, 0); g.fillStyle = '#b8c0b0'; tri(g, 10, -9, 28, 0, 10, 9); g.fillStyle = '#5f8a44'; tri(g, -26, 0, -36, -8, -18, 0); tri(g, -26, 0, -36, 8, -18, 0); },
  boulder(g, pr) { g.rotate(pr.life * 14); g.fillStyle = '#6e5e4e'; circ(g, 0, 0, 12); g.fillStyle = '#8f7e6c'; circ(g, -3, -3, 6); g.strokeStyle = '#4a3e32'; g.lineWidth = 1.6; ln(g, -8, 4, 2, 8); ln(g, 3, -9, 8, 1); },
  bomb(g, pr) { g.strokeStyle = '#d9cfb4'; g.lineWidth = 2; ln(g, -18, 0, 0, 0); g.fillStyle = '#2f2a28'; circ(g, 5, 0, 8); g.fillStyle = '#ff8a2a'; circ(g, 5 + Math.cos(pr.life * 40) * 2, -9, 3); g.fillStyle = '#fff3c0'; circ(g, 5, -9, 1.4); },
  soul(g) { g.fillStyle = 'rgba(90,255,200,.45)'; poly(g, [14, 0, -4, -7, -30, 0, -4, 7]); g.fillStyle = '#eafff6'; poly(g, [12, 0, 0, -3.5, -18, 0, 0, 3.5]); },
  steelbolt(g) { g.strokeStyle = '#8d939c'; g.lineWidth = 3; ln(g, -12, 0, 6, 0); g.fillStyle = '#ffd28a'; tri(g, 5, -4, 14, 0, 5, 4); },
  hunter(g) { g.strokeStyle = '#d9cfb4'; g.lineWidth = 2; ln(g, -14, 0, 6, 0); g.fillStyle = '#ff5a3a'; tri(g, 5, -4.5, 14, 0, 5, 4.5); tri(g, -14, 0, -20, -5, -8, 0); tri(g, -14, 0, -20, 5, -8, 0); },
  harpoon(g) { g.strokeStyle = '#6b4a2a'; g.lineWidth = 3.5; ln(g, -20, 0, 8, 0); g.fillStyle = '#c7ccd4'; tri(g, 6, -3, 20, 0, 6, 3); tri(g, 12, -1, 5, -10, 8, 0); tri(g, 12, 1, 5, 10, 8, 0); },
  raven(g, pr) { const f = Math.sin(pr.life * 26 + (pr.fx.phase || 0)) * 8; g.fillStyle = '#1c1f33'; ell(g, 0, 0, 8, 3.5); poly(g, [2, 0, -4, -6 - f, -9, -10 - f, -5, 0]); poly(g, [2, 0, -4, 6 + f, -9, 10 + f, -5, 0]); g.fillStyle = '#8f9ac8'; tri(g, 7, -2, 13, 0, 7, 2); g.fillStyle = '#ff5a3a'; circ(g, 5, -1.2, 1.1); },
  storm(g) { g.strokeStyle = '#f0f8c0'; g.lineWidth = 1.8; ln(g, -12, 0, 5, 0); g.fillStyle = '#c9e27a'; tri(g, 4, -3, 11, 0, 4, 3); },
  horizon(g) { g.fillStyle = 'rgba(255,210,74,.35)'; poly(g, [46, 0, 0, -24, -110, 0, 0, 24]); g.fillStyle = 'rgba(255,240,190,.9)'; poly(g, [40, 0, 0, -11, -80, 0, 0, 11]); g.fillStyle = '#ffffff'; poly(g, [34, 0, 0, -4, -50, 0, 0, 4]); },
};

const BOLT = (g, x0, y0, x1, y1, n, j) => { g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= n; i++) { const q = i / n, w = i < n ? j : 0; g.lineTo(lerp(x0, x1, q) + rand(-w, w), lerp(y0, y1, q) + rand(-w, w)); } g.stroke(); };

// efeitos de curta duração: k vai de 1 (início) a 0 (fim)
const EFFECTS = {
  crack(g, f, k) {   // rachaduras no chão
    g.translate(f.x, f.y); g.scale(1, 0.75); g.strokeStyle = `rgba(20,12,8,${0.75 * Math.min(1, k * 1.6)})`; const grow = easeOut(Math.min(1, (1 - k) * 4));
    for (let pass = 0; pass < 2; pass++) { for (let i = 0; i < 9; i++) { const a = f.a + i / 9 * TAU, w = Math.sin(i * 7.3) * 0.28, L = f.r * (0.65 + 0.35 * Math.abs(Math.sin(i * 3.1))) * grow; g.lineWidth = pass ? 1.5 : 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a + w) * L * 0.45, Math.sin(a + w) * L * 0.45); g.lineTo(Math.cos(a - w) * L * 0.75, Math.sin(a - w) * L * 0.75); g.lineTo(Math.cos(a) * L, Math.sin(a) * L); g.stroke(); } g.strokeStyle = rgba(f.color, 0.8 * k); }
  },
  fallTool(g, f, k) {   // cai na primeira metade e fica cravada na segunda
    const fall = clamp((k - 0.5) * 2, 0, 1); g.globalAlpha = Math.min(1, k * 3); g.fillStyle = 'rgba(0,0,0,.35)'; ell(g, f.x, f.y, 22 * f.size * (1 - fall * 0.6), 9 * f.size * (1 - fall * 0.6));
    g.translate(f.x, f.y - fall * fall * 170); g.rotate(fall * 0.35); g.scale(f.size, f.size); TOOLS[f.tool](g, f.color);
  },
  fall(g, f, k) { g.translate(f.x + 18 * k, f.y - 52 * k); FALL[f.look](g); if (k < 0.2) { g.fillStyle = rgba(f.color, 0.5); circ(g, -18 * k, 52 * k, 4); } },
  meteor(g, f, k) {
    g.strokeStyle = `rgba(255,120,40,${0.8 * (1 - k)})`; g.lineWidth = 2; g.beginPath(); g.arc(f.x, f.y, f.r * (1 - k * 0.6), 0, TAU); g.stroke(); g.fillStyle = `rgba(255,90,20,${0.18 * (1 - k)})`; g.fill();
    const x = f.x + 160 * k, y = f.y - 330 * k; g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,120,30,.5)'; poly(g, [x - 13, y - 6, x + 12, y + 8, x + 56, y - 100]); disc(g, x, y, 34, '#ff7a2a', 0.8); g.globalCompositeOperation = 'source-over'; g.fillStyle = '#4a2418'; circ(g, x, y, 13); g.fillStyle = '#ffb84a'; circ(g, x - 3, y + 3, 6);
  },
  skybolt(g, f, k) {
    g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round'; g.strokeStyle = `rgba(${f.color},${0.7 * k})`; g.lineWidth = 7; BOLT(g, f.x + 30, f.y - 260, f.x, f.y, 9, 14); g.strokeStyle = `rgba(245,250,255,${k})`; g.lineWidth = 2.2; BOLT(g, f.x + 30, f.y - 260, f.x, f.y, 9, 12);
    g.fillStyle = `rgba(${f.color},${0.5 * k})`; ell(g, f.x, f.y, 26, 11);
  },
  arcs(g, f, k) { g.globalCompositeOperation = 'lighter'; const r = f.r * easeOut(1 - k); g.strokeStyle = `rgba(${f.color},${k})`; g.lineWidth = 2.4; for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + k; BOLT(g, f.x + Math.cos(a) * r * 0.35, f.y + Math.sin(a) * r * 0.35, f.x + Math.cos(a + 0.3) * r, f.y + Math.sin(a + 0.3) * r, 5, 9); } },
  beam(g, f, k) { g.globalCompositeOperation = 'lighter'; g.translate(f.x, f.y); g.rotate(f.a); g.fillStyle = rgba(f.color, 0.35 * k); g.fillRect(0, -26 * k, f.len, 52 * k); g.fillStyle = `rgba(255,255,255,${0.7 * k})`; g.fillRect(0, -5 * k, f.len, 10 * k); },
  pillar(g, f, k) { g.globalCompositeOperation = 'lighter'; const w = f.r * (0.5 + 0.5 * k), gr = g.createLinearGradient(0, f.y - 260, 0, f.y + 8); gr.addColorStop(0, rgba(f.color, 0)); gr.addColorStop(1, rgba(f.color, 0.65 * k)); g.fillStyle = gr; g.fillRect(f.x - w, f.y - 260, w * 2, 268); g.fillStyle = `rgba(255,255,255,${0.35 * k})`; g.fillRect(f.x - w * 0.3, f.y - 260, w * 0.6, 268); },
  glyph(g, f, k) { g.globalCompositeOperation = 'lighter'; glyph(g, f.x, f.y, f.r * easeOut(Math.min(1, (1 - k) * 3)), f.color, Math.min(1, k * 2) * 0.9, (1 - k) * 1.6, 7); },
  stream(g, f, k) {   // vida, alma ou energia viajando de um ponto a outro
    g.globalCompositeOperation = 'lighter'; const q = 1 - k, tx = f.to.x, ty = f.to.y - (f.to.r ? 8 : 0), dx = tx - f.from.x, dy = ty - f.from.y, d = Math.hypot(dx, dy) || 1, bend = Math.min(40, d * 0.25);
    for (let i = 0; i < 7; i++) { const u = clamp(q * 1.35 - i * 0.05, 0, 1), s = Math.sin(u * Math.PI) * bend; g.fillStyle = rgba(f.color, 0.9 - i * 0.11); circ(g, f.from.x + dx * u - dy / d * s, f.from.y + dy * u + dx / d * s, 4.4 - i * 0.45); }
  },
  wisp(g, f, k) { g.globalAlpha = k * 0.9; g.translate(f.x + Math.sin(k * 9) * 5, f.y - (1 - k) * 34); g.fillStyle = f.color; g.beginPath(); g.arc(0, 0, 5, Math.PI, 0); g.quadraticCurveTo(4, 9, 0, 14); g.quadraticCurveTo(-4, 9, -5, 0); g.fill(); g.fillStyle = '#06241c'; circ(g, -1.8, -0.5, 1); circ(g, 1.8, -0.5, 1); },
  skull(g, f, k) { g.globalAlpha = Math.min(1, k * 1.6); g.translate(f.x, f.y - (1 - k) * 26); g.scale(1.5 + (1 - k), 1.5 + (1 - k)); g.fillStyle = f.color; circ(g, 0, 0, 11); g.fillRect(-6, 7, 12, 8); g.fillStyle = '#05201a'; circ(g, -4, 0, 3); circ(g, 4, 0, 3); tri(g, -1.5, 6, 1.5, 6, 0, 3); for (let i = -1; i <= 1; i++) g.fillRect(i * 4 - 0.6, 10, 1.2, 5); },
  scythe(g, f, k) {
    const q = easeOut(1 - k), a = f.a + f.dir * (q * 4.2 - 2.1); g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(f.color, 0.55 * k); g.lineWidth = 26; g.beginPath(); g.arc(f.x, f.y, f.range * 0.8, f.dir > 0 ? f.a - 2.1 : a, f.dir > 0 ? a : f.a + 2.1); g.stroke();
    g.globalCompositeOperation = 'source-over'; g.globalAlpha = Math.min(1, k * 2.5); g.translate(f.x, f.y); g.rotate(a); g.strokeStyle = '#3a2a4a'; g.lineWidth = 4; ln(g, 10, 0, f.range * 0.86, 0); g.scale(1, f.dir); g.fillStyle = '#d8fff0'; g.beginPath(); g.moveTo(f.range * 0.84, -4); g.quadraticCurveTo(f.range * 1.05, 26, f.range * 0.7, 52); g.quadraticCurveTo(f.range * 0.86, 24, f.range * 0.76, 2); g.fill();
  },
  scars(g, f, k) { g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(f.color, k); g.lineWidth = 5 * k + 1; const q = easeOut(Math.min(1, (1 - k) * 3)); for (let i = -1; i <= 1; i++) ln(g, f.x + i * 11 - 10, f.y - 22, f.x + i * 11 - 10 + 22 * q, f.y - 22 + 44 * q); },
  claws(g, f, k) { g.globalCompositeOperation = 'lighter'; g.strokeStyle = rgba(f.color, k); g.lineWidth = 4 * k + 1; const q = easeOut(Math.min(1, (1 - k) * 3)); for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(f.x + 24 - i * 9, f.y - 26); g.quadraticCurveTo(f.x + 20 - i * 9, f.y - 4, f.x + 24 - i * 9 - 26 * q, f.y - 26 + 48 * q); g.stroke(); } },
  wings(g, f, k) { g.globalCompositeOperation = 'lighter'; g.translate(f.x, f.y); const o = easeOut(Math.min(1, (1 - k) * 3)); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { g.save(); g.scale(s, 1); g.rotate(-0.9 + i * 0.32); g.fillStyle = rgba(f.color, k * 0.7); ell(g, 34 * o, 0, 26 * o, 4.5); g.restore(); } },
  rocks(g, f, k) { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, r = lerp(8, f.r, k), up = Math.sin((1 - k) * Math.PI) * 18; g.fillStyle = i % 2 ? '#8a7a5e' : f.color; const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r * 0.6 - up; tri(g, x - 7, y + 6, x + 7, y + 6, x, y - 9); } },
  jaws(g, f, k) { g.globalAlpha = Math.min(1, k * 2); const q = easeOut(Math.min(1, (1 - k) * 5)); g.translate(f.x, f.y); for (const s of [-1, 1]) { g.save(); g.scale(1, s); g.translate(0, 18 * (1 - q)); g.strokeStyle = '#8d939c'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, f.r * 0.8, 0.1, Math.PI - 0.1); g.stroke(); g.fillStyle = '#dfe3ea'; for (let i = 0; i < 6; i++) { const a = 0.35 + i * 0.49; tri(g, Math.cos(a - 0.12) * 26, Math.sin(a - 0.12) * 26, Math.cos(a + 0.12) * 26, Math.sin(a + 0.12) * 26, Math.cos(a) * 14, Math.sin(a) * 14); } g.restore(); } },
  rope(g, f, k) { g.globalAlpha = Math.min(1, k * 2); g.strokeStyle = '#b89a6a'; g.lineWidth = 2.4; const mx = (f.from.x + f.to.x) / 2, my = (f.from.y + f.to.y) / 2 + 14 * k; g.beginPath(); g.moveTo(f.from.x, f.from.y - 4); g.quadraticCurveTo(mx, my, f.to.x, f.to.y - 4); g.stroke(); },
  target(g, f, k) { const e = f.e; if (e.dead) return; g.translate(e.x, e.y - 4); g.rotate(k * 3); g.strokeStyle = rgba(f.color, Math.min(1, k * 2)); g.lineWidth = 2.4; const r = e.r + 8 + k * 16; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); for (let i = 0; i < 4; i++) { g.rotate(TAU / 4); ln(g, r - 6, 0, r + 7, 0); } },
};

// criações que ficam no mapa
const FIELDS = {
  totem(g, f, t) {
    shadow(g, 13, 4); const s = Math.sin(t * 6); g.fillStyle = '#5a3a2a'; rrect(g, -9, -36, 18, 40, 3); g.fill(); g.fillStyle = '#7a4a34'; g.fillRect(-9, -36, 5, 40); g.fillStyle = '#e8dcc0'; circ(g, 0, -41, 9); g.fillRect(-5, -36, 10, 5); g.fillStyle = '#ff3a3a'; circ(g, -3.5, -42, 2.3 + s * 0.4); circ(g, 3.5, -42, 2.3 + s * 0.4); g.fillStyle = '#e8dcc0'; tri(g, -8, -46, -4, -49, -14, -57); tri(g, 8, -46, 4, -49, 14, -57);
    g.strokeStyle = '#c8302a'; g.lineWidth = 2; ln(g, -5, -24, 5, -18); ln(g, 5, -24, -5, -18); ln(g, -5, -10, 5, -10);
  },
  golem(g, f) {
    shadow(g, 15, 9); const w = f.moving ? Math.sin(f.anim * 10) * 3 : 0, up = f.punch > 0 ? Math.sin(f.punch / 0.3 * Math.PI) * 14 : 0; g.scale(f.face, 1);
    g.fillStyle = '#5f594e'; g.fillRect(-9, 0 + Math.max(0, w), 7, 10); g.fillRect(2, 0 + Math.max(0, -w), 7, 10); g.fillStyle = '#8a8274'; rrect(g, -13, -20, 26, 22, 5); g.fill(); g.fillStyle = '#a09884'; g.fillRect(-11, -20, 9, 7); g.fillStyle = '#757060'; rrect(g, -7, -31, 15, 13, 3); g.fill();
    g.fillStyle = '#ffae3a'; g.fillRect(1, -26, 5, 3); g.save(); g.translate(0, -9); g.strokeStyle = '#ffae3a'; g.lineWidth = 1.8; ln(g, -4, -5, 4, 0); ln(g, 4, 0, -4, 5); g.restore(); g.fillStyle = '#6e6858'; circ(g, -14, -6 + w, 6); circ(g, 14 + up, -8 - w - up * 0.3, 7);
  },
  turret(g, f) {
    shadow(g, 13, 7); g.strokeStyle = '#5a4a3a'; g.lineWidth = 4; ln(g, 0, -4, -11, 8); ln(g, 0, -4, 11, 8); ln(g, 0, -4, 0, 9); g.fillStyle = '#8d939c'; circ(g, 0, -8, 9); g.fillStyle = '#ff9a3a'; circ(g, 0, -8, 3.5);
    g.translate(0, -8); g.rotate(f.a); g.translate(-(f.recoil || 0) * 5, 0); g.fillStyle = '#5a5f68'; g.fillRect(0, -4, 21, 8); g.strokeStyle = '#b8bec8'; g.lineWidth = 2.5; g.beginPath(); g.arc(8, 0, 13, -1.2, 1.2); g.stroke(); g.fillStyle = '#ffd28a'; tri(g, 19, -3, 27, 0, 19, 3);
  },
  spirit(g, f, t) {
    g.globalAlpha = 0.9 * Math.min(1, f.t * 2); const w = Math.sin(t * 7) * 3; disc(g, 0, 0, 24, '#7a4aff', 0.5); g.fillStyle = '#3a1f6a'; g.beginPath(); g.arc(0, -4, 10, Math.PI, 0); g.quadraticCurveTo(11, 10, 4 + w, 20); g.quadraticCurveTo(1, 11, -3 + w, 19); g.quadraticCurveTo(-10, 10, -10, -4); g.fill(); g.fillStyle = '#d8b8ff'; circ(g, -3.5, -4, 2.2); circ(g, 3.5, -4, 2.2); g.strokeStyle = '#7a4aff'; g.lineWidth = 2.4; ln(g, -10, 2, -16, 8 + w); ln(g, 10, 2, 16, 8 - w);
  },
  afterimage(g, f) { const p = this.player; g.globalAlpha = 0.55; drawHero(g, p.cls, { t: 0, aim: f.aim, swing: -1, race: p.race, look: p.look, weapon: p.weapon }); g.globalAlpha = 1; g.globalCompositeOperation = 'lighter'; disc(g, 0, -6, 24 + (0.9 - f.t) * 14, '#5affc8', 0.6); },
  prison(g, f) { const n = 7, r = f.r; for (let i = 0; i < n; i++) { const a = i / n * TAU + 0.2, x = Math.cos(a) * r, y = Math.sin(a) * r * 0.55 + 6, h = 24 + (i * 37 % 11); g.fillStyle = i % 2 ? '#7a6c56' : '#978669'; poly(g, [x - 6, y, x - 3, y - h, x + 2, y - h - 5, x + 6, y]); g.fillStyle = 'rgba(255,240,210,.2)'; poly(g, [x - 6, y, x - 3, y - h, x - 1, y - h, x - 2, y]); } },
  // ---------------------------------------------------------------- no chão
  trap(g, f) { const on = f.arm <= 0; g.scale(1, 0.75); g.strokeStyle = '#4e535c'; g.lineWidth = 5; g.beginPath(); g.arc(0, 0, 25, 0, TAU); g.stroke(); g.fillStyle = on ? '#c7ccd4' : '#7d838d'; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; tri(g, Math.cos(a - 0.1) * 24, Math.sin(a - 0.1) * 24, Math.cos(a + 0.1) * 24, Math.sin(a + 0.1) * 24, Math.cos(a) * 13, Math.sin(a) * 13); } g.fillStyle = on ? '#c03a2a' : '#6a5a4a'; circ(g, 0, 0, 6); },
  mine(g, f, t) { const on = f.arm <= 0; g.fillStyle = '#3f444c'; ell(g, 0, 1, 13, 10); g.fillStyle = '#6a707a'; ell(g, 0, -2, 11, 8); g.strokeStyle = on ? `rgba(255,154,58,${0.6 + Math.sin(t * 9) * 0.4})` : 'rgba(120,120,120,.6)'; g.lineWidth = 2; ln(g, -4, -5, 4, -1); ln(g, 4, -1, -4, 3); if (on) { g.beginPath(); g.arc(0, -1, 18, 0, TAU); g.lineWidth = 1; g.stroke(); } },
  runeBomb(g, f, t) { const q = f.arm > 0 ? 0.5 : 0.8 + Math.sin(t * (f.t < 1.5 ? 22 : 7)) * 0.2; disc(g, 0, 0, 40, '#ff7a2a', 0.35 * q); glyph(g, 0, 0, 30, '#ffb24a', q, t * 0.8, 5); },
  forge(g, f, t) { const a = Math.min(1, f.t); disc(g, 0, 0, f.r, '#ff7a2a', 0.22 * a); glyph(g, 0, 0, f.r, '#ffae4a', 0.7 * a, t * 0.3, 8); glyph(g, 0, 0, f.r * 0.45, '#ffd28a', 0.6 * a, -t * 0.7, 5); },
  drain(g, f, t) { const a = Math.min(1, f.t); disc(g, 0, 0, f.r, '#a0103a', 0.45 * a); glyph(g, 0, 0, f.r, '#ff4a7a', 0.85 * a, -t * 0.5, 7); g.strokeStyle = rgba('#ff9ab0', 0.5 * a); g.lineWidth = 2; for (let i = 0; i < 3; i++) { const r = f.r * (1 - (t * 0.6 + i / 3) % 1); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); } },
  meteors(g, f, t) { const a = Math.min(1, f.t); disc(g, 0, 0, f.r, '#ff5a1a', 0.2 * a); glyph(g, 0, 0, f.r, '#ff8a3a', 0.55 * a, t * 0.4, 9); },
  abyss(g, f, t) {
    const a = Math.min(1, f.t * 1.5) * Math.min(1, (f.max - f.t) * 3), r = f.r * 0.62 * a; disc(g, 0, 0, f.r, '#7a2ad0', 0.4 * a); g.fillStyle = '#05000c'; g.save(); g.scale(1, 0.62); g.beginPath(); for (let i = 0; i <= 26; i++) { const q = i / 26 * TAU, rr = r * (0.82 + Math.sin(i * 2.7 + t * 3) * 0.12); g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * rr, Math.sin(q) * rr); } g.fill(); g.strokeStyle = 'rgba(199,125,255,.9)'; g.lineWidth = 3; g.stroke();
    g.lineWidth = 1.8; for (let i = 0; i < 5; i++) { const q = t * 2.4 + i / 5 * TAU; g.beginPath(); for (let j = 0; j < 12; j++) { const rr = r * (0.8 - j * 0.06); g[j ? 'lineTo' : 'moveTo'](Math.cos(q + j * 0.22) * rr, Math.sin(q + j * 0.22) * rr); } g.stroke(); } g.restore();
  },
  rainfall(g, f, t) { g.strokeStyle = rgba(f.color, 0.6); g.lineWidth = 2; g.setLineDash([8, 6]); g.lineDashOffset = -t * 30; g.beginPath(); g.arc(0, 0, f.r, 0, TAU); g.stroke(); g.setLineDash([]); g.fillStyle = rgba(f.color, 0.08); g.fill(); },
  // ---------------------------------------------------------------- acima das criaturas
  gravity(g, f, t) { disc(g, 0, 0, f.r * 0.8, '#6a3ad0', 0.35); g.fillStyle = '#12041f'; circ(g, 0, 0, 17 + Math.sin(t * 9) * 2); g.strokeStyle = '#c8a8ff'; g.lineWidth = 2.2; for (let i = 0; i < 3; i++) { g.save(); g.rotate(t * (2 + i) + i); g.beginPath(); g.ellipse(0, 0, 26 + i * 9, 9 + i * 3, 0, 0, TAU); g.stroke(); g.restore(); } },
  storm(g, f, t) {
    g.strokeStyle = 'rgba(150,200,255,.55)'; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.arc(0, 0, f.r, 0, TAU); g.stroke(); g.setLineDash([]); glyph(g, 0, 0, f.r * 0.6, '#8fc8ff', 0.35, t, 6);
    const a = Math.min(1, f.t * 2) * 0.62; for (let i = 0; i < 9; i++) { const q = i / 9 * TAU + t * 0.5; g.fillStyle = i % 2 ? `rgba(60,70,100,${a})` : `rgba(90,104,140,${a})`; ell(g, Math.cos(q) * f.r * 0.55, -118 + Math.sin(q) * 16, 40, 18); }
  },
  collapse(g, f, t) { const k = f.t / f.max; g.strokeStyle = 'rgba(200,160,255,.9)'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, f.r * k * (1 - i * 0.22) + 8, 0, TAU); g.stroke(); } disc(g, 0, 0, 60 * (1.3 - k), '#e8d8ff', 0.8); glyph(g, 0, 0, f.r * 0.8, '#b48cff', 0.5, t * 4, 7); },
};

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const skillRenderMethods = {
  drawFields(g, layer) {
    for (const f of this.fields) {
      if (f.type === 'timer') continue;
      if (layer === 'ground' && f.type === 'totem') { g.strokeStyle = 'rgba(255,74,74,.4)'; g.lineWidth = 1.6; g.beginPath(); g.arc(f.x, f.y, f.r, 0, TAU); g.stroke(); disc(g, f.x, f.y, f.r, '#c01a1a', 0.16); }
      if (f.type === 'soulLink') { if (layer === 'top') this.drawSoulLink(g, f); continue; }
      if (!f.stand && (f.top ? 'top' : 'ground') === layer) this.drawField(g, f);
    }
  },
  drawField(g, f) { g.save(); g.translate(f.x, f.y); FIELDS[f.type].call(this, g, f, this.time); g.restore(); },
  drawSoulLink(g, f) {
    const L = f.link.targets.filter(e => !e.dead); if (L.length < 2) return;
    g.save(); g.globalCompositeOperation = 'lighter';
    for (let i = 1; i < L.length; i++) { const a = L[i - 1], b = L[i], n = Math.max(3, Math.round(Math.hypot(b.x - a.x, b.y - a.y) / 13)); for (let j = 0; j <= n; j++) { const q = j / n, w = Math.sin(this.time * 6 + j) * 3; g.strokeStyle = 'rgba(125,255,202,.8)'; g.lineWidth = 2; g.beginPath(); g.ellipse(lerp(a.x, b.x, q), lerp(a.y, b.y, q) - 8 + w, 5.5, 3.2, Math.atan2(b.y - a.y, b.x - a.x) + (j % 2) * 1.2, 0, TAU); g.stroke(); } }
    g.restore();
  },
  drawSkillShot(g, pr, glow) {
    const fx = pr.fx || {}, S = SHOTS[pr.kind];
    if (fx.ghost) g.globalAlpha = 0.5;
    if (fx.rope) { const p = this.player; g.strokeStyle = '#b89a6a'; g.lineWidth = 2; ln(g, p.x - pr.x, p.y - 4 - pr.y, 0, 0); }
    if (fx.color) glow(fx.color, Math.max(14, pr.r * 2.4));
    if (!S) { g.fillStyle = fx.color || '#fff'; circ(g, 0, 0, pr.r); return; }
    g.rotate(pr.a); S(g, pr);
  },
  drawSkillEffect(g, f, k) { const E = EFFECTS[f.type]; if (!E) return; g.save(); E(g, f, k); g.restore(); },
  // relíquias, pergaminhos e selos que guardam Ultimates
  drawRelics(g) {
    const D = this.dungeon, t = this.time;
    for (const r of D.relics || []) {
      if (!D.explored[D.idx(r.tx, r.ty)]) continue;
      g.save(); g.translate(r.x, r.y); const hov = Math.sin(t * 2.4) * 3, seal = r.kind === 'seal';
      if (seal) { const on = this.trial && this.trial.seal === r; disc(g, 0, 0, 46, '#c77dff', on ? 0.5 : 0.3); glyph(g, 0, 0, 30, '#d9a8ff', 0.9, t * (on ? 2.5 : 0.5), 7); g.fillStyle = '#f0e0ff'; poly(g, [0, -16 + hov, 6, -5 + hov, 0, 6 + hov, -6, -5 + hov]); }
      else {
        disc(g, 0, -10, 40, '#ffd24a', 0.4); shadow(g, 14, 8); g.fillStyle = '#5a5248'; rrect(g, -12, -4, 24, 12, 2); g.fill(); g.fillStyle = '#7a7060'; g.fillRect(-14, -7, 28, 5); g.translate(0, -24 + hov);
        if (r.kind === 'relic') { g.fillStyle = '#d9a441'; circ(g, 0, 0, 10); g.fillStyle = '#5a1a7a'; circ(g, 0, 0, 6.5); g.fillStyle = '#ffd9ff'; circ(g, -2, -2, 2.2); g.strokeStyle = '#ffe9a8'; g.lineWidth = 1.4; for (let i = 0; i < 6; i++) { const a = t + i / 6 * TAU; ln(g, Math.cos(a) * 13, Math.sin(a) * 13, Math.cos(a) * 18, Math.sin(a) * 18); } }
        else { g.fillStyle = '#e8d8b0'; g.fillRect(-10, -7, 20, 14); g.fillStyle = '#b8935a'; rrect(g, -13, -9, 5, 18, 2); g.fill(); rrect(g, 8, -9, 5, 18, 2); g.fill(); g.strokeStyle = '#8a2a4a'; g.lineWidth = 1.4; ln(g, -5, -3, 5, -3); ln(g, -5, 0, 5, 0); ln(g, -5, 3, 2, 3); }
      }
      g.restore();
    }
  },
};
