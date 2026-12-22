/**
 * Validação de todo dado carregado ou importado: personagem, itens, mundo, atlas e mercado.
 */
import { ATTR_INFO, MAX_LEVEL } from '../character/attributes.js';
import { CLASSES } from '../character/classes.js';
import { DEFAULT_RACE, RACES } from '../character/races.js';
import { BOSSES } from '../combat/bosses.js';
import { ENEMIES } from '../combat/enemies.js';
import { unpackBits, unpackNibbles } from '../core/encoding.js';
import { defaultStats, newWorldSeed } from '../core/game-state.js';
import { clamp, uid } from '../core/utils.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { LAYOUT_VERSION, TILE, TS } from '../dungeon/tiles.js';
import { MARKET_CONFIG } from '../economy/economy.js';
import { CONSUMABLE, SLOTS, SLOT_NAME, STAT } from '../inventory/items.js';
import { GLOBAL_SLOT, LEGACY_SLOT } from './database.js';
import { SKILL_LEVELS, comboSkillIds } from '../skills/combo-skills.js';
import { FRAGMENTS_NEEDED, ULTIMATES, defaultUltimateProgress } from '../skills/ultimates.js';
import { CHAR_ID_RE, GAME_VERSION, ITEM_ICONS, SAVE_FORMAT_VERSION, newCharId } from './save-format.js';
import { normalizeLook } from '../render/hero-colors.js';
import { ACH_BY_ID, QUEST_BY_ID } from '../progression/achievements.js';

