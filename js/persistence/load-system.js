/**
 * Carregamento: configurações globais, lista de personagens, personagem ativo e leitura de snapshots.
 */
import { CLASSES } from '../character/classes.js';
import { RACES } from '../character/races.js';
import { CHAR_SECTIONS, CHAR_STORES, GLOBAL_SLOT, LEGACY_SLOT } from './database.js';
import { saveSummary } from './save-format.js';
import { sanitizeSettings, validateSnapshot } from './validation.js';

// métodos de SaveManager definidos neste módulo (instalados na classe com mixin())
export const loadMethods = {
  // ---------------- configurações globais (som) e último personagem jogado
  async loadGlobal() {
    const r = await this.backend.read(GLOBAL_SLOT, ['settings']);
    let gl = r.settings;
    if (!gl) {   // versões anteriores guardavam as configurações junto do personagem único
      const old = await this.backend.read(LEGACY_SLOT, ['settings']);
      if (old.settings) gl = old.settings;
    }
    this.settings = sanitizeSettings(gl);
    this.lastSlot = gl && typeof gl.lastSlot === 'string' ? gl.lastSlot : null;
    this.writtenGlobal = r.settings ? JSON.stringify(Object.assign({}, this.settings, { lastSlot: this.lastSlot })) : null;
  },
  globalData() { return Object.assign({}, sanitizeSettings(this.g.player || this.g.sound ? this.g.buildSection('settings') : this.settings), { lastSlot: this.lastSlot }); },
  async writeGlobal() { const d = this.globalData(), j = JSON.stringify(d); if (j === this.writtenGlobal) return; await this.backend.write(GLOBAL_SLOT, {}, null, false, d); this.writtenGlobal = j; this.settings = sanitizeSettings(d); },
  // ---------------- lista de personagens
  async refreshRoster() {
    const all = await this.backend.readAll(['meta', 'character', 'world', 'inventory']);
    let counts = {}; try { counts = await this.backend.atlasCounts(); } catch (e) { }
    const list = [];
    for (const sl in all) {
      const a = all[sl]; if (!a.meta && !a.character) continue;
      const c = a.character;
      const okC = c && typeof c === 'object' && typeof c.name === 'string' && CLASSES[c.cls] && (c.race == null || RACES[c.race]);
      if (!okC) { list.push({ id: sl, corrupt: true, name: c && typeof c.name === 'string' ? c.name.slice(0, 24) : 'Desconhecido', savedAt: a.meta && a.meta.savedAt || 0 }); continue; }
      const sum = saveSummary({ meta: a.meta, character: Object.assign({}, c, { id: sl }), world: a.world, inventory: a.inventory, atlasCount: counts[sl] || 0 });
      list.push(sum);
    }
    list.sort((x, y) => (y.savedAt || 0) - (x.savedAt || 0));
    this.roster = list;
    return list;
  },
  // ---------------- personagem ativo
  async loadSlot(slot) {
    const raw = await this.backend.read(slot, CHAR_STORES);
    if (!raw.meta && !raw.character) throw new Error('personagem não encontrado');
    raw.atlas = { floors: await this.backend.readAtlas(slot) };
    const res = validateSnapshot(raw, { lenientAtlas: true, slot });
    if (!res.ok) { this.corrupt = res.errors; throw new Error('salvamento danificado: ' + res.errors[0]); }
    this.cancel();
    this.slot = slot; this.corrupt = null;
    this.meta = res.data.meta; this.lastSavedAt = this.meta.savedAt;
    this.written = {}; this.writtenAtlas = {};
    for (const s of CHAR_SECTIONS) this.written[s] = JSON.stringify(res.data[s]);
    for (const k in res.data.atlas.floors) this.writtenAtlas[k] = JSON.stringify(res.data.atlas.floors[k]);
    // dados completados na validação (semente do mundo, raça, id) são gravados na próxima gravação
    if (!raw.world || raw.world.worldSeed == null) delete this.written.world;
    if (!raw.character || raw.character.race == null || raw.character.id !== slot) delete this.written.character;
    if (this.lastSlot !== slot) { this.lastSlot = slot; try { await this.writeGlobal(); } catch (e) { } }
    return res;
  },
  async loadCurrent() { await this.refreshRoster(); if (this.slot && this.roster.some(r => r.id === this.slot && !r.corrupt)) await this.loadSlot(this.slot); else this.unload(); },
  unload() { this.cancel(); this.slot = null; this.meta = null; this.written = {}; this.writtenAtlas = {}; this.lastSavedAt = 0; },
  // snapshot validado de qualquer personagem (sem ativá-lo) — usado para exportar a partir da lista
  async readSnapshot(slot) {
    if (slot === this.slot && this.hasSave()) return this.getSnapshot();
    const raw = await this.backend.read(slot, CHAR_STORES); raw.atlas = { floors: await this.backend.readAtlas(slot) };
    const res = validateSnapshot(raw, { lenientAtlas: true, slot });
    if (!res.ok) throw new Error(res.errors[0]);
    res.data.settings = sanitizeSettings(this.settings);
    return res.data;
  },
  hasSave() { return !!(this.slot && this.meta && this.written.character); },
  hasCharacters() { return this.roster.some(r => !r.corrupt) || this.hasSave(); },
  getSnapshot() {
    if (!this.hasSave()) return null;
    const s = { meta: JSON.parse(JSON.stringify(this.meta)) };
    for (const k of CHAR_SECTIONS) s[k] = this.written[k] ? JSON.parse(this.written[k]) : null;
    s.settings = sanitizeSettings(this.settings);
    s.atlas = { floors: {} }; for (const k in this.writtenAtlas) s.atlas.floors[k] = JSON.parse(this.writtenAtlas[k]);
    return s;
  },
  summary() { return saveSummary(this.getSnapshot()); },
};
