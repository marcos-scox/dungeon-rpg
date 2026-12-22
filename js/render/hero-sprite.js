/**
 * Renderer de personagens 2D usando as quatro poses direcionais da arte de
 * Crônicas de Umbra. Cada folha contém, da esquerda para a direita: frente,
 * perfil esquerdo, costas e perfil direito. As poses são reutilizadas em todos
 * os estados de combate, pois a arte fornecida contém direções, não animações.
 */
import { shadow } from './draw-utils.js';
import { drawHero as drawHeroProcedural } from './hero-sprite-procedural.js';
import { recolorSheet } from './hero-colors.js';
import { DEFAULT_WEAPON, drawHeldWeapon } from './hero-weapon.js';

const COLS = 4;
const GENERATED = {
  'troll/warrior': new URL('../../assets/characters/troll/knight.png', import.meta.url).href,
  'troll/mage': new URL('../../assets/characters/troll/mage.png', import.meta.url).href,
  'troll/archer': new URL('../../assets/characters/troll/archer.png', import.meta.url).href,
  'ogre/warrior': new URL('../../assets/characters/ogre/knight.png', import.meta.url).href,
  'ogre/mage': new URL('../../assets/characters/ogre/mage.png', import.meta.url).href,
  'ogre/archer': new URL('../../assets/characters/ogre/archer.png', import.meta.url).href,
  'elf/warrior': new URL('../../assets/characters/elf/knight.png', import.meta.url).href,
  'elf/mage': new URL('../../assets/characters/elf/mage.png', import.meta.url).href,
  'elf/archer': new URL('../../assets/characters/elf/archer.png', import.meta.url).href,
  'dwarf/warrior': new URL('../../assets/characters/dwarf/knight.png', import.meta.url).href,
  'dwarf/mage': new URL('../../assets/characters/dwarf/mage.png', import.meta.url).href,
  'dwarf/archer': new URL('../../assets/characters/dwarf/archer.png', import.meta.url).href,
  'viking/warrior': new URL('../../assets/characters/viking/knight.png', import.meta.url).href,
  'viking/mage': new URL('../../assets/characters/viking/mage.png', import.meta.url).href,
  'viking/archer': new URL('../../assets/characters/viking/archer.png', import.meta.url).href,
};

const cache = new Map();

function getSheet(race, cls) {
  const key = `${race || 'viking'}/${cls || 'warrior'}`;
  const src = GENERATED[key];
  if (!src) return null;
  let entry = cache.get(key);
  if (!entry) {
    const image = new Image();
    entry = { image, ready: false, failed: false, listeners: [] };
    image.decoding = 'async';
    image.onload = () => { entry.ready = true; entry.listeners.splice(0).forEach(fn => fn(entry)); };
    image.onerror = () => { entry.failed = true; entry.listeners.splice(0).forEach(fn => fn(entry)); };
    image.src = src;
    cache.set(key, entry);
  }
  return entry;
}

// chama fn quando a arte desta raça e classe terminar de carregar (não faz nada se já carregou)
export function onHeroReady(race, cls, fn) { const e = getSheet(race, cls); if (e && !e.ready && !e.failed) e.listeners.push(fn); }

// Pré-carrega todas as combinações para telas de seleção não exibirem o fallback
// procedural antes de os sprites de referência terminarem de carregar.
export function preloadHeroSprites(onReady) {
  const entries = Object.keys(GENERATED).map(key => getSheet(...key.split('/')));
  const pending = entries.filter(entry => !entry.ready && !entry.failed);
  if (!pending.length) { if (onReady) onReady(); return; }
  let remaining = pending.length, called = false;
  const done = () => { remaining--; if (!remaining && !called) { called = true; if (onReady) onReady(); } };
  pending.forEach(entry => entry.listeners.push(done));
}

