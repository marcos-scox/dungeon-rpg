/**
 * Renderer de personagens 2D usando as quatro poses direcionais da arte de
 * Crônicas de Umbra. Cada folha contém, da esquerda para a direita: frente,
 * perfil esquerdo, costas e perfil direito. As poses são reutilizadas em todos
 * os estados de combate, pois a arte fornecida contém direções, não animações.
 */
import { shadow } from './draw-utils.js';
import { drawHero as drawHeroProcedural } from './hero-sprite-procedural.js';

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
  if (Math.abs(x) > Math.abs(y)) return x < 0 ? 1 : 3;
  return y < 0 ? 2 : 0;
}

function drawSprite(g, entry, o) {
  const image = entry.image;
  if (!entry.ready || !image.naturalWidth) return false;
  const fw = image.naturalWidth / COLS;
  const fh = image.naturalHeight;
  const angle = o.moving ? (o.moveA ?? o.aim) : o.aim;
  const facingLeft = o.moving && Math.cos(angle) < 0;
  // Use the right-facing profile as the canonical side pose and mirror it
  // for left movement. This avoids relying on an inconsistent side crop.
  const frame = facingLeft ? 3 : directionFrame(angle);
  const scale = o.big ? 1.08 : 1;
  const dh = 48 * scale;
  const dw = dh * (fw / fh);
  g.save();
  g.imageSmoothingEnabled = false;
  g.translate(0, 3);
  if (facingLeft) g.scale(-1, 1);
  g.drawImage(image, frame * fw, 0, fw, fh, -dw / 2, -dh + 9, dw, dh);
  g.restore();
  return true;
}

// A raça e a classe escolhem a aparência; os valores de jogo continuam em Player.
export function drawHero(g, cls, o = {}) {
  const entry = getSheet(o.race, cls);
  if (!entry || entry.failed) return drawHeroProcedural(g, cls, o);
  shadow(g, 11, 12);
  if (!drawSprite(g, entry, o)) drawHeroProcedural(g, cls, o);
}

export { GENERATED as HERO_SPRITE_ASSETS };
