/**
 * Rotinas do Modo Sobrevivência: covis fixos, spawn por proximidade e placar.
 */
import { Enemy } from '../combat/enemies.js';
import { REALM_KITS } from '../combat/realm-powers.js';
import { TAU, dist, pick } from '../core/utils.js';
import { REALM_BOSSES, RealmBoss } from './realm-bosses.js';
import { TS } from '../dungeon/tiles.js';
import { SURVIVAL_CONFIG, survivalRealmMultiplier } from './world-data.js';

const ENEMIES_BY_THREAT = {
  1: ['goblin', 'spider'], 2: ['goblin', 'spider', 'skeleton'], 3: ['spider', 'skeleton', 'orc'],
  4: ['skeleton', 'orc', 'demon'], 5: ['orc', 'demon', 'knight'],
};
const CREATURES = {
  air: [{ sprite: 'airScout', name: 'Harpia das Correntes', eliteName: 'Harpia Anciã' }, { sprite: 'airFalcon', name: 'Falcão de Nuvem', eliteName: 'Falcão Tempestuoso' }, { sprite: 'airSylph', name: 'Sílfide Cortante', eliteName: 'Sílfide Celeste' }, { sprite: 'airBat', name: 'Morcego do Vácuo', eliteName: 'Morcego Astral' }],
  water: [{ sprite: 'waterJelly', name: 'Espírito da Maré', eliteName: 'Espírito Abissal' }, { sprite: 'waterCoral', name: 'Medusa de Coral', eliteName: 'Medusa Imperial' }, { sprite: 'waterEel', name: 'Enguia Rúnica', eliteName: 'Enguia Leviatã' }, { sprite: 'waterDrowned', name: 'Náufrago das Profundezas', eliteName: 'Náufrago Abissal' }],
  earth: [{ sprite: 'earthClay', name: 'Golem de Pedra', eliteName: 'Colosso Rúnico' }, { sprite: 'earthBeetle', name: 'Besouro de Granito', eliteName: 'Besouro Titânico' }, { sprite: 'earthObsidian', name: 'Guardião de Barro', eliteName: 'Guardião de Obsidiana' }, { sprite: 'earthFossil', name: 'Mímico Fóssil', eliteName: 'Mímico Ancestral' }],
  fire: [{ sprite: 'fireSalamander', name: 'Salamandra Ígnea', eliteName: 'Salamandra Magmática' }, { sprite: 'fireHound', name: 'Cão de Cinzas', eliteName: 'Cão Vulcânico' }, { sprite: 'fireSerpent', name: 'Serpente de Brasa', eliteName: 'Serpente Solar' }, { sprite: 'fireLarva', name: 'Larva de Magma', eliteName: 'Larva Primordial' }],
};
// projétil comum de cada reino (arqueiros e conjuradores trocam a flecha/fogo pelo elemento)
const SHOT_BY_REALM = { air: 'windblade', water: 'water', earth: 'rock', fire: 'efire' };
const ARENA_RADIUS = 330;

// Todos os sprites usados pelo modo; conferidos por tools/check-survival-sprites.mjs
export const SURVIVAL_SPRITES = [...Object.values(CREATURES).flat().map(c => c.sprite), ...Object.values(REALM_BOSSES).map(b => b.sprite)];

export function newSurvivalRun(world, currentRealmId) {
  return {
    elapsed: 0, activeElapsed: 0, kills: 0, killScore: 0, score: 0, spawned: 0, ended: false,
    currentRealmId, guardiansDefeated: {}, sanctuaries: {}, campTimer: 0, activeCamps: 0, campsFound: 0,
    camps: (world.camps || []).map(c => ({ active: false, found: false, slots: Array.from({ length: c.size }, () => ({ enemy: null, readyAt: 0 })) })),
  };
}

export function survivalMinutes(run) { return Math.max(0, Number(run?.elapsed) || 0) / 60; }
export function survivalScore(run) {
  const killScore = Number.isFinite(run.killScore) ? run.killScore : (run.kills || 0) * SURVIVAL_CONFIG.scorePerKill;
  return Math.max(0, Math.floor(run.activeElapsed || 0) + Math.floor(killScore));
}
export function survivalDanger(heroLevel, realmDanger, minutes) {
  const level = Math.max(1, Number(heroLevel) || 1);
  return SURVIVAL_CONFIG.dangerBase + Math.max(0, level - 1) * SURVIVAL_CONFIG.dangerPerHeroLevel
    + Math.max(0, Number(realmDanger) || 0) * SURVIVAL_CONFIG.dangerPerRealm
    + Math.max(0, Number(minutes) || 0) * SURVIVAL_CONFIG.dangerPerMinute;
}
export function survivalEliteChance(minutes) {
  return Math.min(SURVIVAL_CONFIG.eliteChanceMax, SURVIVAL_CONFIG.eliteChanceBase + Math.max(0, Number(minutes) || 0) * SURVIVAL_CONFIG.eliteChancePerMinute);
}