// A arte está ordenada como frente, lado esquerdo, costas, lado direito.
function directionFrame(aim = 0) {
  const a = ((aim % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const x = Math.cos(a), y = Math.sin(a);
  if (Math.abs(x) > Math.abs(y)) return 3;   // para a esquerda, o perfil direito é espelhado (o quadro 1 também olha para a direita)
  return y < 0 ? 2 : 0;
}

// Quadro do herói (0 frente, 1 esquerda, 2 costas, 3 direita) já com as cores: usado pela tela Aparência.
export function heroFrame(race, cls, look, frame) {
  const key = `${race}/${cls}`, entry = getSheet(race, cls); if (!entry || !entry.ready) return null;
  const w = entry.image.naturalWidth / COLS;
  return { image: recolorSheet(entry.image, key, look && look.parts), key, x: frame * w, w, h: entry.image.naturalHeight, sheetW: entry.image.naturalWidth };
}

// ---------------------------------------------------------------- NPCs: uma cor só para a figura inteira
// Cor da skin: mistura matiz e saturação da cor escolhida mantendo a luminosidade original
// (modo "color"), com intensidade de 0 a 1. O resultado fica em cache por folha + cor.
const tintCache = new Map();
function tintedImage(entry, key, color, amount) {
  if (!color || !(amount > 0.01) || !entry.ready) return entry.image;
  const k = `${key}|${color}|${amount.toFixed(2)}`;
  let c = tintCache.get(k);
  if (c) return c;
  const img = entry.image, w = img.naturalWidth, h = img.naturalHeight;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const x = c.getContext('2d');
  x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0);
  x.globalCompositeOperation = 'color'; x.globalAlpha = Math.min(1, amount); x.fillStyle = color; x.fillRect(0, 0, w, h);
  x.globalAlpha = Math.min(1, Math.max(0, amount - 0.6) * 0.5); x.globalCompositeOperation = 'soft-light'; x.fillRect(0, 0, w, h);
  x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.drawImage(img, 0, 0);
  if (tintCache.size > 60) tintCache.delete(tintCache.keys().next().value);
  tintCache.set(k, c);
  return c;
}

function drawSprite(g, entry, key, o) {
  const image = entry.image;
  if (!entry.ready || !image.naturalWidth) return false;
  const fw = image.naturalWidth / COLS;
  const fh = image.naturalHeight;
  const angle = o.moving ? (o.moveA ?? o.aim) : o.aim;
  const frame = o.frame ?? directionFrame(angle);
  const mirror = o.mirror ?? (frame === 3 && Math.cos(angle) < 0);
  const scale = o.big ? 1.08 : 1;
  const dh = 48 * scale;
  const dw = dh * (fw / fh);
  const look = o.look || null;
  const src = !look ? image : look.parts ? recolorSheet(image, key, look.parts) : tintedImage(entry, key, look.color, look.tint);
  const weapon = o.weapon === undefined ? null : (o.weapon || null);
  const k = dh / fh, ox = -dw / 2, oy = -dh + 9, held = () => drawHeldWeapon(g, key, frame, k, ox, oy, weapon, o, src, frame * fw);
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(0, 3);
  if (mirror) g.scale(-1, 1);
  if (weapon && frame === 2) held();
  g.drawImage(src, frame * fw, 0, fw, fh, ox, oy, dw, dh);
  if (weapon && frame !== 2) held();
  g.restore();
  return true;
}

// A raça e a classe escolhem a aparência; os valores de jogo continuam em Player.
// o.look = { parts: { hair, chest... } } (cores do herói) ou { color, tint } (NPCs) · o.weapon = item equipado (ou null);
// o.frame/o.mirror fixam a pose (prévia da aparência);
// o.weapon === undefined usa a arma padrão da classe (prévias da criação de personagem).
export function drawHero(g, cls, o = {}) {
  const race = o.race || 'viking', key = `${race}/${cls || 'warrior'}`;
  const entry = getSheet(race, cls);
  if (o.weapon === undefined) o = Object.assign({}, o, { weapon: DEFAULT_WEAPON[cls] || null });
  else if (o.weapon && o.weapon.cls && o.weapon.cls !== cls) o = Object.assign({}, o, { weapon: null });
  if (!entry || entry.failed) return drawHeroProcedural(g, cls, Object.assign({}, o, { race }));
  if (!o.noShadow) shadow(g, 11, 12);
  if (!drawSprite(g, entry, key, o)) drawHeroProcedural(g, cls, Object.assign({}, o, { race }));
}

export { GENERATED as HERO_SPRITE_ASSETS };
