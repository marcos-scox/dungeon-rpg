/**
 * Renderer de personagens 2D em spritesheets.
 *
 * Cada sheet usa um grid 8x8:
 * 0 idle, 1-4 caminhada (baixo/esquerda/direita/cima),
 * 5 ataque, 6 habilidade, 7 dano (frames 0-3) / morte (frames 4-7).
 * O renderer mantém o sprite procedural como fallback para assets ainda não disponíveis.
 */
import { shadow } from './draw-utils.js';
import { drawHero as drawHeroProcedural } from './hero-sprite-procedural.js';

const COLS = 8;
const ROWS = 8;
const GENERATED = {
  'troll/warrior': new URL('../../assets/characters/troll/knight.png', import.meta.url).href,
  'troll/mage': new URL('../../assets/characters/troll/mage.png', import.meta.url).href,
  'troll/archer': new URL('../../assets/characters/troll/archer.png', import.meta.url).href,
  'ogre/warrior': new URL('../../assets/characters/ogre/knight.png', import.meta.url).href,
  'ogre/mage': new URL('../../assets/characters/ogre/mage.png', import.meta.url).href,
  // These entries are added as soon as their generated sheets are available.
  'ogre/archer': null,
  'elf/warrior': null,
  'elf/mage': null,
  'elf/archer': null,
  'dwarf/warrior': null,
  'dwarf/mage': null,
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
    entry = { image, ready: false, failed: false };
    image.decoding = 'async';
    image.onload = () => { entry.ready = true; };
    image.onerror = () => { entry.failed = true; };
    image.src = src;
    cache.set(key, entry);
  }
  return entry;
}

function directionRow(aim = 0) {
  const a = ((aim % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const x = Math.cos(a), y = Math.sin(a);
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 2 : 3;
  return y < 0 ? 4 : 1;
}

function frameFor(o, row) {
  const t = Math.max(0, o.t || 0);
  if (row === 7) {
    if (o.dead) return 4 + Math.min(3, Math.floor(t * 4));
    return Math.min(3, Math.floor(t * 12));
  }
  if (row === 5) return Math.min(7, Math.floor(Math.max(0, o.swing || 0) * 8));
  if (row === 6) return Math.min(7, Math.floor(t * 12) % 8);
  return Math.floor(t * (o.moving ? 9 : 2)) % 8;
}

function drawSprite(g, entry, o, row) {
  const image = entry.image;
  if (!entry.ready || !image.naturalWidth) return false;
  const fw = image.naturalWidth / COLS;
  const fh = image.naturalHeight / ROWS;
  const frame = frameFor(o, row);
  const sx = frame * fw, sy = row * fh;
  const scale = o.big ? 1.08 : 1;
  const dw = 48 * scale, dh = 48 * scale;
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(0, 3);
  g.drawImage(image, sx, sy, fw, fh, -dw / 2, -dh + 9, dw, dh);
  g.restore();
  return true;
}

// o.race is visual only; all gameplay values remain in Player and persistence.
export function drawHero(g, cls, o = {}) {
  const entry = getSheet(o.race, cls);
  if (!entry || entry.failed) return drawHeroProcedural(g, cls, o);
  shadow(g, 11, 12);
  let row = o.moving ? directionRow(o.aim) : 0;
  if (o.dead || o.hurt) row = 7;
  else if (o.skill) row = 6;
  else if (o.swing >= 0) row = 5;
  if (!drawSprite(g, entry, o, row)) drawHeroProcedural(g, cls, o);
}

export { GENERATED as HERO_SPRITE_ASSETS };