// ---------------------------------------------------------------- validação (usada no carregamento, na migração e na importação)
export function validAtlasEntry(key, e, err) {
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), isInt = Number.isInteger;
  const m = /^(\d{1,2}):(\d{1,7})$/.exec(key);
  if (!m) { err(`Atlas: identificador de andar "${String(key).slice(0, 20)}" inválido`); return null; }
  const di = +m[1], f = +m[2], def = DUNGEONS[di];
  const where = def ? `${def.name}, andar ${f}` : `andar ${key}`;
  const bad = msg => { err(`Atlas (${where}): ${msg}`); return null; };
  if (!def || f < 1 || (!def.endless && f > def.floors)) return bad('masmorra ou andar inexistente');
  if (!isObj(e) || e.dungeon !== di || e.floor !== f || !isObj(e.layout) || !isObj(e.disc)) return bad('estrutura inválida');
  const L = e.layout, inX = v => isInt(v) && v >= 0 && v < 64, bit = v => v === 0 || v === 1, maxP = 64 * TS;
  if (L.v !== LAYOUT_VERSION || !isInt(L.seed) || L.seed < 0 || L.seed > 4294967295) return bad('versão ou semente do layout inválida');
  if (L.boss != null && !BOSSES[L.boss]) return bad('chefe desconhecido');
  let tiles; try { tiles = unpackNibbles(String(L.tiles), 64 * 64); } catch (x) { return bad('mapa corrompido'); }
  if (tiles.some(t => t > 4) || !tiles.some(t => t === TILE.FLOOR)) return bad('tipos de terreno inválidos');
  const T = (x, y) => tiles[y * 64 + x];
  if (!Array.isArray(L.rooms) || !L.rooms.length || L.rooms.length > 60 || !L.rooms.every(r => Array.isArray(r) && r.length === 5 && inX(r[0]) && inX(r[1]) && isInt(r[2]) && isInt(r[3]) && r[2] > 0 && r[3] > 0 && r[0] + r[2] <= 64 && r[1] + r[3] <= 64 && bit(r[4]))) return bad('salas inválidas');
  const nr = L.rooms.length;
  if (!isInt(L.start) || L.start < 0 || L.start >= nr) return bad('sala inicial inválida');
  if (!isInt(L.bossRoom) || L.bossRoom < -1 || L.bossRoom >= nr || (L.bossRoom >= 0) !== !!L.boss) return bad('sala do chefe inválida');
  if (L.stairs != null && !(Array.isArray(L.stairs) && L.stairs.length === 2 && inX(L.stairs[0]) && inX(L.stairs[1]))) return bad('escadas inválidas');
  if (!Array.isArray(L.doors) || L.doors.length > 400 || !L.doors.every(d => Array.isArray(d) && d.length === 3 && inX(d[0]) && inX(d[1]) && isInt(d[2]) && d[2] >= 0 && d[2] < nr && T(d[0], d[1]) === TILE.DOOR)) return bad('portas inválidas');
  if (!Array.isArray(L.chests) || L.chests.length > 60 || !L.chests.every(c => Array.isArray(c) && c.length === 4 && inX(c[0]) && inX(c[1]) && bit(c[2]) && bit(c[3]) && T(c[0], c[1]) === TILE.FLOOR)) return bad('baús inválidos');
  if (!Array.isArray(L.torches) || L.torches.length > 300 || !L.torches.every(t => Array.isArray(t) && t.length === 3 && inX(t[0]) && inX(t[1]) && typeof t[2] === 'number' && isFinite(t[2]))) return bad('tochas inválidas');
  if (!Array.isArray(L.spawns) || L.spawns.length > 300 || !L.spawns.every(s => Array.isArray(s) && s.length === 4 && ENEMIES[s[0]] && isInt(s[1]) && isInt(s[2]) && s[1] >= 0 && s[1] <= maxP && s[2] >= 0 && s[2] <= maxP && bit(s[3]))) return bad('inimigos inválidos');
  if (!Array.isArray(L.secrets) || L.secrets.length > 10 || !L.secrets.every(s => Array.isArray(s) && s.length === 6 && s.slice(0, 4).every(inX) && isInt(s[4]) && isInt(s[5]) && s[4] > 0 && s[5] > 0 && s[2] + s[4] <= 64 && s[3] + s[5] <= 64 && T(s[0], s[1]) === TILE.SECRET)) return bad('passagens secretas inválidas');
  const layout = { v: L.v, seed: L.seed, boss: L.boss || null, tiles: L.tiles, rooms: L.rooms.map(r => r.slice()), start: L.start, bossRoom: L.bossRoom,
    stairs: L.stairs ? L.stairs.slice() : null, doors: L.doors.map(d => d.slice()), chests: L.chests.map(c => c.slice()), torches: L.torches.map(t => t.slice()),
    spawns: L.spawns.map(x => x.slice()), secrets: L.secrets.map(x => x.slice()) };
  const D = e.disc;
  const idx = (a, n, name) => { if (a == null) return []; if (!Array.isArray(a) || a.length > n || !a.every(v => isInt(v) && v >= 0 && v < n)) { bad(name + ' inválidos'); return null; } return Array.from(new Set(a)); };
  const doors = idx(D.doors, L.doors.length, 'portas abertas'), chests = idx(D.chests, L.chests.length, 'baús abertos'), seen = idx(D.chestsSeen, L.chests.length, 'baús encontrados');
  const secrets = idx(D.secrets, L.secrets.length, 'segredos encontrados'), rooms = idx(D.rooms, nr, 'salas exploradas');
  if (!doors || !chests || !seen || !secrets || !rooms) return null;
  if (D.explored != null && !(typeof D.explored === 'string' && D.explored.length < 2000 && unpackBits(D.explored, 64 * 64))) return bad('mapa explorado corrompido');
  const num = (v, d) => typeof v === 'number' && isFinite(v) ? v : d;
  const pois = Array.isArray(D.pois) ? Array.from(new Set(D.pois.filter(p => typeof p === 'string' && p.length <= 20 && /^[a-z]+(:\d+)?$/.test(p)))).slice(0, 100) : [];
  return { key, dungeon: di, floor: f, layout, disc: { explored: D.explored || null, doors, chests, chestsSeen: seen, secrets, rooms, pois, boss: !!D.boss,
    visits: Math.max(0, Math.round(num(D.visits, 0))), first: num(D.first, Date.now()), last: num(D.last, Date.now()), pct: clamp(Math.round(num(D.pct, 0)), 0, 100) } };
}

// O runtime reconcilia versões/seed antigas zerando só este mapa.
export function validSurvivalEntry(x) {
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  if (!isObj(x) || (x.key != null && x.key !== 'survival:world') || !Number.isInteger(x.worldSeed) || x.worldSeed < 0 || x.worldSeed > 4294967295 || !Number.isInteger(x.layoutVersion) || x.layoutVersion < 1 || x.layoutVersion > 1000000 || typeof x.packBits !== 'string' || x.packBits.length >= 40000) return null;
  const bits = unpackBits(x.packBits, 384 * 384);
  if (!bits || (x.landmarks != null && (!Array.isArray(x.landmarks) || x.landmarks.length > 64))) return null;
  return { key: 'survival:world', worldSeed: x.worldSeed, layoutVersion: x.layoutVersion, packBits: x.packBits,
    landmarks: Array.from(new Set((x.landmarks || []).filter(v => typeof v === 'string' && v.length < 32))).slice(0, 64) };
}

