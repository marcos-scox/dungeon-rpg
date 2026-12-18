/**
 * Camadas de armazenamento: IndexedDB (principal), LocalStorage (compatibilidade) e memória; chaves e stores.
 */
import { safeParse, safeStorage } from '../core/utils.js';

export const SAVE_KEY = 'umbra_save_v1';

export const SETTINGS_KEY = 'umbra_settings_v1';

export const DB_NAME = 'cronicas-de-umbra';      // nome único: no github.io vários sites dividem a mesma origem

export const DB_VERSION = 2;                     // versão 2 adiciona o store 'atlas' (descobertas do mapa)

// Cada personagem é um "slot" identificado pelo seu id único: os registros de todos os stores usam esse id como chave,
// então os dados de personagens diferentes nunca se misturam. O slot 'principal' é o personagem único das versões anteriores.
export const LEGACY_SLOT = 'principal';

export const GLOBAL_SLOT = '__global__';          // configurações de som e último personagem jogado (store 'settings')

export const CHAR_SECTIONS = ['character', 'inventory', 'progress', 'world', 'achievements'];

export const SAVE_SECTIONS = CHAR_SECTIONS;

export const CHAR_STORES = ['meta'].concat(CHAR_SECTIONS);

export const DB_STORES = CHAR_STORES.concat(['settings']);

export const ATLAS_STORE = 'atlas';               // um registro por andar visitado: layout original + descobertas (id = slot|andar)

export const LEGACY_BACKUP_KEY = 'umbra_save_v1_backup';

export const LS_V2_PREFIX = 'umbra_v2_';

export const JOURNAL_KEY = 'umbra_v2_journal';   // cópia de emergência síncrona usada só ao fechar/ocultar a página

// ---------------------------------------------------------------- camadas de armazenamento
// Todas as operações recebem o slot (id do personagem). O atlas usa chaves "slot|andar".
export const atlasRange = slot => IDBKeyRange.bound(slot + '|', slot + '|￿');

