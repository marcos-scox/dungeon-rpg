/**
 * Cores do herói peça por peça. HERO_PARTS (gerado) diz a que peça pertence cada pixel da folha;
 * aqui a peça escolhida recebe a cor nova mantendo sombras, brilhos e contornos da arte original.
 */
import { HERO_PARTS } from './hero-parts.js';

// ordem de exibição; id = chave gravada em player.look.parts, n = número da peça no mapa
export const LOOK_PARTS = [
  { id: 'hair', n: 1, name: 'Cabelo', names: { dwarf: 'Cabelo e barba', 'viking/warrior': 'Barba', 'viking/mage': 'Barba' }, palette: 'hair' },
  { id: 'skin', n: 7, name: 'Pele', palette: 'skin' },
  { id: 'hat', n: 2, name: 'Elmo', names: { archer: 'Capuz', 'dwarf/mage': 'Gorro' }, palette: 'cloth' },
  { id: 'cape', n: 3, name: 'Capa e ombros', palette: 'cloth' },
  { id: 'chest', n: 4, name: 'Peitoral', names: { mage: 'Túnica', archer: 'Gibão' }, palette: 'cloth' },
  { id: 'legs', n: 5, name: 'Calças', names: { mage: 'Saia da túnica' }, palette: 'cloth' },
  { id: 'boots', n: 6, name: 'Botas', palette: 'cloth' },
];
export const LOOK_PART_IDS = LOOK_PARTS.map(p => p.id);

// aparência personalizada do herói (tela Personagem → Aparência): uma cor por peça; ausente = cor original
export const LOOK_COLOR_RE = /^#[0-9a-f]{6}$/i;
export function normalizeLook(l) {
  const o = l && typeof l === 'object' ? l : {}, parts = {}, valid = c => typeof c === 'string' && LOOK_COLOR_RE.test(c);
  const src = o.parts && typeof o.parts === 'object' ? o.parts
    : valid(o.color) && o.tint > 0.05 ? { hat: o.color, cape: o.color, chest: o.color, legs: o.color } : {};   // versão antiga: uma cor para tudo
  for (const id of LOOK_PART_IDS) if (valid(src[id])) parts[id] = src[id].toLowerCase();
  return { parts };
}

const partName = (p, race, cls) => (p.names && (p.names[`${race}/${cls}`] || p.names[race] || p.names[cls])) || p.name;

// peças que existem no desenho desta raça e classe, com o nome certo e a cor original
export function heroParts(race, cls) {
  const data = HERO_PARTS[`${race}/${cls}`]; if (!data) return [];
  return LOOK_PARTS.filter(p => data[0][p.n]).map(p => ({ ...p, name: partName(p, race, cls), original: data[0][p.n][1] }));
}

const maps = new Map();
// mapa da folha inteira: um número de peça por pixel
export function partMap(key) {
  let m = maps.get(key); if (m) return m;
  const data = HERO_PARTS[key]; if (!data) return null;
  const out = []; for (const t of data[1].matchAll(/([A-H])([0-9a-z]*)/g)) { const p = t[1].charCodeAt(0) - 65, n = t[2] ? parseInt(t[2], 36) : 1; for (let i = 0; i < n; i++) out.push(p); }
  m = Uint8Array.from(out); maps.set(key, m); return m;
}

const cache = new Map();
// folha recolorida (canvas) ou a imagem original quando não há cor escolhida
export function recolorSheet(image, key, parts) {
  if (!parts) return image;
  const sig = LOOK_PART_IDS.map(id => parts[id] || '').join('|'); if (sig.length < LOOK_PART_IDS.length) return image;
  const k = key + '|' + sig; let c = cache.get(k); if (c) { cache.delete(k); cache.set(k, c); return c; }
  const map = partMap(key), w = image.naturalWidth, h = image.naturalHeight; if (!map || map.length !== w * h) return image;
  try {
    c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(image, 0, 0);
    const img = x.getImageData(0, 0, w, h), d = img.data, info = HERO_PARTS[key][0], target = [];
    for (const p of LOOK_PARTS) if (parts[p.id] && info[p.n]) { const v = parseInt(parts[p.id].slice(1), 16); target[p.n] = [v >> 16, (v >> 8) & 255, v & 255, info[p.n][0]]; }
    for (let i = 0; i < map.length; i++) {
      const t = target[map[i]]; if (!t) continue;
      const o = i * 4, shade = (d[o] * 0.3 + d[o + 1] * 0.59 + d[o + 2] * 0.11) / t[3];   // 1 = tom médio claro da peça
      const lit = Math.min(1, shade), glow = Math.min(0.7, Math.max(0, shade - 1) * 0.55);
      for (let q = 0; q < 3; q++) { const v = t[q] * lit; d[o + q] = v + (255 - v) * glow; }
    }
    x.putImageData(img, 0, 0);
  } catch (e) { return image; }   // arquivo aberto sem servidor: o navegador não deixa ler os pixels
  if (cache.size > 40) cache.delete(cache.keys().next().value);
  cache.set(k, c); return c;
}
