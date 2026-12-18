/**
 * SaveManager: salvamento automático por personagem, gravação incremental, cópia de emergência e aviso de várias abas.
 */
import { mixin } from '../core/mixin.js';
import { safeStorage, uid } from '../core/utils.js';
import { CHAR_SECTIONS, CHAR_STORES, GLOBAL_SLOT, IDBBackend, JOURNAL_KEY, LEGACY_BACKUP_KEY, LEGACY_SLOT, LocalBackend, MemoryBackend, SAVE_KEY } from './database.js';
import { loadMethods } from './load-system.js';
import { migrationMethods } from './migration.js';
import { GAME_VERSION, MAX_CHARACTERS, SAVE_FORMAT_VERSION, newCharId, saveSummary } from './save-format.js';
import { sanitizeSettings } from './validation.js';

export const SAVE_MIN_INTERVAL = 4000;            // gravações não urgentes: no máximo 1 a cada 4 s

export const SAVE_DEBOUNCE = 1200;

// ---------------------------------------------------------------- gerenciador de salvamento
export class SaveManager {
  constructor(game) {
    this.g = game; this.backend = null; this.ready = false;
    this.saving = false; this.queued = false; this.timer = null; this.retryTimer = null; this.current = null;
    this.lastWrite = -1e9; this.lastSavedAt = 0; this.writes = 0;
    this.slot = null;                 // personagem ativo (id)
    this.written = {}; this.writtenAtlas = {}; this.writtenGlobal = null; this.lastSlot = null;
    this.roster = [];                 // resumo de todos os personagens deste navegador
    this.meta = null; this.settings = sanitizeSettings(null); this.status = 'idle'; this.error = null;
    this.issues = []; this.notices = []; this.corrupt = null; this.persisted = null; this.migrated = false;
    this.tabId = uid(); this.bc = null; this.otherTabWarned = false;
  }
  get kindLabel() { return { indexeddb: 'IndexedDB (neste navegador)', localstorage: 'LocalStorage (modo de compatibilidade)', memory: 'Memória temporária (não persistente)' }[this.backend ? this.backend.kind : 'memory']; }
  async init() {
    const tries = [() => new IDBBackend(), () => new LocalBackend(), () => new MemoryBackend()];
    for (const make of tries) {
      const b = make();
      try { await b.open(); this.backend = b; break; }
      catch (e) {
        // banco preso por uma aba antiga: não cai para o LocalStorage (evita dividir o progresso em dois lugares)
        if (e && e.blocked) { this.backend = new MemoryBackend(); this.issues.push('O jogo está aberto em outra aba com uma versão anterior. Feche as outras abas e recarregue esta página para carregar seu progresso.'); break; }
      }
    }
    if (this.backend.kind === 'localstorage') this.issues.push('Seu navegador não liberou o IndexedDB; o progresso está sendo salvo no modo de compatibilidade (LocalStorage).');
    if (this.backend.kind === 'memory') this.issues.push('Este navegador bloqueou o armazenamento local. O progresso não será mantido ao fechar a página: use Exportar salvamento.');
    try { if (navigator.storage && navigator.storage.persisted) this.persisted = await navigator.storage.persisted(); } catch (e) { }
    try { await this.loadGlobal(); } catch (e) { }
    try { await this.recoverJournal(); } catch (e) { /* a cópia de emergência é opcional */ }
    try { await this.migratePrincipal(); } catch (e) { this.issues.push('Não foi possível converter o personagem salvo para o novo formato agora (' + (e && e.message || e) + '). Ele foi mantido sem alterações.'); }
    try { await this.migrateLegacy(); } catch (e) { this.legacyPending = true; this.issues.push('Não foi possível migrar o salvamento antigo agora (' + (e && e.message || e) + '). Ele foi mantido e a migração será tentada de novo.'); }
    try { await this.refreshRoster(); } catch (e) { this.issues.push('Não foi possível listar os personagens (' + (e && e.message || e) + ').'); }
    const pick = this.roster.find(r => r.id === this.lastSlot && !r.corrupt) || this.roster.find(r => !r.corrupt);
    if (pick) { try { await this.loadSlot(pick.id); } catch (e) { this.issues.push('Não foi possível ler o salvamento (' + (e && e.message || e) + ').'); } }
    this.setupChannel();
    this.ready = true;
  }
  // novo personagem: um slot novo e vazio; os demais personagens não são tocados
  startNewCharacter(id) { this.cancel(); this.clearJournal(); this.slot = id; this.written = {}; this.writtenAtlas = {}; this.meta = null; this.lastSavedAt = 0; this.corrupt = null; this.lastSlot = id; }
  // andares do atlas alterados que ainda não foram gravados
  pendingAtlas() {
    const puts = {}, json = {};
    if (!this.charReady()) return { puts, json };
    const ch = this.g.atlasChanges();
    for (const k in ch) { const j = JSON.stringify(ch[k]); if (j !== this.writtenAtlas[k]) { json[k] = j; puts[k] = JSON.parse(j); } }
    return { puts, json };
  }
  // só grava seções do personagem se o herói em memória for o do slot ativo (nunca mistura personagens)
  charReady() { const p = this.g.player; return !!(p && this.slot && p.id === this.slot); }
  // O IndexedDB é assíncrono: se a aba for fechada no meio de uma gravação, ela pode ser descartada.
  // Ao ocultar/fechar a página guardamos também uma cópia síncrona; ela só é usada se for mais nova que o banco.
  emergencySave() {
    if (!this.ready || !this.charReady() || !this.backend || this.backend.kind !== 'indexeddb') return;
    const ls = safeStorage(); if (!ls) return;
    const snap = {}; let changed = false;
    for (const s of CHAR_SECTIONS) { const j = JSON.stringify(this.g.buildSection(s)); if (j !== this.written[s]) changed = true; snap[s] = JSON.parse(j); }
    const pa = this.pendingAtlas();
    if (Object.keys(pa.puts).length) changed = true;
    if (!changed) return;
    snap.atlas = { floors: pa.puts }; snap.slot = this.slot;
    const prev = this.meta || {}, now = Date.now();
    snap.meta = { formatVersion: SAVE_FORMAT_VERSION, gameVersion: GAME_VERSION, slot: this.slot, createdAt: prev.createdAt || now, savedAt: now, saveCount: (prev.saveCount || 0) + 1 };
    if (prev.migratedFrom) { snap.meta.migratedFrom = prev.migratedFrom; snap.meta.migratedAt = prev.migratedAt; }
    try { ls.setItem(JOURNAL_KEY, JSON.stringify(snap)); this.journalAt = now; } catch (e) { }
  }
  clearJournal() { this.journalAt = 0; const ls = safeStorage(); if (ls) ls.removeItem(JOURNAL_KEY); }
  cancel() { if (this.timer) { clearTimeout(this.timer); this.timer = null; } if (this.retryTimer) { clearTimeout(this.retryTimer); this.retryTimer = null; } this.queued = false; this.queuedUrgent = false; }
  // pede um salvamento: os não urgentes são agrupados (debounce) e limitados por intervalo mínimo
  request(reason, urgent) {
    if (!this.ready) return Promise.resolve(false);
    this.reason = reason || 'auto';
    if (urgent) {
      const writesBefore = this.writes;
      return (async () => {
        await this.flush(true);
        await this.waitIdle();
        return this.writes > writesBefore && !this.error;
      })();
    }
    if (this.timer || this.saving) { if (this.saving) this.queued = true; return; }
    const wait = Math.max(SAVE_DEBOUNCE, SAVE_MIN_INTERVAL - (performance.now() - this.lastWrite));
    this.timer = setTimeout(() => { this.timer = null; this.flush(false); }, wait);
  }
  // grava apenas as seções que mudaram desde a última gravação, em uma única transação, no slot do personagem ativo
  flush(urgent) {
    if (!this.ready) return Promise.resolve(false);
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (this.saving) { this.queued = true; if (urgent !== false) this.queuedUrgent = true; return this.current; }
    const g = this.g, slot = this.slot, charOk = this.charReady(), changes = {};
    if (charOk) for (const s of CHAR_SECTIONS) { const j = JSON.stringify(g.buildSection(s)); if (j !== this.written[s]) changes[s] = j; }
    const gd = this.globalData(), gj = JSON.stringify(gd), globalChanged = gj !== this.writtenGlobal;
    const pa = this.pendingAtlas(), atlasKeys = Object.keys(pa.puts);
    if (charOk) g.atlasDirty.clear();
    if (!Object.keys(changes).length && !atlasKeys.length && !globalChanged) return Promise.resolve(false);
    const map = {}; for (const s in changes) map[s] = JSON.parse(changes[s]);
    const now = Date.now();
    let meta = null;
    if (charOk && (Object.keys(changes).length || atlasKeys.length)) {
      const prev = this.meta || {};
      meta = { formatVersion: SAVE_FORMAT_VERSION, gameVersion: GAME_VERSION, slot, createdAt: prev.createdAt || now, savedAt: now, saveCount: (prev.saveCount || 0) + 1 };
      if (prev.migratedFrom) { meta.migratedFrom = prev.migratedFrom; meta.migratedAt = prev.migratedAt; }
      if (prev.importedAt) meta.importedAt = prev.importedAt;
      map.meta = meta;
      if (!this.written.character) for (const s of CHAR_SECTIONS) if (!map[s]) { const j = JSON.stringify(g.buildSection(s)); changes[s] = j; map[s] = JSON.parse(j); } // primeira gravação: completa
    }
    this.saving = true; this.setStatus('saving');
    this.current = this.backend.write(slot || GLOBAL_SLOT, slot ? map : {}, slot ? pa.puts : null, false, globalChanged ? gd : undefined).then(() => {
      if (globalChanged) { this.writtenGlobal = gj; this.settings = sanitizeSettings(gd); }
      if (this.slot === slot) {   // o jogador pode ter trocado de personagem durante a gravação
        for (const s in changes) this.written[s] = changes[s];
        for (const k of atlasKeys) this.writtenAtlas[k] = pa.json[k];
        if (meta) { this.meta = meta; this.lastSavedAt = now; if (this.journalAt && now >= this.journalAt) this.clearJournal(); }
      }
      if (meta) { const r = this.roster.find(x => x.id === slot); const sum = saveSummary({ meta, character: map.character ? map.character : JSON.parse(this.written.character || 'null'), world: map.world || JSON.parse(this.written.world || 'null'), atlasCount: Object.keys(this.writtenAtlas).filter(k => k !== 'survival:world').length }); if (sum) { sum.id = slot; if (r) Object.assign(r, sum); else this.roster.unshift(sum); } }
      this.lastWrite = performance.now(); this.writes++; this.error = null;
      this.setStatus('saved'); this.post('saved');
      return true;
    }).catch(e => {
      this.error = e; this.setStatus('error');
      if (charOk) for (const k of atlasKeys) g.atlasDirty.add(k);   // tenta de novo na próxima gravação
      if (!this.retryTimer) this.retryTimer = setTimeout(() => { this.retryTimer = null; this.flush(); }, 8000);
      return false;
    }).finally(() => {
      this.saving = false;
      if (this.queuedUrgent) { this.queuedUrgent = false; this.queued = false; this.flush(true); }
      else if (this.queued) { this.queued = false; this.request(this.reason); }
    });
    return this.current;
  }
  async waitIdle() { while (this.saving && this.current) { try { await this.current; } catch (e) { } } }
  // importa um personagem. mode 'replace' substitui o personagem de mesmo id; 'new' cria um personagem novo (id novo se já existir)
  async importSnapshot(data, mode) {
    this.cancel(); await this.waitIdle();
    this.clearJournal();
    let id = data.character.id;
    if (mode !== 'replace' && this.roster.some(r => r.id === id)) { id = newCharId(); data.character.id = id; }
    if (this.roster.filter(r => r.id !== id).length >= MAX_CHARACTERS) throw new Error(`limite de ${MAX_CHARACTERS} personagens atingido`);
    data.meta.slot = id; data.meta.importedAt = Date.now(); data.meta.savedAt = Date.now();
    const map = {}; for (const s of CHAR_STORES) map[s] = data[s];
    await this.backend.replace(id, map, (data.atlas && data.atlas.floors) || {});
    await this.refreshRoster();
    await this.loadSlot(id);
    if (!this.hasSave()) throw new Error('falha ao confirmar a importação');
    this.post('changed');
    return id;
  }
  async deleteCharacter(slot) {
    this.cancel(); await this.waitIdle();
    await this.backend.remove(slot);
    if (slot === LEGACY_SLOT) { const ls = safeStorage(); if (ls) { ls.removeItem(SAVE_KEY); ls.removeItem(LEGACY_BACKUP_KEY); } }
    if (this.slot === slot) { this.clearJournal(); this.unload(); }
    await this.refreshRoster();
    if (this.lastSlot === slot) { const next = this.roster.find(r => !r.corrupt); this.lastSlot = next ? next.id : null; try { await this.writeGlobal(); } catch (e) { } }
    this.corrupt = null;
    if (!this.slot && this.lastSlot) { try { await this.loadSlot(this.lastSlot); } catch (e) { } }   // "Continuar" passa a ser o próximo personagem
    this.post('changed');
  }
  deleteProgress() { return this.slot ? this.deleteCharacter(this.slot) : Promise.resolve(); }
  setStatus(s) { this.status = s; if (this.g.ui) this.g.ui.saveIndicator(s); }
  setupChannel() {
    try {
      this.bc = new BroadcastChannel('cronicas-de-umbra');
      this.bc.onmessage = e => {
        const m = e.data || {}; if (m.tab === this.tabId) return;
        const g = this.g;
        if (g.player && (g.state === 'play' || g.state === 'camp' || g.state === 'dead')) {
          if (m.slot === this.slot && !this.otherTabWarned) { this.otherTabWarned = true; g.toast('Este personagem também está aberto em outra aba. Use só uma para não sobrescrever o progresso.', 'warn'); }
        } else if (m.type === 'changed' || m.type === 'saved') this.loadCurrent().then(() => { if (g.state === 'menu') g.ui.refreshMenu(); }).catch(() => { });
      };
    } catch (e) { this.bc = null; }
  }
  post(type) { try { if (this.bc) this.bc.postMessage({ type, tab: this.tabId, slot: this.slot, at: Date.now() }); } catch (e) { } }
  async requestPersistence() {
    try { if (navigator.storage && navigator.storage.persist && !this.persisted) this.persisted = await navigator.storage.persist(); } catch (e) { }
  }
}

// cada sistema acrescenta seus métodos à classe (ver docs/DEVELOPMENT.md)
mixin(SaveManager, loadMethods, migrationMethods);