export class IDBBackend {
  constructor() { this.kind = 'indexeddb'; this.db = null; }
  open() {
    return new Promise((res, rej) => {
      let rq;
      try { if (!window.indexedDB) throw new Error('IndexedDB indisponível'); rq = window.indexedDB.open(DB_NAME, DB_VERSION); } catch (e) { rej(e); return; }
      let blocked = false;
      const t = setTimeout(() => { const e = new Error(blocked ? 'IndexedDB bloqueado por outra aba' : 'Tempo esgotado ao abrir o IndexedDB'); e.blocked = blocked; rej(e); }, 6000);
      // atualização do banco (versão 1 → 2): só cria o que falta, os dados existentes são mantidos
      rq.onupgradeneeded = () => { const db = rq.result; for (const s of DB_STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'slot' }); if (!db.objectStoreNames.contains(ATLAS_STORE)) db.createObjectStore(ATLAS_STORE, { keyPath: 'id' }); };
      rq.onsuccess = () => { clearTimeout(t); this.db = rq.result; this.db.onversionchange = () => { try { this.db.close(); } catch (e) { } }; res(); };
      rq.onerror = () => { clearTimeout(t); rej(rq.error || new Error('Falha ao abrir o IndexedDB')); };
      rq.onblocked = () => { blocked = true; };   // outra aba com versão antiga: ela fecha a conexão e a atualização segue
    });
  }
  tx(stores, mode, fn) {
    return new Promise((res, rej) => {
      let t; try { t = this.db.transaction(stores, mode); } catch (e) { rej(e); return; }
      const out = fn(t);
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error || new Error('Falha na transação')); t.onabort = () => rej(t.error || new Error('Transação abortada'));
    });
  }
  read(slot, stores) { return this.tx(stores, 'readonly', t => { const out = {}; for (const s of stores) { const r = t.objectStore(s).get(slot); r.onsuccess = () => { out[s] = r.result ? r.result.data : undefined; }; } return out; }); }
  // lê os registros de todos os slots (lista de personagens)
  readAll(stores) { return this.tx(stores, 'readonly', t => { const out = {}; for (const s of stores) { const r = t.objectStore(s).getAll(); r.onsuccess = () => { for (const rec of r.result || []) { if (!rec || typeof rec.slot !== 'string' || rec.slot === GLOBAL_SLOT) continue; (out[rec.slot] = out[rec.slot] || {})[s] = rec.data; } }; } return out; }); }
  readAtlas(slot) { return this.tx([ATLAS_STORE], 'readonly', t => { const out = {}; const r = t.objectStore(ATLAS_STORE).getAll(atlasRange(slot)); r.onsuccess = () => { for (const rec of r.result || []) if (rec && rec.slot === slot && typeof rec.key === 'string') out[rec.key] = rec.data; }; return out; }); }
  atlasCounts() { return this.tx([ATLAS_STORE], 'readonly', t => { const out = {}; const r = t.objectStore(ATLAS_STORE).getAllKeys(); r.onsuccess = () => { for (const k of r.result || []) { const id = String(k), sep = id.indexOf('|'), sl = sep < 0 ? id : id.slice(0, sep); if (id.slice(sep + 1) === 'survival:world') continue; out[sl] = (out[sl] || 0) + 1; } }; return out; }); }
  // grava seções do personagem, andares do atlas e (opcionalmente) as configurações globais em uma única transação
  write(slot, map, atlas, clearAtlas, global) {
    const names = Object.keys(map), ak = atlas ? Object.keys(atlas) : [], useA = ak.length > 0 || !!clearAtlas;
    const stores = names.slice(); if (useA) stores.push(ATLAS_STORE); if (global !== undefined && !stores.includes('settings')) stores.push('settings');
    if (!stores.length) return Promise.resolve();
    return this.tx(stores, 'readwrite', t => {
      for (const n of names) t.objectStore(n).put({ slot, data: map[n] });
      if (useA) { const st = t.objectStore(ATLAS_STORE); if (clearAtlas) st.delete(atlasRange(slot)); for (const k of ak) st.put({ id: slot + '|' + k, slot, key: k, data: atlas[k] }); }
      if (global !== undefined) t.objectStore('settings').put({ slot: GLOBAL_SLOT, data: global });
    });
  }
  // substitui tudo de um slot (importação/migração); dropSlot apaga um slot de origem na mesma transação (mover)
  replace(slot, map, atlas, dropSlot) {
    return this.tx(DB_STORES.concat([ATLAS_STORE]), 'readwrite', t => {
      for (const s of CHAR_STORES) { const st = t.objectStore(s); st.delete(slot); if (dropSlot) st.delete(dropSlot); if (map[s] !== undefined) st.put({ slot, data: map[s] }); }
      if (dropSlot) t.objectStore('settings').delete(dropSlot);
      const at = t.objectStore(ATLAS_STORE); at.delete(atlasRange(slot)); if (dropSlot) at.delete(atlasRange(dropSlot));
      for (const k in atlas || {}) at.put({ id: slot + '|' + k, slot, key: k, data: atlas[k] });
    });
  }
  remove(slot) { return this.tx(DB_STORES.concat([ATLAS_STORE]), 'readwrite', t => { for (const s of DB_STORES) t.objectStore(s).delete(slot); t.objectStore(ATLAS_STORE).delete(atlasRange(slot)); }); }
}

