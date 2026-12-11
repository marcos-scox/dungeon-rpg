/**
 * Utilidades gerais: matemática, sorteios, cores, acesso ao DOM, formatação de texto e datas e armazenamento local seguro.
 */
export const TAU = Math.PI * 2;

export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

export const lerp = (a, b, t) => a + (b - a) * t;

export const dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);

export const rand = (a, b) => a + Math.random() * (b - a);

export const randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));

export const pick = arr => arr[Math.floor(Math.random() * arr.length)];

export const chance = p => Math.random() < p;

export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };

export const $ = id => document.getElementById(id);

export const fmt = n => Math.round(n).toLocaleString('pt-BR');

export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export function weighted(w, rnd) { rnd = rnd || Math.random; let s = 0; for (const x of w) s += x; let r = rnd() * s; for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return i; } return w.length - 1; }

export function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

export class RNG {
  constructor(seed) { this.f = mulberry32(seed >>> 0); }
  next() { return this.f(); }
  range(a, b) { return a + this.f() * (b - a); }
  int(a, b) { return Math.floor(a + this.f() * (b - a + 1)); }
  pick(arr) { return arr[Math.floor(this.f() * arr.length)]; }
  chance(p) { return this.f() < p; }
}

export function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }

export function shade(h, f) { const [r, g, b] = hexRgb(h); const m = v => clamp(Math.round(v * (1 + f)), 0, 255); return `rgb(${m(r)},${m(g)},${m(b)})`; }

export function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }

// identificadores únicos (itens e lotes do mercado)
export let ITEM_SEQ = 0;

export const uid = () => Date.now().toString(36) + (ITEM_SEQ++).toString(36) + Math.random().toString(36).slice(2, 6);

export const easeOut = k => 1 - (1 - k) * (1 - k);

export function safeStorage() { try { const ls = window.localStorage; const k = '__umbra_test__'; ls.setItem(k, '1'); ls.removeItem(k); return ls; } catch (e) { return null; } }

export function safeParse(s) { try { return JSON.parse(s); } catch (e) { return null; } }

export function fmtDateTime(ts) { if (!ts) return '—'; const d = new Date(ts); return d.toLocaleDateString('pt-BR') + ' às ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }); }

export function fmtAgo(ts) { if (!ts) return 'nunca'; const s = Math.max(0, Math.round((Date.now() - ts) / 1000)); if (s < 5) return 'agora mesmo'; if (s < 60) return `há ${s} s`; const m = Math.floor(s / 60); if (m < 60) return `há ${m} min`; const h = Math.floor(m / 60); if (h < 24) return `há ${h} h`; return `há ${Math.floor(h / 24)} dia(s)`; }

export function fmtTime(s) { s = Math.floor(s || 0); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h ? `${h}h ${m}min` : `${m}min ${s % 60}s`; }
