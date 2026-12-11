/**
 * Primitivas de desenho em canvas usadas pelos sprites (formas, sombra e efeito de piscar ao sofrer dano).
 */
import { TAU } from '../core/utils.js';

export let FL = false; // quando verdadeiro, o sprite pisca em branco (dano recebido)

// única forma de alterar FL fora deste módulo (imports são somente leitura)
export function setFlash(v) { FL = !!v; }

export const fs = (g, c) => { g.fillStyle = FL ? '#ffffff' : c; };

export const ss = (g, c, w) => { g.strokeStyle = FL ? '#ffffff' : c; if (w) g.lineWidth = w; };

export function ell(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); g.fill(); }

export function circ(g, x, y, r) { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, TAU); g.fill(); }

export function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); g.fill(); }

export function tri(g, a, b, c, d, e, f) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.lineTo(e, f); g.closePath(); g.fill(); }

export function ln(g, a, b, c, d) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }

export function shadow(g, rx, y) { g.fillStyle = 'rgba(0,0,0,0.42)'; ell(g, 0, y, rx, rx * 0.38); }