export function validateSnapshot(src, opts) {
  const E = [], W = [];
  const err = m => { if (E.length < 10) E.push(m); };
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const isNum = v => typeof v === 'number' && isFinite(v);
  const int = (v, lo, hi, name) => { if (!isNum(v) || Math.round(v) !== v) { err(`${name}: valor inválido`); return lo; } if (v < lo || v > hi) { err(`${name}: fora do intervalo permitido`); return clamp(v, lo, hi); } return v; };
  const num = (v, lo, hi, name) => { if (!isNum(v)) { err(`${name}: valor inválido`); return lo; } if (v < lo || v > hi) { err(`${name}: fora do intervalo permitido`); return clamp(v, lo, hi); } return v; };
  const optNum = (v, lo, hi, def) => isNum(v) ? clamp(v, lo, hi) : def;
  if (!isObj(src)) return { ok: false, errors: ['Estrutura do salvamento ausente.'], warnings: W };
  const out = {};
  const uids = new Set();
  const item = (it, path, mustSlot) => {
    if (!isObj(it)) { err(`${path}: item inválido`); return null; }
    let id = typeof it.uid === 'string' && it.uid.length > 0 && it.uid.length <= 48 ? it.uid : null;
    if (!id || uids.has(id)) { id = uid(); if (it.uid) W.push(`${path}: identificador duplicado corrigido`); }
    uids.add(id);
    if (it.kind === 'consumable') {
      const C = CONSUMABLE[it.id]; if (!C) { err(`${path}: consumível desconhecido`); return null; }
      if (mustSlot) { err(`${path}: consumível em espaço de equipamento`); return null; }
      const q = int(it.qty, 1, C.stack, `${path} (quantidade)`);
      return { uid: id, kind: 'consumable', id: it.id, name: C.name, icon: C.icon, rarity: C.rarity, qty: q, value: C.value };
    }
    if (it.kind !== 'equip') { err(`${path}: tipo de item desconhecido`); return null; }
    if (!SLOTS.includes(it.slot)) { err(`${path}: espaço de equipamento inválido`); return null; }
    if (mustSlot && it.slot !== mustSlot) { err(`${path}: item no espaço errado`); return null; }
    if (typeof it.name !== 'string' || !it.name || it.name.length > 80) { err(`${path}: nome inválido`); return null; }
    if (!ITEM_ICONS.includes(it.icon)) { err(`${path}: ícone inválido`); return null; }
    const o = { uid: id, kind: 'equip', slot: it.slot, rarity: int(it.rarity, 0, 4, `${path} (raridade)`), ilvl: int(it.ilvl, 1, 500, `${path} (nível)`), stats: {}, name: it.name, icon: it.icon, value: int(it.value, 0, 1e8, `${path} (valor)`) };
    if (typeof it.base === 'string') o.base = it.base.slice(0, 60);
    // itens do mercado: nível necessário, qualidade e qualidade especial (Obra-prima)
    if (it.req != null) o.req = int(it.req, 1, 1000, `${path} (nível necessário)`);
    if (it.quality != null) o.quality = num(it.quality, 0.1, 5, `${path} (qualidade)`);
    if (it.mw === true) o.mw = true;
    if (!isObj(it.stats)) { err(`${path}: atributos ausentes`); return null; }
    for (const k in it.stats) { if (!STAT[k]) { err(`${path}: atributo desconhecido "${k}"`); continue; } o.stats[k] = num(it.stats[k], -1e6, 1e6, `${path} (${k})`); }
    if (it.slot === 'weapon') {
      if (!CLASSES[it.cls]) { err(`${path}: classe da arma inválida`); return null; }
      o.cls = it.cls; o.dmg = num(it.dmg, 1, 1e7, `${path} (dano)`); o.spd = num(it.spd, 0.2, 5, `${path} (velocidade)`);
    }
    return o;
  };
  // ---- meta
  const m = isObj(src.meta) ? src.meta : {};
  if (!isObj(src.meta)) W.push('Metadados ausentes; foram recriados.');
  const now = Date.now();
  out.meta = { formatVersion: SAVE_FORMAT_VERSION, gameVersion: typeof m.gameVersion === 'string' ? m.gameVersion.slice(0, 20) : GAME_VERSION, slot: null,
    createdAt: optNum(m.createdAt, 0, 9e15, now), savedAt: optNum(m.savedAt, 0, 9e15, now), saveCount: Math.round(optNum(m.saveCount, 0, 1e9, 0)) };
  if (typeof m.migratedFrom === 'string') { out.meta.migratedFrom = m.migratedFrom.slice(0, 40); out.meta.migratedAt = optNum(m.migratedAt, 0, 9e15, now); }
  if (isNum(m.importedAt)) out.meta.importedAt = m.importedAt;
  // ---- personagem
  const c = src.character;
  if (!isObj(c)) return { ok: false, errors: ['Dados do personagem ausentes.'], warnings: W };
  if (!CLASSES[c.cls]) return { ok: false, errors: ['Classe do personagem desconhecida.'], warnings: W };
  // raça: personagens anteriores ao sistema de raças recebem a raça padrão (classe e progresso preservados)
  let race = c.race;
  if (race == null) { race = DEFAULT_RACE; W.push(`Personagem sem raça definida: raça ${RACES[race].name} atribuída.`); }
  else if (!RACES[race]) return { ok: false, errors: ['Raça do personagem desconhecida.'], warnings: W };
  // identificador único: o do slot de origem, o do arquivo ou um novo
  let id = typeof c.id === 'string' && CHAR_ID_RE.test(c.id) && c.id !== LEGACY_SLOT && c.id !== GLOBAL_SLOT ? c.id : null;
  if (opts && opts.slot && opts.slot !== LEGACY_SLOT) { if (id && id !== opts.slot) W.push('Identificador do personagem ajustado ao do salvamento.'); id = opts.slot; }
  if (!id) { id = newCharId(); if (c.id != null) W.push('Identificador do personagem recriado.'); }
  out.meta.slot = id;
  const ch = { id, name: typeof c.name === 'string' && c.name.trim() && c.name.length <= 24 ? c.name : (err('Nome do herói inválido'), 'Aventureiro'), race, cls: c.cls, look: normalizeLook(c.look),
    createdAt: optNum(c.createdAt, 0, 9e15, out.meta.createdAt),
    level: int(c.level, 1, MAX_LEVEL, 'Nível'), xp: num(c.xp, 0, 1e10, 'Experiência'), points: int(c.points, 0, 1e5, 'Pontos de atributo'), gold: int(c.gold, 0, 1e11, 'Ouro'),
    hp: num(c.hp, 0, 1e8, 'Vida'), mp: num(c.mp, 0, 1e8, 'Mana'), base: {} };
  if (!isObj(c.base)) err('Atributos ausentes'); else for (const k of ['str', 'def', 'int', 'agi']) ch.base[k] = int(c.base[k], 0, 1e5, 'Atributo ' + ATTR_INFO[k].n);
  const sk = isObj(c.skills) ? c.skills : {};
  // até o formato 5 eram quatro recargas (a quarta era a racial); agora são cinco: três habilidades, Ultimate e racial
  const cd = Array.isArray(sk.cooldowns) ? sk.cooldowns : [], cds = cd.length === 4 ? [cd[0], cd[1], cd[2], 0, cd[3]] : cd;
  // Ultimates descobertas: só as da classe do personagem, sem repetição; a equipada precisa estar entre elas
  const up = isObj(src.progress) && isObj(src.progress.ultimates) ? src.progress.ultimates : {}, dU = defaultUltimateProgress(), seenU = new Set();
  const ultimates = { found: (Array.isArray(up.found) ? up.found : []).filter(u => isObj(u) && ULTIMATES[u.id] && ULTIMATES[u.id].cls === c.cls && !seenU.has(u.id) && seenU.add(u.id)).map(u => ({ id: u.id, at: optNum(u.at, 0, 9e15, now), via: typeof u.via === 'string' ? u.via.slice(0, 80) : '' })),
    fragments: Math.round(optNum(up.fragments, 0, FRAGMENTS_NEEDED, dU.fragments)), misses: Math.round(optNum(up.misses, 0, 100, dU.misses)), announced: !!up.announced };
  const ids = comboSkillIds(race, c.cls).slice();
  ch.skills = { ids, unlocked: ids.map((id, i) => ch.level >= SKILL_LEVELS[i]), ultimate: seenU.has(sk.ultimate) ? sk.ultimate : (ultimates.found[0] ? ultimates.found[0].id : null), racial: RACES[race].racial, cooldowns: [0, 1, 2, 3, 4].map(i => optNum(cds[i], 0, 120, 0)) };
  if (Array.isArray(sk.ids) && sk.ids.join() !== ids.join()) W.push('Habilidades atualizadas para as da combinação de raça e classe.');
  ch.buffs = { fury: isObj(c.buffs) ? optNum(c.buffs.fury, 0, 40, 0) : 0 };
  out.character = ch;
  // ---- inventário e equipamentos
  const inv = src.inventory;
  if (!isObj(inv) || !Array.isArray(inv.bag)) err('Inventário ausente ou inválido');
  else if (inv.bag.length > 5000) err('Inventário com quantidade de itens impossível');
  const bag = [];
  if (isObj(inv) && Array.isArray(inv.bag)) inv.bag.forEach((it, i) => { const v = item(it, `Mochila #${i + 1}`); if (v) bag.push(v); });
  const equip = { weapon: null, helmet: null, armor: null, boots: null, ring: null };
  if (isObj(inv) && inv.equip != null) {
    if (!isObj(inv.equip)) err('Equipamentos inválidos');
    else for (const s of SLOTS) if (inv.equip[s] != null) equip[s] = item(inv.equip[s], 'Equipamento ' + SLOT_NAME[s], s);
  }
  out.inventory = { bag, equip };
  // ---- progresso
  const pr = isObj(src.progress) ? src.progress : (err('Progresso ausente'), {});
  const bosses = Array.isArray(pr.bosses) && pr.bosses.length === 5 ? pr.bosses.map(Boolean) : (err('Lista de chefes inválida'), [false, false, false, false, false]);
  const survival = isObj(pr.survival) ? pr.survival : {};
  const prog = { unlocked: int(pr.unlocked, 0, DUNGEONS.length - 1, 'Masmorras desbloqueadas'), bosses, endlessBest: Math.round(optNum(pr.endlessBest, 0, 1e6, 0)), victory: !!pr.victory,
    survival: { bestScore: Math.round(optNum(survival.bestScore, 0, 1e12, 0)), bestTime: Math.round(optNum(survival.bestTime, 0, 1e9, 0)), bestKills: Math.round(optNum(survival.bestKills, 0, 1e9, 0)), bestWave: Math.round(optNum(survival.bestWave, 0, 1e6, 0)), runs: Math.round(optNum(survival.runs, 0, 1e9, 0)) },
    ultimates, quests: {}, stats: defaultStats(), shop: null };
  if (isObj(pr.quests)) for (const id in pr.quests) {
    const q = pr.quests[id]; if (!QUEST_BY_ID[id] || !isObj(q) || (q.state !== 'active' && q.state !== 'done')) { W.push('Missão desconhecida ignorada'); continue; }
    prog.quests[id] = { state: q.state, startedAt: optNum(q.startedAt, 0, 9e15, now) }; if (q.state === 'done') prog.quests[id].doneAt = optNum(q.doneAt, 0, 9e15, now);
  }
  if (isObj(pr.stats)) for (const k in prog.stats) if (pr.stats[k] != null) prog.stats[k] = num(pr.stats[k], 0, 1e12, 'Estatística ' + k);
  // o estoque do mercador das versões anteriores (progress.shop) é substituído pelo mercado rotativo
  if (pr.shop != null) W.push('Estoque do mercador antigo substituído pelo novo mercado.');
  delete prog.shop;
  prog.market = pr.market != null ? validMarket(pr.market, item, w => W.push(w)) : null;
  out.progress = prog;
  // ---- mundo: expedição, localização e exploração
  const w = isObj(src.world) ? src.world : {};
  let run = null;
  if (w.run != null) {
    if (!isObj(w.run)) err('Expedição atual inválida');
    else {
      const di = int(w.run.dungeon, 0, DUNGEONS.length - 1, 'Masmorra atual'), def = DUNGEONS[di];
      run = { dungeon: di, floor: int(w.run.floor, 1, def.endless ? 1e6 : def.floors, 'Andar atual'), seed: int(w.run.seed, 0, 4294967295, 'Semente do andar') };
      if (di > prog.unlocked) err('A masmorra atual ainda não foi desbloqueada');
    }
  }
  const loc = isObj(w.location) ? w.location : {};
  const area = ['camp', 'dungeon', 'menu'].includes(loc.area) ? loc.area : (run ? 'dungeon' : 'camp');
  const world = { run, location: { area }, exploration: null };
  if (Number.isInteger(w.worldSeed) && w.worldSeed >= 0 && w.worldSeed <= 4294967295) world.worldSeed = w.worldSeed;
  else { world.worldSeed = newWorldSeed(); if (w.worldSeed != null) err('Semente do mundo inválida'); }
  if (isNum(loc.x) && isNum(loc.y)) { world.location.x = clamp(Math.round(loc.x), 0, 64 * TS); world.location.y = clamp(Math.round(loc.y), 0, 64 * TS); }
  const ex = w.exploration;
  if (ex != null && run) {
    if (!isObj(ex) || ex.floor !== run.floor || ex.seed !== run.seed || (ex.dungeon != null && ex.dungeon !== run.dungeon)) W.push('Dados de exploração de outro andar foram descartados.');
    else {
      const okInts = (a, max) => Array.isArray(a) && a.length <= max && a.every(v => Number.isInteger(v) && v >= 0 && v < 10000);
      const e2 = { dungeon: run.dungeon, floor: ex.floor, seed: ex.seed, explored: null, chests: [], doors: [], enemies: null, boss: null, portal: null, drops: [], pendingVictory: !!ex.pendingVictory, player: null };
      if (typeof ex.explored === 'string' && ex.explored.length < 2000 && unpackBits(ex.explored, 64 * 64)) e2.explored = ex.explored; else if (ex.explored != null) err('Mapa explorado corrompido');
      if (ex.chests != null) { if (okInts(ex.chests, 50)) e2.chests = ex.chests.slice(); else err('Baús abertos inválidos'); }
      if (ex.doors != null) { if (okInts(ex.doors, 400)) e2.doors = ex.doors.slice(); else err('Portas abertas inválidas'); }
      if (ex.enemies != null) {
        if (!Array.isArray(ex.enemies) || ex.enemies.length > 300) err('Lista de inimigos inválida');
        else e2.enemies = ex.enemies.filter(a => Array.isArray(a) && a.length >= 4 && Number.isInteger(a[0]) && a[0] >= 0 && a.slice(1, 4).every(isNum)).map(a => [a[0], Math.max(1, a[1]), a[2], a[3], a[4] ? 1 : 0]);
      }
      if (isObj(ex.boss)) e2.boss = { dead: !!ex.boss.dead, hp: optNum(ex.boss.hp, 1, 1e9, 1) };
      if (isObj(ex.portal) && isNum(ex.portal.x) && isNum(ex.portal.y)) e2.portal = { x: ex.portal.x, y: ex.portal.y, toCamp: !!ex.portal.toCamp };
      if (Array.isArray(ex.drops)) ex.drops.slice(0, 100).forEach((d, i) => {
        if (!isObj(d) || !isNum(d.x) || !isNum(d.y)) return;
        if (d.gold != null) { if (Number.isInteger(d.gold) && d.gold > 0 && d.gold < 1e9) e2.drops.push({ x: d.x, y: d.y, gold: d.gold }); }
        else { const it = item(d.item, `Item no chão #${i + 1}`); if (it) e2.drops.push({ x: d.x, y: d.y, item: it }); }
      });
      if (isObj(ex.player) && isNum(ex.player.x) && isNum(ex.player.y)) e2.player = { x: ex.player.x, y: ex.player.y };
      world.exploration = e2;
    }
  }
  out.world = world;
  // ---- conquistas
  const ach = isObj(src.achievements) && Array.isArray(src.achievements.unlocked) ? src.achievements.unlocked : [];
  const seen = new Set();
  out.achievements = { unlocked: ach.filter(a => isObj(a) && ACH_BY_ID[a.id] && !seen.has(a.id) && seen.add(a.id)).map(a => ({ id: a.id, at: optNum(a.at, 0, 9e15, now) })) };
  // ---- atlas: descobertas permanentes do mapa (layout original de cada andar + o que foi descoberto)
  out.atlas = { floors: {} };
  if (src.atlas != null) {
    if (!isObj(src.atlas) || !isObj(src.atlas.floors)) err('Atlas do mapa inválido');
    else {
      const keys = Object.keys(src.atlas.floors);
      if (keys.length > 5000) err('Atlas do mapa com andares demais');
      else for (const k of keys) {
        if (k === 'survival:world') {
          const entry = validSurvivalEntry(src.atlas.floors[k]);
          if (entry) out.atlas.floors[k] = entry;
          else if (opts && opts.lenientAtlas) W.push('Mapa de sobrevivência danificado ignorado.'); else err('Mapa de sobrevivência inválido.');
          continue;
        }
        const local = [];
        const e = validAtlasEntry(k, src.atlas.floors[k], m => local.push(m));
        if (e && !local.length) out.atlas.floors[k] = e;
        else if (opts && opts.lenientAtlas) W.push('Andar do atlas danificado ignorado: ' + local[0]);
        else local.slice(0, 3).forEach(err);
      }
    }
  }
  // ---- configurações (globais do navegador; mantidas no arquivo exportado só por compatibilidade)
  out.settings = sanitizeSettings(src.settings);
  return E.length ? { ok: false, errors: E, warnings: W } : { ok: true, data: out, warnings: W };
}

