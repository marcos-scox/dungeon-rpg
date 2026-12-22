/**
 * Formato do salvamento: versões, identificador de personagem e resumo exibido nas telas.
 */
import { CLASSES } from '../character/classes.js';
import { DEFAULT_RACE, RACES } from '../character/races.js';
import { DUNGEONS } from '../dungeon/dungeons.js';

export const SAVE_FORMAT = 'cronicas-de-umbra-save';

export const SAVE_FORMAT_VERSION = 6;            // 1 = LocalStorage antigo · 2 = IndexedDB · 3 = + atlas do mapa · 4 = raça, id do personagem, vários personagens · 5 = mercado rotativo · 6 = habilidades por raça e classe e Ultimates

export const GAME_VERSION = '1.6.0';

export const MAX_CHARACTERS = 30;

export const CHAR_ID_RE = /^[A-Za-z0-9_-]{3,40}$/;

export function newCharId() { return 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

export const ITEM_ICONS = ['sword', 'sword2', 'axe', 'mace', 'staff', 'wand', 'orb', 'bow', 'bow2', 'crossbow', 'armor', 'helmet', 'boots', 'ring'];

export function locationLabel(w) {
  if (!w || !w.location) return 'Acampamento';
  const L = w.location; if (L.area === 'dungeon' && w.run && DUNGEONS[w.run.dungeon]) return `${DUNGEONS[w.run.dungeon].name} — andar ${w.run.floor}`;
  if (w.run && DUNGEONS[w.run.dungeon]) return `Acampamento (expedição em ${DUNGEONS[w.run.dungeon].name}, andar ${w.run.floor})`;
  return 'Acampamento';
}

export function saveSummary(s) {
  if (!s || !s.character) return null;
  const c = s.character;
  const floors = s.atlas && s.atlas.floors ? Object.keys(s.atlas.floors).length : 0;
  const race = RACES[c.race] ? c.race : DEFAULT_RACE;
  return { id: c.id, name: c.name, race, look: c.look || null, weapon: s.inventory && s.inventory.equip ? s.inventory.equip.weapon || null : undefined, raceName: RACES[race].name, cls: c.cls, clsName: CLASSES[c.cls] ? CLASSES[c.cls].name : c.cls, level: c.level, gold: c.gold,
    savedAt: s.meta ? s.meta.savedAt : 0, createdAt: c.createdAt || (s.meta ? s.meta.createdAt : 0), place: locationLabel(s.world), regions: s.atlasCount != null ? s.atlasCount : floors };
}
