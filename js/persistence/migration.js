/**
 * Migrações de saves antigos (LocalStorage 1.0, personagem único 1.1/1.2) e recuperação da cópia de emergência.
 */
import { CLASSES } from '../character/classes.js';
import { RACES } from '../character/races.js';
import { defaultProgress, defaultStats } from '../core/game-state.js';
import { safeParse, safeStorage } from '../core/utils.js';
import { CHAR_STORES, GLOBAL_SLOT, JOURNAL_KEY, LEGACY_BACKUP_KEY, LEGACY_SLOT, SAVE_KEY, SETTINGS_KEY } from './database.js';
import { GAME_VERSION, SAVE_FORMAT_VERSION } from './save-format.js';
import { sanitizeSettings, validateSnapshot } from './validation.js';

// salvamento antigo (LocalStorage v1) → formato 2
export function convertV1(v) {
  if (!v || typeof v !== 'object') return null;
  const now = Date.now(), at = typeof v.savedAt === 'number' ? v.savedAt : now;
  const pr = v.progress && typeof v.progress === 'object' ? v.progress : defaultProgress();
  return {
    meta: { formatVersion: SAVE_FORMAT_VERSION, gameVersion: GAME_VERSION, createdAt: at, savedAt: at, saveCount: 0, migratedFrom: 'LocalStorage (formato 1)', migratedAt: now },
    character: { name: v.name, cls: v.cls, level: v.level, xp: v.xp, hp: v.hp, mp: v.mp, base: v.base, points: v.points, gold: v.gold, skills: { ids: CLASSES[v.cls] ? CLASSES[v.cls].skills.slice() : [], cooldowns: [0, 0, 0, 0] }, buffs: { fury: 0 } },
    inventory: { bag: v.bag, equip: v.equip },
    progress: { unlocked: pr.unlocked, bosses: pr.bosses, endlessBest: pr.endlessBest || 0, victory: !!pr.victory, quests: {}, stats: v.stats || defaultStats(), shop: v.shop || null },
    world: { run: v.run || null, location: { area: v.run ? 'dungeon' : 'camp' }, exploration: null },
    achievements: { unlocked: [] },
    settings: { sfx: true, music: true },
    atlas: { floors: {} },
  };
}