export function sanitizeSettings(s) { s = s && typeof s === 'object' ? s : {}; return { sfx: s.sfx !== false, music: s.music !== false }; }

// validação do estado salvo do mercado (usada no carregamento e na importação)
export function validMarket(m, item, warn) {
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), isNum = v => typeof v === 'number' && isFinite(v);
  const bad = msg => { warn('Mercado: ' + msg + '; um novo estoque será gerado.'); return null; };
  if (!isObj(m)) return bad('dados inválidos');
  if (m.v !== 1 || !Number.isInteger(m.cycle) || m.cycle < 1 || !Array.isArray(m.lots) || m.lots.length > 60) return bad('estrutura inválida');
  if (!isNum(m.remainingMs) || !isNum(m.highWater) || m.highWater < 0 || m.highWater > 9e15) return bad('relógio inválido');
  const cyc = isNum(m.cycleMs) && m.cycleMs >= 60000 && m.cycleMs <= 7 * 864e5 ? m.cycleMs : MARKET_CONFIG.cycleMs;
  const out = { v: 1, cycle: m.cycle, level: Number.isInteger(m.level) ? clamp(m.level, 1, MAX_LEVEL) : 1, generatedAt: isNum(m.generatedAt) ? m.generatedAt : m.highWater,
    cycleMs: cyc, remainingMs: clamp(m.remainingMs, -1e13, cyc), nextRefreshAt: isNum(m.nextRefreshAt) ? m.nextRefreshAt : m.highWater + m.remainingMs, highWater: m.highWater, lots: [] };
  const ids = new Set();
  for (const l of m.lots) {
    if (!isObj(l) || typeof l.id !== 'string' || l.id.length > 24 || ids.has(l.id)) return bad('lote inválido');
    ids.add(l.id);
    if (!Number.isInteger(l.price) || l.price < 1 || l.price > 1e9 || !Number.isInteger(l.qty) || l.qty < 0 || l.qty > 99) return bad('preço ou quantidade inválidos');
    const it = item(l.item, 'Mercado ' + l.id); if (!it) return bad('mercadoria inválida');
    if (it.kind === 'equip' && l.qty > 1) return bad('equipamento com mais de uma unidade');
    const lot = { id: l.id, item: it, price: l.price, qty: l.qty, stock: Number.isInteger(l.stock) ? clamp(l.stock, l.qty, 99) : l.qty };
    if (isObj(l.parts)) lot.parts = { base: isNum(l.parts.base) ? l.parts.base : 0, quality: isNum(l.parts.quality) ? l.parts.quality : 1, utility: isNum(l.parts.utility) ? l.parts.utility : 1, special: isNum(l.parts.special) ? l.parts.special : 1 };
    out.lots.push(lot);
  }
  return out;
}