function aliveCount(game) { return game.enemies.reduce((n, e) => n + (!e.dead ? 1 : 0), 0); }

export const survivalMethods = {
  updateSurvivalRealm(run) {
    const world = this.dungeon, player = this.player;
    if (!world?.isOpenWorld || !player) return;
    const realm = world.realm(Math.floor(player.x / TS), Math.floor(player.y / TS));
    if (!run.currentRealmId) { run.currentRealmId = realm.id; return; }
    if (run.currentRealmId === realm.id) return;
    run.currentRealmId = realm.id;
    const multiplier = survivalRealmMultiplier(realm.danger).toFixed(1).replace('.', ',');
    this.realmTransition = { name: realm.name, accent: realm.accent, t: 2.5, max: 2.5 };
    this.ui.banner(realm.name, `Perigo ${realm.danger} · Recompensas ×${multiplier}`); this.sound.play('teleport');
  },
  guardianForRealm(id) { return REALM_BOSSES[id] || null; },
  activateSanctuary(shrine) {
    const run = this.survivalRun, player = this.player;
    if (this.mode !== 'survival' || !run || !shrine || run.sanctuaries[shrine.id]) return false;
    if (shrine.id !== 'crossroads' && !run.guardiansDefeated[shrine.id]) {
      if (this.survivalGuardian && !this.survivalGuardian.dead) { this.toast('Derrote o Guardião ativo antes de despertar outro.', 'warn'); return false; }
      return this.spawnSurvivalGuardian(shrine);
    }
    run.sanctuaries[shrine.id] = true; player.hp = Math.min(player.maxHp, player.hp + Math.ceil(player.maxHp * .45)); player.mp = Math.min(player.maxMp, player.mp + Math.ceil(player.maxMp * .45));
    player.st.poison = 0; player.st.slow = 0; this.sound.play('levelup'); this.spawnFx(shrine.x, shrine.y, '#ffe39b'); this.shake(3);
    this.toast(`Santuário de ${shrine.name.replace('Santuário de ', '')} ativado: vida e mana restauradas.`, 'good'); this.save('survival-sanctuary', true); return true;
  },
  // Guardião do reino: chefe próprio (realm-bosses.js) numa arena selada em volta do santuário
  spawnSurvivalGuardian(shrine) {
    const run = this.survivalRun, spec = REALM_BOSSES[shrine.id]; if (!spec || !run) return false;
    const realm = this.dungeon.realm(Math.floor(shrine.x / TS), Math.floor(shrine.y / TS));
    const arena = { x: shrine.x, y: shrine.y, r: ARENA_RADIUS };
    const boss = new RealmBoss(this, shrine.id, shrine.x + 90, shrine.y, survivalDanger(this.player.level, realm.danger, survivalMinutes(run)), arena);
    const spot = this.findSpotAround(boss.x, boss.y, 13); if (spot) { boss.x = spot.x; boss.y = spot.y; }
    // só a luta importa agora: os monstros comuns por perto voltam para os covis
    for (const e of this.enemies) if (!e.dead && dist(e.x, e.y, arena.x, arena.y) < arena.r + 60) this.despawnSurvivalEnemy(e);
    this.enemies.push(boss); this.survivalGuardian = boss; this.interactable = null;
    this.spawnHazard({ type: 'arena', x: arena.x, y: arena.y, r: arena.r, boss, color: spec.aura, t: 2 });
    this.ui.bossBar(boss); this.sound.play('boss'); this.shake(8); this.spawnFx(boss.x, boss.y, spec.aura);
    this.toast(spec.intro, 'boss'); this.save('survival-guardian', true); return true;
  },
  defeatSurvivalGuardian(boss) {
    const run = this.survivalRun, id = boss.guardianRealm; if (!run || !id) return;
    run.guardiansDefeated[id] = true; if (this.survivalGuardian === boss) this.survivalGuardian = null;
    this.hazards = this.hazards.filter(h => h.type !== 'arena');
    for (const e of this.enemies) if (e.summoned && !e.dead) { e.dead = true; this.spawnFx(e.x, e.y, boss.def.aura); }
    this.projectiles = this.projectiles.filter(pr => pr.owner !== 'e');
    this.ui.bossBar(null); this.shake(12); this.explosionFx(boss.x, boss.y, 110, boss.def.aura); this.ui.banner('Guardião derrotado', boss.name);
    if (id === 'earth') this.splitGolem(boss);
    this.toast(`O Santuário de ${this.dungeon.realm(Math.floor(boss.arena.x / TS), Math.floor(boss.arena.y / TS)).name} pode ser ativado.`, 'good'); this.save('survival-guardian', true);
  },
  // liga os poderes do reino a uma criatura do mapa aberto e troca o projétil comum pelo do elemento
  applyRealmKit(enemy, realmId) {
    if (!REALM_KITS[realmId]) return;
    enemy.kit = REALM_KITS[realmId]; enemy.shotKind = SHOT_BY_REALM[realmId];
  },
  dressCreature(enemy, realmId, creature) {
    enemy.def = { ...enemy.def, sprite: creature.sprite, name: creature.name, eliteName: creature.eliteName };
    enemy.name = enemy.elite ? creature.eliteName : creature.name; enemy.element = null; enemy.survivalRealmId = realmId; enemy.lavaImmune = realmId === 'fire';
  },
  // lacaio chamado pelo Guardião: criatura do reino, sem poderes próprios
  spawnRealmMinion(realmId, x, y, boss) {
    const s = this.findSpotAround(x, y, 14); if (!s || !CREATURES[realmId]) return null;
    const e = new Enemy(this, pick(['goblin', 'spider']), s.x, s.y, Math.max(1, boss.danger - 1), false, realmId);
    this.dressCreature(e, realmId, pick(CREATURES[realmId])); e.shotKind = SHOT_BY_REALM[realmId];
    e.summoned = true; e.alerted = true; e.active = true; e.xp = Math.round(e.xp * 0.4); e.noLoot = true;
    this.enemies.push(e); this.spawnFx(s.x, s.y, boss.def.aura); return e;
  },
  spawnMiniGolem(x, y, parent, summoned = false) {
    const s = this.findSpotAround(x, y, 9); if (!s) return null;
    const e = new Enemy(this, 'goblin', s.x, s.y, Math.max(1, (parent.danger || 1) - 1), false, 'earth');
    this.dressCreature(e, 'earth', { sprite: 'earthClay', name: 'Golem Pequeno', eliteName: 'Golem Pequeno' });
    e.mini = true; e.scale = 0.58; e.r = 8; e.maxHp = Math.max(1, Math.round(e.maxHp * 0.45)); e.hp = e.maxHp; e.dmg *= 0.6; e.xp = Math.max(1, Math.round(e.xp * 0.3));
    e.summoned = summoned; e.alerted = true; e.active = true; this.enemies.push(e); return e;
  },
  splitGolem(golem) {
    this.dust(golem.x, golem.y, 18, '#8a7a6a'); this.sound.play('quake');
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; this.spawnMiniGolem(golem.x + Math.cos(a) * 22, golem.y + Math.sin(a) * 22, golem); }
  },
  updateSurvival(dt) {
    const run = this.survivalRun;
    if (this.mode !== 'survival' || this.state !== 'play' || !run || run.ended || this.player.dead) return;
    run.elapsed += dt; run.activeElapsed += dt; run.campTimer += dt; this.updateSurvivalRealm(run);
    if (run.campTimer >= SURVIVAL_CONFIG.campTickSeconds) { run.campTimer = 0; this.updateSurvivalCamps(run); }
    run.score = survivalScore(run);
  },
  updateSurvivalCamps(run) {
    const world = this.dungeon, p = this.player; if (!world?.camps?.length || !p) return;
    const ptx = Math.floor(p.x / TS), pty = Math.floor(p.y / TS);   // o mapa de fluxo já foi atualizado em Game.update
    let active = 0;
    const fighting = this.survivalGuardian && !this.survivalGuardian.dead;   // durante a luta com o Guardião nenhum covil gera monstros
    world.camps.forEach((camp, index) => {
      const state = run.camps[index] || (run.camps[index] = { active: false, found: false, slots: Array.from({ length: camp.size }, () => ({ enemy: null, readyAt: 0 })) });
      for (const slot of state.slots) {
        if (!slot.enemy) continue;
        if (slot.enemy.dead) { slot.readyAt = slot.enemy.despawned ? 0 : run.elapsed + SURVIVAL_CONFIG.campRespawnSeconds; slot.enemy = null; continue; }
        if (dist(slot.enemy.x, slot.enemy.y, p.x, p.y) / TS > SURVIVAL_CONFIG.campDespawnTiles) { this.despawnSurvivalEnemy(slot.enemy); slot.enemy = null; }
      }
      const straight = Math.hypot(camp.tx - ptx, camp.ty - pty);
      const flow = world.flow[world.idx(camp.tx, camp.ty)];
      const reachable = flow >= 0 && flow <= SURVIVAL_CONFIG.campActivatePath;
      if (straight > SURVIVAL_CONFIG.campDespawnTiles) state.active = false;
      if (!state.active && straight <= SURVIVAL_CONFIG.campActivateTiles && reachable) { state.active = true; if (!state.found) { state.found = true; run.campsFound++; } }
      if (!state.active) return;
      active++;
      if (fighting) return;
      for (const slot of state.slots) {
        if (slot.enemy || slot.readyAt > run.elapsed || aliveCount(this) >= SURVIVAL_CONFIG.maxEnemies) continue;
        const enemy = this.spawnCampEnemy(camp); if (enemy) { slot.enemy = enemy; slot.readyAt = 0; } else break;
      }
    });
    run.activeCamps = active;
  },
  spawnCampEnemy(camp) {
    const world = this.dungeon, p = this.player, run = this.survivalRun; if (!world || !p || aliveCount(this) >= SURVIVAL_CONFIG.maxEnemies) return null;
    const candidates = [];
    for (let y = camp.ty - SURVIVAL_CONFIG.campRadius; y <= camp.ty + SURVIVAL_CONFIG.campRadius; y++) for (let x = camp.tx - SURVIVAL_CONFIG.campRadius; x <= camp.tx + SURVIVAL_CONFIG.campRadius; x++) {
      if (Math.hypot(x - camp.tx, y - camp.ty) > SURVIVAL_CONFIG.campRadius || !world.walkableFor(x, y) || Math.hypot(x - p.x / TS, y - p.y / TS) < SURVIVAL_CONFIG.campMinPlayerTiles) continue;
      const sx = (x + .5) * TS, sy = (y + .5) * TS;
      if (this.enemies.some(e => !e.dead && dist(e.x, e.y, sx, sy) <= TS * 1.1) || world.collides(sx, sy, 15)) continue;
      candidates.push({ x: sx, y: sy });
    }
    if (!candidates.length) return null;
    const spot = candidates[Math.floor(Math.random() * candidates.length)], danger = survivalDanger(p.level, camp.danger, survivalMinutes(run));
    const pool = ENEMIES_BY_THREAT[Math.max(1, Math.min(5, Math.ceil(danger)))], type = pool[Math.floor(Math.random() * pool.length)];
    const element = camp.realmId === 'crossroads' ? null : camp.realmId, elite = Math.random() < survivalEliteChance(survivalMinutes(run));
    const enemy = new Enemy(this, type, spot.x, spot.y, danger, elite, element);
    if (element) {
      const creature = pick(CREATURES[element]); this.dressCreature(enemy, element, creature); this.applyRealmKit(enemy, element);
      if (creature.sprite === 'earthClay') enemy.onDeath = () => this.splitGolem(enemy);
    }
    enemy.survivalCampId = camp.id; enemy.survivalRealmId = camp.realmId; enemy.survivalRealmDanger = camp.danger; enemy.home = { x: camp.x, y: camp.y }; enemy.active = true; enemy.champion = false; enemy.survivalSpawnFlow = world.flow[world.idx(camp.tx, camp.ty)];
    this.enemies.push(enemy); run.spawned = (run.spawned || 0) + 1; this.spawnFx(enemy.x, enemy.y, (world.realm(camp.tx, camp.ty).accent)); return enemy;
  },
  despawnSurvivalEnemy(enemy) { if (!enemy || enemy.dead) return; enemy.dead = true; enemy.despawned = true; enemy.hp = 0; enemy.alpha = 0; enemy.active = false; },
  finishSurvival() {
    if (this.mode !== 'survival' || !this.survivalRun || this.survivalRun.ended) return false;
    const run = this.survivalRun; run.ended = true; run.score = survivalScore(run);
    const old = this.progress.survival || { bestScore: 0, bestTime: 0, bestKills: 0, bestWave: 0, runs: 0 };
    const record = { bestScore: Math.max(old.bestScore || 0, run.score), bestTime: Math.max(old.bestTime || 0, Math.floor(run.elapsed)), bestKills: Math.max(old.bestKills || 0, run.kills || 0), bestWave: old.bestWave || 0, runs: (old.runs || 0) + 1 };
    this.progress.survival = record; this.lastSurvival = { elapsed: Math.floor(run.elapsed), activeElapsed: Math.floor(run.activeElapsed), campsFound: run.campsFound, kills: run.kills, score: run.score, spawned: run.spawned || 0, by: this.killedBy || 'as trevas', record };
    this.state = 'dead'; this.paused = false; this.modal = null; this.interactable = null; this.survivalGuardian = null; this.ui.bossBar(null); this.ui.closeModal(true); this.ui.showSurvivalResults(this.lastSurvival); this.save('survival-result', true); return true;
  },
};
