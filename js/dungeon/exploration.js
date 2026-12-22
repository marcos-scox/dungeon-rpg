/**
 * Exploração e mapa persistente (atlas): carregar andares, registrar descobertas, baús, portas e passagens secretas.
 */
import { BOSS_KEYS, Boss } from '../combat/bosses.js';
import { Enemy } from '../combat/enemies.js';
import { packBits, unpackBits } from '../core/encoding.js';
import { newDisc } from '../core/game-state.js';
import { chance, clamp, dist, rand } from '../core/utils.js';
import { Dungeon, floorSeed } from './dungeon.js';
import { DUNGEONS } from './dungeons.js';
import { TILE, TS } from './tiles.js';

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const explorationMethods = {
  // estado do andar atual: mapa explorado, baús, portas, inimigos vivos, itens no chão e posição
  captureFloor() {
    const D = this.dungeon, p = this.player; if (!D) return null;
    return {
      dungeon: D.dungeonIdx, floor: D.floorNum, seed: D.runSeed, explored: packBits(D.explored),
      chests: D.chests.reduce((a, c, i) => (c.open && a.push(i), a), []),
      doors: D.doors.reduce((a, d, i) => (D.tiles[D.idx(d.x, d.y)] === TILE.OPEN && a.push(i), a), []),
      enemies: this.enemies.filter(e => !e.dead && e.spawnIdx != null).map(e => [e.spawnIdx, Math.max(1, Math.round(e.hp)), Math.round(e.x), Math.round(e.y), e.alerted ? 1 : 0]),
      boss: this.boss ? { dead: !!this.boss.dead, hp: Math.max(1, Math.round(this.boss.hp)) } : null,
      portal: D.portal ? { x: D.portal.x, y: D.portal.y, toCamp: !!D.portal.toCamp } : null,
      drops: this.drops.filter(d => !d.dead).slice(0, 100).map(d => d.gold ? { x: Math.round(d.x), y: Math.round(d.y), gold: d.gold } : { x: Math.round(d.x), y: Math.round(d.y), item: d.item }),
      pendingVictory: !!this.pendingVictory, player: { x: Math.round(p.x), y: Math.round(p.y) },
    };
  },
  restoreFloor(st) {
    const D = this.dungeon, p = this.player;
    if (st.explored) { const bits = unpackBits(st.explored, D.explored.length); if (bits) D.explored.set(bits); }
    for (const i of st.chests) if (D.chests[i]) D.chests[i].open = true;
    for (const i of st.doors) { const d = D.doors[i]; if (d) D.tiles[D.idx(d.x, d.y)] = TILE.OPEN; }
    if (st.enemies) {
      const alive = new Map(st.enemies.map(a => [a[0], a]));
      this.enemies = this.enemies.filter(e => e.isBoss || alive.has(e.spawnIdx));
      for (const e of this.enemies) {
        if (e.isBoss) continue;
        const a = alive.get(e.spawnIdx); e.hp = clamp(a[1], 1, e.maxHp);
        if (!D.collides(a[2], a[3], Math.min(e.r, 13))) { e.x = a[2]; e.y = a[3]; }
        if (a[4]) e.alerted = true;
      }
    }
    if (st.boss && this.boss) {
      if (st.boss.dead) { this.boss.dead = true; this.enemies = this.enemies.filter(e => e !== this.boss); }
      else this.boss.hp = clamp(st.boss.hp, 1, this.boss.maxHp);
    }
    if (st.portal) D.portal = { x: st.portal.x, y: st.portal.y, toCamp: st.portal.toCamp };
    this.drops = st.drops.map(d => ({ x: d.x, y: d.y, vx: 0, vy: 0, t: 1, gold: d.gold, item: d.item }));
    this.pendingVictory = st.pendingVictory;
    if (st.player && !D.collides(st.player.x, st.player.y, p.r)) { p.x = st.player.x; p.y = st.player.y; }
    D.minimapDirty = true;
  },
  // ---------------------------------------------------------------- atlas: descobertas permanentes do mapa
  atlasKey(di, f) { return di + ':' + f; },
  // copia o que foi descoberto no andar atual para o atlas; nunca remove nada que já estava registrado
  syncDiscovery() {
    const D = this.dungeon; if (!D || !D.atlasKey) return { changed: false, newPois: [] };
    const key = D.atlasKey, e = this.atlas[key]; if (!e) return { changed: false, newPois: [] };
    if (this.atlasRev[key] === D.rev) return { changed: false, newPois: [] };
    this.atlasRev[key] = D.rev;
    const disc = e.disc, n = D.explored.length; let changed = false; const newPois = [];
    if (disc.explored) { const old = unpackBits(disc.explored, n); if (old) for (let i = 0; i < n; i++) if (old[i]) D.explored[i] = 1; }
    const packed = packBits(D.explored); if (packed !== disc.explored) { disc.explored = packed; changed = true; }
    const addAll = (arr, vals) => { for (const v of vals) if (!arr.includes(v)) { arr.push(v); changed = true; } };
    const seen = (tx, ty) => D.explored[D.idx(tx, ty)] === 1;
    addAll(disc.doors, D.doors.map((d, i) => D.tiles[D.idx(d.x, d.y)] === TILE.OPEN ? i : -1).filter(i => i >= 0));
    addAll(disc.chests, D.chests.map((c, i) => c.open ? i : -1).filter(i => i >= 0));
    addAll(disc.chestsSeen, D.chests.map((c, i) => seen(c.tx, c.ty) ? i : -1).filter(i => i >= 0));
    addAll(disc.secrets, D.secrets.map((s, i) => s.found ? i : -1).filter(i => i >= 0));
    addAll(disc.rooms, D.rooms.map((r, i) => seen(r.cx, r.cy) ? i : -1).filter(i => i >= 0));
    const pois = D.pois().filter(p => seen(p.tx, p.ty));
    if (D.portal) pois.push({ id: 'portal', name: 'Portal' });
    for (const p of pois) if (!disc.pois.includes(p.id)) { disc.pois.push(p.id); changed = true; newPois.push(p); }
    if (this.boss && this.boss.dead && D.bossRoom && !disc.boss) { disc.boss = true; changed = true; }
    const pct = Math.round(D.exploredPct() * 100); if (pct > disc.pct) { disc.pct = pct; changed = true; }
    if (changed) { disc.last = Date.now(); this.atlasDirty.add(key); }
    return { changed, newPois };
  },
  // entradas do atlas alteradas desde a última gravação (usado pelo SaveManager)
  atlasChanges() {
    this.syncDiscovery();
    const out = {}; for (const k of this.atlasDirty) if (this.atlas[k]) out[k] = this.atlas[k];
    return out;
  },
  applyDiscovery(D, disc) {
    if (disc.explored) { const b = unpackBits(disc.explored, D.explored.length); if (b) for (let i = 0; i < b.length; i++) if (b[i]) D.explored[i] = 1; }
    for (const i of disc.doors) { const d = D.doors[i]; if (d) D.tiles[D.idx(d.x, d.y)] = TILE.OPEN; }
    for (const i of disc.chests) if (D.chests[i]) D.chests[i].open = true;
    D.minimapDirty = true;
  },
  discoverSecret(i) {
    const D = this.dungeon; if (!D.openSecret(i)) return;
    const s = D.secrets[i], x = (s.x + 0.5) * TS, y = (s.y + 0.5) * TS;
    this.fovDirty = true; this.stats.secrets = (this.stats.secrets || 0) + 1;
    this.sound.play('door'); this.sound.play('rare'); this.shake(5); this.dust(x, y, 20, '#8a7a6a');
    this.toast('Passagem secreta descoberta!', 'good');
    this.save('discovery');
  },
  loadFloor() {
    if (!this.player || !this.run) return;   // transição pendente de uma sessão já encerrada
    this.syncDiscovery();   // guarda as descobertas do andar anterior antes de trocá-lo
    const run = this.run, def = DUNGEONS[run.dungeon];
    const danger = def.danger + run.floor - 1;
    const bossFloor = def.endless ? run.floor % 5 === 0 : run.floor >= def.floors;
    const key = this.atlasKey(run.dungeon, run.floor);
    const fs = this.floorState;
    const restore = fs && fs.floor === run.floor && fs.seed === run.seed && (fs.dungeon == null || fs.dungeon === run.dungeon) ? fs : null;
    this.floorState = null;
    let entry = this.atlas[key], D;
    if (entry) {
      // andar já visitado: reconstrói exatamente o mesmo mapa a partir do layout salvo
      D = new Dungeon({ layout: entry.layout, seed: entry.layout.seed, danger, theme: def.theme, enemies: def.enemies, secretsFound: entry.disc.secrets });
      this.applyDiscovery(D, entry.disc);
    } else {
      // primeira visita: semente fixa do save (ou a da expedição antiga, para não alterar um andar em andamento)
      const fseed = run.seed === this.worldSeed ? floorSeed(this.worldSeed, run.dungeon, run.floor) : (run.seed + run.floor * 7919) >>> 0;
      const bk = bossFloor ? (def.endless ? BOSS_KEYS[fseed % BOSS_KEYS.length] : def.boss) : null;
      D = new Dungeon({ seed: fseed, danger, boss: bk, theme: def.theme, enemies: def.enemies });
      entry = this.atlas[key] = { key, dungeon: run.dungeon, floor: run.floor, layout: D.toLayout(), disc: newDisc() };
    }
    entry.disc.visits++; entry.disc.last = Date.now(); this.atlasDirty.add(key); this.atlasRev[key] = -1;
    D.floorNum = run.floor; D.runSeed = run.seed; D.dungeonIdx = run.dungeon; D.atlasKey = key;
    const bossKey = D.bossKey;
    this.dungeon = D; this.danger = danger; this.def = def; this.bossFloor = bossFloor;
    this.clearWorld(); this.boss = null; this.bossLocked = false; this.pendingVictory = false;
    this.setupDungeonNpc();
    D.spawns.forEach((s, i) => { const e = new Enemy(this, s.type, s.x, s.y, danger, s.elite); e.spawnIdx = i; this.enemies.push(e); });
    if (bossKey && D.bossRoom) {
      const rm = D.bossRoom;
      if (entry.disc.boss) D.portal = { x: (rm.cx + 0.5) * TS, y: (rm.cy + 0.5) * TS, toCamp: !def.endless };   // chefe já derrotado neste andar
      else { const b = new Boss(this, bossKey, (rm.cx + 0.5) * TS, (rm.cy + 0.5) * TS, danger, rm); this.enemies.push(b); this.boss = b; }
    }
    const p = this.player;
    p.x = D.start.x; p.y = D.start.y; p.dash = p.dodge = null; p.kb.x = p.kb.y = 0; p.st.poison = 0; p.st.slow = 0; p.dead = false;
    if (p.hp <= 0) p.hp = p.maxHp;
    // retomada: restaura o estado da visita (inimigos, itens no chão, posição) deste mesmo andar
    if (restore) this.restoreFloor(restore);
    this.placeRelics();
    this.cam.x = p.x - this.viewW / 2; this.cam.y = p.y - this.viewH / 2;
    this.ptx = -1; this.fovDirty = true; this.mmDirty = true; this.mmFor = null;
    this.state = 'play'; this.paused = false; this.modal = null; this.interactable = null; this.input.releaseAll();
    this.ui.showGame();
    this.ui.banner(def.name, (def.endless ? `Andar ${run.floor}` : `Andar ${run.floor} de ${def.floors}`) + (bossFloor ? ' · Covil do Chefe' : ''));
    if (def.endless) this.progress.endlessBest = Math.max(this.progress.endlessBest, run.floor);
    if (restore) this.toast('Exploração do andar restaurada.', 'good');
    else if (entry.disc.visits > 1 && entry.disc.pct > 0) this.toast(`Mapa já explorado: ${entry.disc.pct}% deste andar.`, 'good');
    this.save('floor', true);
  },
  interact() {
    if (!this.canAct() || !this.interactable) return;
    const it = this.interactable; this.interactable = null;
    if (it.type === 'npc') this.talkTo(it.obj);
    else if (it.type === 'cartographer') this.activateCartographer(it.obj);
    else if (it.type === 'chest') this.openChest(it.obj);
    else if (it.type === 'relic') this.useRelic(it.obj);
    else if (it.type === 'stairs') this.nextFloor();
    else if (it.type === 'portal') this.usePortal();
    else if (it.type === 'sanctuary') this.activateSanctuary(it.obj);
  },
  findInteract() {
    const p = this.player, D = this.dungeon; let best = null, bd = 46;
    if (!p.dead) {
      for (const n of this.npcs || []) { const d = dist(p.x, p.y, n.x, n.y); if (d < bd) { bd = d; best = { type: 'npc', obj: n, label: 'Conversar com ' + n.name }; } }
      for (const c of D.chests) if (!c.open) { const d = dist(p.x, p.y, c.x, c.y); if (d < bd) { bd = d; best = { type: 'chest', obj: c, label: c.ornate ? 'Abrir baú ornamentado' : 'Abrir baú' }; } }
      if (!this.trial) for (const r of D.relics || []) { const d = dist(p.x, p.y, r.x, r.y); if (d < bd) { bd = d; best = { type: 'relic', obj: r, label: this.relicLabel(r) }; } }
      if (D.stairs) { const d = dist(p.x, p.y, D.stairs.x, D.stairs.y); if (d < 42 && d < bd) { bd = d; best = { type: 'stairs', label: 'Descer as escadas' }; } }
      if (D.portal && !this.trial) { const d = dist(p.x, p.y, D.portal.x, D.portal.y); if (d < 46 && d < bd) { bd = d; best = { type: 'portal', label: D.portal.toCamp ? 'Atravessar o portal (voltar ao acampamento)' : 'Atravessar o portal (próximo andar)' }; } }
      if (D.isOpenWorld && this.mode === 'survival' && this.survivalRun) for (const lm of D.landmarks || []) {
        if (D.landmarkState.has(lm.id)) continue; const d = dist(p.x, p.y, lm.x, lm.y); if (d < 55 && d < bd) { bd = d; best = { type: 'cartographer', obj: lm, label: 'Registrar no Marco do Cartógrafo' }; }
      }
      if (D.isOpenWorld && this.mode === 'survival' && this.survivalRun) for (const shrine of D.sanctuaries) {
        if (this.survivalRun.sanctuaries[shrine.id]) continue;
        const d = dist(p.x, p.y, shrine.x, shrine.y);
        if (d >= 60 || d >= bd) continue;
        const cleared = !!this.survivalRun.guardiansDefeated[shrine.id], central = shrine.id === 'crossroads';
        bd = d; best = { type: 'sanctuary', obj: shrine, label: central ? 'Usar Santuário da Encruzilhada' : cleared ? `Ativar Santuário de ${shrine.name.replace('Santuário de ', '')}` : `Desafiar Guardião · ${this.guardianForRealm(shrine.id).name}` };
      }
    }
    this.interactable = best;
  },
  async activateCartographer(mark) {
    const D = this.dungeon;
    if (!D || !mark || D.landmarkState.has(mark.id) || D.checkpointPending) return false;
    D.checkpointPending = true;
    const key = 'survival:world', oldEntry = this.atlas[key] ? JSON.parse(JSON.stringify(this.atlas[key])) : null;
    const wasDirty = this.atlasDirty.has(key), candidate = new Uint8Array(D.explored), landmarks = new Set(D.landmarkState);
    for (const lm of D.landmarks || []) if (D.inb(lm.tx, lm.ty) && candidate[D.idx(lm.tx, lm.ty)]) landmarks.add(lm.id);
    const entry = { key, worldSeed: D.seed, layoutVersion: D.savedExplorationEntry().layoutVersion, packBits: packBits(candidate), landmarks: Array.from(landmarks).slice(0, 64) };
    this.atlas[key] = entry; this.atlasDirty.add(key);
    try {
      const saved = await this.save('survival-landmark', true);
      if (!saved) throw new Error('gravação não confirmada');
      D.savedExplored.set(candidate); D.landmarkState = landmarks; D.savedRevision = (D.savedRevision || 0) + 1;
      D.minimapDirty = true; D.rev++; this.sound.play('rare'); this.shake(3);
      this.toast('Mapa salvo no Marco do Cartógrafo.', 'good');
      return true;
    } catch (e) {
      if (oldEntry) this.atlas[key] = oldEntry; else delete this.atlas[key];
      if (wasDirty) this.atlasDirty.add(key); else this.atlasDirty.delete(key);
      this.toast('Não foi possível salvar o mapa no Marco do Cartógrafo.', 'warn');
      return false;
    } finally { D.checkpointPending = false; }
  },
  openChest(c) {
    c.open = true; this.dungeon.rev++; this.stats.chests++; this.sound.play('chest'); this.shake(3);
    for (let i = 0; i < 24; i++) this.particle(c.x + rand(-10, 10), c.y - 6, rand(-60, 60), rand(-140, -40), rand(0.5, 1), rand(2, 3.5), c.ornate ? (chance(0.5) ? '#ffd24a' : '#e9b8ff') : '#ffd24a', 160);
    this.dropLoot(c.x, c.y + 8, { danger: this.danger, kind: c.ornate ? 'ornate' : 'chest' });
    this.save('chest');
  },
  openDoorsNear(e) {
    const D = this.dungeon; if (!D || D.isOpenWorld) return; // IDs dos tiles do mundo aberto não são os da masmorra
    const r = e.r + 5;
    const x0 = Math.floor((e.x - r) / TS), x1 = Math.floor((e.x + r) / TS), y0 = Math.floor((e.y - r) / TS), y1 = Math.floor((e.y + r) / TS);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const tt = D.get(x, y);
      if (tt === TILE.SECRET) { if (e === this.player) { const si = D.secrets.findIndex(s => s.x === x && s.y === y); if (si >= 0) this.discoverSecret(si); } continue; }
      if (tt !== TILE.DOOR) continue;
      const i = D.idx(x, y);
      if (D.locked[i]) { if (e === this.player && this.time - (this.lockMsgT || -9) > 2.5) { this.lockMsgT = this.time; this.toast('A porta está selada por magia sombria!', 'warn'); this.sound.play('locked'); } continue; }
      D.tiles[i] = TILE.OPEN; this.fovDirty = true; D.minimapDirty = true; D.rev++;
      if (dist(e.x, e.y, this.player.x, this.player.y) < 500) this.sound.play('door');
      for (let k = 0; k < 8; k++) this.particle((x + 0.5) * TS + rand(-10, 10), (y + 0.5) * TS + rand(-10, 10), rand(-20, 20), rand(-30, 5), 0.6, 2.5, '#6a5a4a');
    }
  },
};