// usado apenas se o navegador não oferecer IndexedDB (ex.: alguns modos privativos antigos)
export class LocalBackend {
  constructor() { this.kind = 'localstorage'; this.ls = safeStorage(); }
  open() { if (!this.ls) return Promise.reject(new Error('Armazenamento local indisponível')); return Promise.resolve(); }
  key(slot, store) { return slot === LEGACY_SLOT ? LS_V2_PREFIX + store : 'umbra_v3|' + slot + '|' + store; }
  get(k) { const v = safeParse(this.ls.getItem(k)); return v == null ? undefined : v; }
  slots() {
    const out = new Set();
    for (let i = 0; i < this.ls.length; i++) { const k = this.ls.key(i); const m = /^umbra_v3\|([^|]+)\|meta$/.exec(k || ''); if (m && m[1] !== GLOBAL_SLOT) out.add(m[1]); if (k === LS_V2_PREFIX + 'meta' || k === LS_V2_PREFIX + 'character') out.add(LEGACY_SLOT); }
    return [...out];
  }
  read(slot, stores) { const out = {}; for (const s of stores) out[s] = this.get(this.key(slot, s)); return Promise.resolve(out); }
  readAll(stores) { const out = {}; for (const sl of this.slots()) { out[sl] = {}; for (const s of stores) out[sl][s] = this.get(this.key(sl, s)); } return Promise.resolve(out); }
  readAtlas(slot) { const v = this.get(this.key(slot, ATLAS_STORE)); return Promise.resolve(v && typeof v === 'object' ? v : {}); }
  atlasCounts() { const out = {}; for (const sl of this.slots()) { const v = this.get(this.key(sl, ATLAS_STORE)); out[sl] = v && typeof v === 'object' ? Object.keys(v).filter(k => k !== 'survival:world').length : 0; } return Promise.resolve(out); }
  write(slot, map, atlas, clearAtlas, global) {
    try {
      for (const n in map) this.ls.setItem(this.key(slot, n), JSON.stringify(map[n]));
      if (clearAtlas || (atlas && Object.keys(atlas).length)) { const cur = clearAtlas ? {} : (this.get(this.key(slot, ATLAS_STORE)) || {}); Object.assign(cur, atlas || {}); this.ls.setItem(this.key(slot, ATLAS_STORE), JSON.stringify(cur)); }
      if (global !== undefined) this.ls.setItem(this.key(GLOBAL_SLOT, 'settings'), JSON.stringify(global));
      return Promise.resolve();
    } catch (e) { return Promise.reject(e); }
  }
  replace(slot, map, atlas, dropSlot) {
    try {
      for (const s of CHAR_STORES) { this.ls.removeItem(this.key(slot, s)); if (map[s] !== undefined) this.ls.setItem(this.key(slot, s), JSON.stringify(map[s])); }
      this.ls.setItem(this.key(slot, ATLAS_STORE), JSON.stringify(atlas || {}));
      if (dropSlot) this.remove(dropSlot);
      return Promise.resolve();
    } catch (e) { return Promise.reject(e); }
  }
  remove(slot) { for (const s of DB_STORES.concat([ATLAS_STORE])) this.ls.removeItem(this.key(slot, s)); return Promise.resolve(); }
}

export class MemoryBackend {
  constructor() { this.kind = 'memory'; this.m = {}; this.a = {}; }
  open() { return Promise.resolve(); }
  slot(sl) { return this.m[sl] || (this.m[sl] = {}); }
  read(slot, stores) { const o = {}, m = this.m[slot] || {}; for (const s of stores) o[s] = m[s] === undefined ? undefined : JSON.parse(m[s]); return Promise.resolve(o); }
  readAll(stores) { const o = {}; for (const sl in this.m) { if (sl === GLOBAL_SLOT) continue; o[sl] = {}; for (const s of stores) o[sl][s] = this.m[sl][s] === undefined ? undefined : JSON.parse(this.m[sl][s]); } return Promise.resolve(o); }
  readAtlas(slot) { const o = {}, a = this.a[slot] || {}; for (const k in a) o[k] = JSON.parse(a[k]); return Promise.resolve(o); }
  atlasCounts() { const o = {}; for (const sl in this.a) o[sl] = Object.keys(this.a[sl]).filter(k => k !== 'survival:world').length; return Promise.resolve(o); }
  write(slot, map, atlas, clearAtlas, global) {
    const m = this.slot(slot); for (const n in map) m[n] = JSON.stringify(map[n]);
    if (clearAtlas) this.a[slot] = {}; const a = this.a[slot] = this.a[slot] || {}; for (const k in atlas || {}) a[k] = JSON.stringify(atlas[k]);
    if (global !== undefined) this.slot(GLOBAL_SLOT).settings = JSON.stringify(global);
    return Promise.resolve();
  }
  replace(slot, map, atlas, dropSlot) { if (dropSlot) this.remove(dropSlot); delete this.m[slot]; this.a[slot] = {}; return this.write(slot, map, atlas); }
  remove(slot) { delete this.m[slot]; delete this.a[slot]; return Promise.resolve(); }
}