// métodos de SaveManager definidos neste módulo (instalados na classe com mixin())
export const migrationMethods = {
  // ---------------- migração do personagem único (slot 'principal', versões 1.1 e 1.2) para um slot com id próprio
  async migratePrincipal() {
    const raw = await this.backend.read(LEGACY_SLOT, CHAR_STORES);
    if (!raw.meta && !raw.character) return;
    raw.atlas = { floors: await this.backend.readAtlas(LEGACY_SLOT) };
    const res = validateSnapshot(raw, { lenientAtlas: true });
    if (!res.ok) return;   // danificado: fica no slot antigo e aparece na lista como salvamento danificado (nunca é apagado sozinho)
    const d = res.data, id = d.character.id;
    d.meta.slot = id; d.meta.migratedFrom = d.meta.migratedFrom || 'personagem único (versão 1.2)'; d.meta.migratedAt = d.meta.migratedAt || Date.now();
    const map = {}; for (const s of CHAR_STORES) map[s] = d[s];
    await this.backend.replace(id, map, d.atlas.floors, LEGACY_SLOT);   // copia e apaga o slot antigo na mesma transação
    const check = await this.backend.read(id, ['character']);
    if (!check.character || check.character.name !== d.character.name) throw new Error('a verificação da cópia falhou');
    if (!this.lastSlot || this.lastSlot === LEGACY_SLOT) { this.lastSlot = id; await this.writeGlobal(); }
    this.migrated = true;
    if (res.warnings.some(w => w.startsWith('Personagem sem raça'))) this.notices.push(`${d.character.name} foi convertido para o novo sistema de personagens com a raça ${RACES[d.character.race].name}. Classe, nível, itens e mapa foram mantidos.`);
  },
  // migra 'umbra_save_v1' (LocalStorage) para um novo personagem no IndexedDB, verificando a gravação antes de apagar o original
  async migrateLegacy() {
    const ls = safeStorage(); if (!ls) return;
    const rawSave = ls.getItem(SAVE_KEY), rawSet = ls.getItem(SETTINGS_KEY);
    if (rawSave == null && rawSet == null) return;
    if (rawSet != null) {
      if (this.writtenGlobal == null) { this.settings = sanitizeSettings(safeParse(rawSet)); this.g.applySettings && this.g.applySettings(this.settings); const d = Object.assign({}, this.settings, { lastSlot: this.lastSlot }); await this.backend.write(GLOBAL_SLOT, {}, null, false, d); this.writtenGlobal = JSON.stringify(d); }
      ls.removeItem(SETTINGS_KEY);
    }
    if (rawSave == null) return;
    const v1 = safeParse(rawSave);
    const res = v1 && v1.cls ? validateSnapshot(convertV1(v1)) : { ok: false, errors: ['JSON ilegível'] };
    if (!res.ok) { this.legacyPending = true; this.issues.push('Encontramos um salvamento antigo danificado que não pôde ser migrado. Ele foi preservado sem alterações.'); return; }
    const legacyAt = typeof v1.savedAt === 'number' ? v1.savedAt : 0;
    // já migrado antes (a cópia foi gravada mas o original não foi arquivado): não duplica o personagem
    const all = await this.backend.readAll(['meta', 'character']);
    for (const sl in all) { const a = all[sl]; if (a.meta && a.character && a.character.name === v1.name && a.meta.migratedFrom === 'LocalStorage (formato 1)' && (a.meta.createdAt === legacyAt || (a.meta.savedAt || 0) >= legacyAt)) { this.archiveLegacy(ls, rawSave); return; } }
    const data = res.data, id = data.character.id;
    const map = {}; for (const s of CHAR_STORES) map[s] = data[s];
    await this.backend.replace(id, map, {});
    const check = await this.backend.read(id, ['meta', 'character', 'inventory']);
    if (!check.meta || !check.character || check.character.name !== data.character.name || check.character.level !== data.character.level || (check.inventory.bag || []).length !== data.inventory.bag.length)
      throw new Error('a verificação da cópia falhou');
    this.archiveLegacy(ls, rawSave);
    if (!this.lastSlot) { this.lastSlot = id; await this.writeGlobal(); }   // não tira o "Continuar" de quem já tem um personagem
    this.migrated = true;
    this.notices.push('Seu progresso foi migrado para o novo sistema de salvamento (IndexedDB).');
  },
  archiveLegacy(ls, raw) {
    try { ls.setItem(LEGACY_BACKUP_KEY, raw); ls.removeItem(SAVE_KEY); } catch (e) { /* sem espaço para a cópia: mantém o original */ }
  },
  async recoverJournal() {
    const ls = safeStorage(); if (!ls) return;
    const raw = ls.getItem(JOURNAL_KEY); if (raw == null) return;
    const j = safeParse(raw), slot = j && typeof j.slot === 'string' ? j.slot : LEGACY_SLOT;
    const res = validateSnapshot(j, { lenientAtlas: true, slot });
    if (res.ok && this.backend.kind === 'indexeddb') {
      const cur = await this.backend.read(slot, ['meta']);
      if (res.data.meta.savedAt > (cur.meta ? cur.meta.savedAt || 0 : 0)) {
        // grava por cima (put): os andares do atlas que não estão na cópia de emergência continuam intactos
        const map = {}; for (const st of CHAR_STORES) map[st] = res.data[st];
        if (slot === LEGACY_SLOT) {   // o slot antigo é convertido logo em seguida (migratePrincipal), com o aviso de raça atribuída
          map.character = Object.assign({}, map.character); delete map.character.id;
          if (!j.character || j.character.race == null) delete map.character.race;
        }
        await this.backend.write(slot, map, res.data.atlas.floors, !!(j && j.atlasReset));
      }
    }
    ls.removeItem(JOURNAL_KEY);
  },
};
