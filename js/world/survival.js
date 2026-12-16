/**
 * Rotinas do Modo Sobrevivência: ondas, spawn por distância de fluxo e placar.
 */
import { Enemy } from '../combat/enemies.js';
import { Boss } from '../combat/bosses.js';
import { abilityFor } from '../combat/enemy-abilities.js';
import { dist } from '../core/utils.js';
import { TS } from '../dungeon/tiles.js';
import { SURVIVAL_CONFIG, survivalRealmMultiplier } from './world-data.js';

const ENEMIES_BY_THREAT = {
  1: ['goblin', 'spider'],
  2: ['goblin', 'spider', 'skeleton'],
  3: ['spider', 'skeleton', 'orc'],
  4: ['skeleton', 'orc', 'demon'],
  5: ['orc', 'demon', 'knight'],
};
const ELEMENTAL_LABELS = { air: 'Aéreo', water: 'Maré', earth: 'Rúnico', fire: 'Ígneo' };
const CREATURES = {
  air: [{ sprite: 'airScout', name: 'Harpia das Correntes', eliteName: 'Harpia Anciã' }, { sprite: 'airFalcon', name: 'Falcão de Nuvem', eliteName: 'Falcão Tempestuoso' }, { sprite: 'airSylph', name: 'Sílfide Cortante', eliteName: 'Sílfide Celeste' }, { sprite: 'airBat', name: 'Morcego do Vácuo', eliteName: 'Morcego Astral' }],
  water: [{ sprite: 'waterJelly', name: 'Espírito da Maré', eliteName: 'Espírito Abissal' }, { sprite: 'waterCoral', name: 'Medusa de Coral', eliteName: 'Medusa Imperial' }, { sprite: 'waterEel', name: 'Enguia Rúnica', eliteName: 'Enguia Leviatã' }, { sprite: 'waterDrowned', name: 'Náufrago das Profundezas', eliteName: 'Náufrago Abissal' }],
  earth: [{ sprite: 'earthClay', name: 'Golem de Pedra', eliteName: 'Colosso Rúnico' }, { sprite: 'earthBeetle', name: 'Besouro de Granito', eliteName: 'Besouro Titânico' }, { sprite: 'earthObsidian', name: 'Guardião de Barro', eliteName: 'Guardião de Obsidiana' }, { sprite: 'earthFossil', name: 'Mímico Fóssil', eliteName: 'Mímico Ancestral' }],
  fire: [{ sprite: 'fireSalamander', name: 'Salamandra Ígnea', eliteName: 'Salamandra Magmática' }, { sprite: 'fireHound', name: 'Cão de Cinzas', eliteName: 'Cão Vulcânico' }, { sprite: 'fireSerpent', name: 'Serpente de Brasa', eliteName: 'Serpente Solar' }, { sprite: 'fireLarva', name: 'Larva de Magma', eliteName: 'Larva Primordial' }],
};
const GUARDIANS = {
  air: { name: 'Aeral, a Harpia do Vendaval', sprite: 'harpy', base: 'demon', patterns: ['ring', 'aimed', 'spiral', 'leap'], shot: 'efire' },
  water: { name: 'Náyade, Espírito da Maré', sprite: 'tideSpirit', base: 'skeleton', patterns: ['ring', 'aimed', 'shockwave', 'summon:spider'], shot: 'web' },
  earth: { name: 'Gor-Mol, o Golem de Pedra', sprite: 'stoneGolem', base: 'orc', patterns: ['slam', 'shockwave', 'charge', 'summon:orc'], shot: 'rock' },
  fire: { name: 'Ssar, a Salamandra de Magma', sprite: 'salamander', base: 'demon', patterns: ['meteors', 'spiral', 'teleport', 'dash'], shot: 'efire' },
};

export function survivalScore(run) {
  const killScore = Number.isFinite(run.killScore) ? run.killScore : (run.kills || 0) * SURVIVAL_CONFIG.scorePerKill;
  return Math.max(0, Math.floor(run.activeElapsed || 0) + Math.floor(killScore) + Math.max(0, (run.wave || 0) - 1) * 100);
}

export function survivalDanger(heroLevel, realmDanger, wave) {
  const level = Math.max(1, Number(heroLevel) || 1);
  return SURVIVAL_CONFIG.dangerBase
    + Math.max(0, level - 1) * SURVIVAL_CONFIG.dangerPerHeroLevel
    + Math.max(0, Number(realmDanger) || 0) * SURVIVAL_CONFIG.dangerPerRealm
    + Math.max(0, (Number(wave) || 1) - 1) * SURVIVAL_CONFIG.dangerPerWave;
}

export function survivalWaveCount(wave) {
  const level = Math.max(1, Math.floor(Number(wave) || 1));
  return SURVIVAL_CONFIG.waveBaseEnemies + (level - 1) * SURVIVAL_CONFIG.waveEnemiesPerWave;
}

// Usa a mesma matriz de BFS do movimento dos inimigos; tiles atrás de rios/obstáculos
// recebem -1 e nunca entram na lista, ainda que estejam geometricamente próximos.
export function collectSurvivalSpawnCandidates(world, px, py) {
  const tx = Math.floor(px / TS), ty = Math.floor(py / TS);
  const radius = Math.floor(SURVIVAL_CONFIG.flowWindow / 2);
  const x0 = Math.max(0, tx - radius), x1 = Math.min(world.W - 1, tx + radius);
  const y0 = Math.max(0, ty - radius), y1 = Math.min(world.H - 1, ty + radius);
  const out = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const distance = world.flow[world.idx(x, y)];
    if (distance < SURVIVAL_CONFIG.spawnMinPath || distance > SURVIVAL_CONFIG.spawnMaxPath || !world.walkable(x, y) || world.isLavaTile(x, y)) continue;
    const sx = (x + 0.5) * TS, sy = (y + 0.5) * TS;
    if (!world.collides(sx, sy, 15)) out.push({ x: sx, y: sy, tx: x, ty: y, distance });
  }
  return out;
}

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
    this.ui.banner(realm.name, `Perigo ${realm.danger} · Recompensas ×${multiplier}`);
    this.sound.play('teleport');
  },

  guardianForRealm(id) { return GUARDIANS[id] || null; },

  activateSanctuary(shrine) {
    const run = this.survivalRun, player = this.player;
    if (this.mode !== 'survival' || !run || !shrine || run.sanctuaries[shrine.id]) return false;
    if (shrine.id !== 'crossroads' && !run.guardiansDefeated[shrine.id]) {
      if (this.survivalGuardian && !this.survivalGuardian.dead) { this.toast('Derrote o Guardião ativo antes de despertar outro.', 'warn'); return false; }
      return this.spawnSurvivalGuardian(shrine);
    }
    run.sanctuaries[shrine.id] = true;
    player.hp = Math.min(player.maxHp, player.hp + Math.ceil(player.maxHp * .45));
    player.mp = Math.min(player.maxMp, player.mp + Math.ceil(player.maxMp * .45));
    player.st.poison = 0; player.st.slow = 0;
    this.sound.play('levelup'); this.spawnFx(shrine.x, shrine.y, '#ffe39b'); this.shake(3);
    this.toast(`Santuário de ${shrine.name.replace('Santuário de ', '')} ativado: vida e mana restauradas.`, 'good');
    this.save('survival-sanctuary', true);
    return true;
  },

  spawnSurvivalGuardian(shrine) {
    const run = this.survivalRun, spec = GUARDIANS[shrine.id];
    if (!spec || !run || this.enemies.filter(e => !e.dead).length >= SURVIVAL_CONFIG.maxEnemies) {
      this.toast('O campo está cheio; derrote inimigos antes de invocar o Guardião.', 'warn'); return false;
    }
    const realm = this.dungeon.realm(Math.floor(shrine.x / TS), Math.floor(shrine.y / TS));
    const danger = survivalDanger(this.player.level, realm.danger, Math.max(1, run.wave || 1));
    const enemy = new Enemy(this, spec.base, shrine.x + 58, shrine.y, danger, true, null);
    enemy.def = { ...enemy.def, sprite: spec.sprite, name: spec.name, eliteName: spec.name, patterns: spec.patterns, shot: spec.shot, pref: 140 };
    enemy.name = spec.name; enemy.type = 'guardian-' + shrine.id; enemy.element = null;
    enemy.isGuardian = true; enemy.isBoss = false; enemy.guardianRealm = shrine.id; enemy.maxHp = Math.round(enemy.maxHp * 3.2); enemy.hp = enemy.maxHp;
    enemy.dmg = Math.round(enemy.dmg * 1.35); enemy.armor += 6; enemy.scale *= 1.35; enemy.r *= 1.25;
    enemy.awake = false; enemy.phase2 = false; enemy.patT = 1.2; enemy.patI = 0; enemy.act = null; enemy.contactT = 0;
    enemy.room = { x: 2, y: 2, w: this.dungeon.W - 4, h: this.dungeon.H - 4, doors: [] };
    enemy.inRoom = (x, y, margin = 0) => x > enemy.room.x * TS + margin * TS && x < (enemy.room.x + enemy.room.w) * TS - margin * TS && y > enemy.room.y * TS + margin * TS && y < (enemy.room.y + enemy.room.h) * TS - margin * TS;
    enemy.clampRoom = () => { enemy.x = Math.max(TS * 2, Math.min((this.dungeon.W - 2) * TS, enemy.x)); enemy.y = Math.max(TS * 2, Math.min((this.dungeon.H - 2) * TS, enemy.y)); };
    enemy.pattern = name => Boss.prototype.pattern.call(enemy, name);
    enemy.doCharge = (...args) => Boss.prototype.doCharge.call(enemy, ...args);
    enemy.guardianUpdate = dt => this.updateSurvivalGuardian(enemy, dt);
    enemy.xp = Math.round(enemy.xp * 4); enemy.alerted = true; enemy.active = true; enemy.noLoot = false;
    const spot = this.findSpotAround(enemy.x, enemy.y, enemy.r); if (spot) { enemy.x = spot.x; enemy.y = spot.y; enemy.home = { ...spot }; }
    this.enemies.push(enemy); this.survivalGuardian = enemy; this.interactable = null;
    this.ui.bossBar(enemy); this.sound.play('boss'); this.shake(6); this.spawnFx(enemy.x, enemy.y, realm.accent);
    this.toast(`${spec.name} protege o santuário!`, 'boss'); this.save('survival-guardian', true);
    return true;
  },

  updateSurvivalGuardian(enemy, dt) {
    const p = this.player; if (enemy.dead || p.dead) return;
    if (!enemy.awake) { if (dist(enemy.x, enemy.y, p.x, p.y) < 330 && this.dungeon.los(enemy.x, enemy.y, p.x, p.y)) { enemy.awake = true; this.ui.bossBar(enemy); this.sound.play('boss'); this.toast(enemy.name + ' desperta!', 'boss'); } else return; }
    if (!enemy.phase2 && enemy.hp < enemy.maxHp * .5) { enemy.phase2 = true; enemy.speed *= 1.2; this.sound.play('boss'); this.shake(10); this.toast(enemy.name + ' entra em fúria!', 'boss'); }
    if (enemy.act) { enemy.act.t -= dt; if (enemy.act.fn) enemy.act.fn(dt, enemy.act); if (enemy.act.t <= 0 && enemy.act === enemy.act) { const a = enemy.act; enemy.act = null; if (a.end) a.end(); } return; }
    const d = dist(enemy.x, enemy.y, p.x, p.y); if (d > 170) enemy.chase(dt, enemy.speed, p); else enemy.strafeMove(dt, enemy.speed * .45, p);
    enemy.patT -= dt; if (enemy.patT <= 0) { const P = enemy.def.patterns || ['ring']; enemy.pattern(P[enemy.patI++ % P.length]); enemy.patT = (enemy.phase2 ? .9 : 1.5); }
  },
  defeatSurvivalGuardian(enemy) {
    const run = this.survivalRun, id = enemy.guardianRealm;
    if (!run || !id) return;
    run.guardiansDefeated[id] = true;
    if (this.survivalGuardian === enemy) this.survivalGuardian = null;
    this.ui.bossBar(null); this.shake(9); this.explosionFx(enemy.x, enemy.y, 80, '#ffe39b');
    this.toast(`Guardião derrotado. O Santuário de ${this.dungeon.realm(Math.floor(enemy.x / TS), Math.floor(enemy.y / TS)).name} pode ser ativado.`, 'good');
    this.save('survival-guardian', true);
  },

  startSurvivalWave(wave) {
    const run = this.survivalRun;
    if (!run || run.ended) return false;
    run.wave = Math.max(1, Math.floor(wave));
    run.phase = 'wave';
    run.phaseRemaining = SURVIVAL_CONFIG.waveSeconds;
    run.intermissionRemaining = 0;
    run.waveCount = survivalWaveCount(run.wave);
    run.waveSpawned = 0;
    run.spawnTimer = 0.8;
    run.championWave = run.wave % SURVIVAL_CONFIG.championEveryWaves === 0;
    run.championSpawned = false;
    this.toast(run.championWave ? `Onda ${run.wave} — Campeões à frente!` : `Onda ${run.wave} — ${run.waveCount} inimigos.`, 'warn');
    this.save('survival-wave', true);
    return true;
  },

  beginSurvivalIntermission(timedOut = false) {
    const run = this.survivalRun;
    if (!run || run.phase !== 'wave') return false;
    run.phase = 'intermission';
    run.phaseRemaining = 0;
    run.intermissionRemaining = SURVIVAL_CONFIG.waveIntermissionSeconds;
    run.spawnTimer = 0;
    this.toast(timedOut ? `Tempo da onda ${run.wave} esgotado. A próxima onda começa em breve.` : `Onda ${run.wave} eliminada. Prepare-se para a próxima.`, timedOut ? 'warn' : 'good');
    this.save('survival-wave', true);
    return true;
  },

  updateSurvival(dt) {
    const run = this.survivalRun;
    if (this.mode !== 'survival' || this.state !== 'play' || !run || run.ended || this.player.dead) return;
    run.elapsed += dt;
    this.updateSurvivalRealm(run);

    if (run.phase === 'preparation') {
      run.prepRemaining = Math.max(0, run.prepRemaining - dt);
      if (run.prepRemaining === 0) this.startSurvivalWave(1);
      run.score = survivalScore(run);
      return;
    }

    run.activeElapsed += dt;
    if (run.phase === 'intermission') {
      run.intermissionRemaining = Math.max(0, run.intermissionRemaining - dt);
      if (run.intermissionRemaining === 0) this.startSurvivalWave(run.wave + 1);
      run.score = survivalScore(run);
      return;
    }
    if (run.phase !== 'wave') return;

    run.phaseRemaining = Math.max(0, run.phaseRemaining - dt);
    const aliveInWave = this.enemies.reduce((count, enemy) => count + (!enemy.dead && enemy.survivalWave === run.wave ? 1 : 0), 0);
    if (run.phaseRemaining === 0) {
      let expired = 0;
      for (const enemy of this.enemies) {
        if (!enemy.dead && enemy.survivalWave === run.wave) { enemy.dead = true; enemy.hp = 0; enemy.alpha = 0; expired++; }
      }
      run.expired = (run.expired || 0) + expired;
      this.beginSurvivalIntermission(true);
    } else if (run.waveSpawned >= run.waveCount && aliveInWave === 0) {
      this.beginSurvivalIntermission(false);
    } else if (run.waveSpawned < run.waveCount) {
      run.spawnTimer -= dt;
      if (run.spawnTimer <= 0) {
        const alive = this.enemies.reduce((count, enemy) => count + (!enemy.dead ? 1 : 0), 0);
        if (alive >= SURVIVAL_CONFIG.maxEnemies) run.spawnTimer = 0.5;
        else {
          const spawned = this.spawnSurvivalEnemy();
          run.spawnTimer = spawned ? Math.max(SURVIVAL_CONFIG.minSpawnInterval, SURVIVAL_CONFIG.spawnInterval - (run.wave - 1) * 0.08) : 1;
        }
      }
    }
    run.score = survivalScore(run);
  },

  spawnSurvivalEnemy() {
    const world = this.dungeon, player = this.player, run = this.survivalRun;
    if (!world || !world.isOpenWorld || !player || !run || run.ended || (run.phase && run.phase !== 'wave') || (run.phase === 'wave' && run.waveSpawned >= run.waveCount)) return false;
    const alive = this.enemies.reduce((count, enemy) => count + (!enemy.dead ? 1 : 0), 0);
    if (alive >= SURVIVAL_CONFIG.maxEnemies) return false;
    const tx = Math.floor(player.x / TS), ty = Math.floor(player.y / TS);
    world.computeFlow(tx, ty);
    const candidates = collectSurvivalSpawnCandidates(world, player.x, player.y);
    if (!candidates.length) return false;
    for (let i = 0; i < Math.min(80, candidates.length); i++) {
      const candidate = candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0];
      if (this.enemies.some(enemy => !enemy.dead && dist(enemy.x, enemy.y, candidate.x, candidate.y) < TS * 2.3)) continue;
      const realm = world.realm(candidate.tx, candidate.ty);
      const danger = survivalDanger(player.level, realm.danger, run.wave);
      const tier = Math.max(1, Math.min(5, Math.ceil(danger)));
      const pool = ENEMIES_BY_THREAT[tier];
      const type = pool[Math.floor(Math.random() * pool.length)];
      const champion = !!run.championWave && !run.championSpawned;
      const eliteChance = run.championWave ? 0.16 : Math.min(0.25, 0.03 + Math.max(0, run.wave - 1) * 0.02);
      const elite = champion || Math.random() < eliteChance;
      const element = realm.id === 'crossroads' ? null : realm.id;
      const enemy = new Enemy(this, type, candidate.x, candidate.y, danger, elite, element);
      if (element && CREATURES[element]) {
        const creature = CREATURES[element][Math.floor(Math.random() * CREATURES[element].length)];
        enemy.survivalCreature = creature.name; enemy.survivalAbility = abilityFor(element, run.waveSpawned + Math.floor(Math.random() * 4));
        enemy.def = { ...enemy.def, sprite: creature.sprite, name: creature.name, eliteName: creature.eliteName };
        enemy.name = elite ? creature.eliteName : creature.name;
        enemy.element = null;
      } else if (element) enemy.name = `${ELEMENTAL_LABELS[element]} ${enemy.name}`;
      enemy.survivalWave = run.wave || 1;
      enemy.survivalRealmId = realm.id;
      enemy.survivalRealmDanger = realm.danger;
      enemy.champion = champion;
      enemy.survivalSpawnFlow = candidate.distance;
      enemy.active = true;
      this.enemies.push(enemy);
      if (champion) run.championSpawned = true;
      if (run.phase === 'wave') run.waveSpawned++;
      run.spawned = (run.spawned || 0) + 1;
      return enemy;
    }
    return false;
  },

  finishSurvival() {
    if (this.mode !== 'survival' || !this.survivalRun || this.survivalRun.ended) return false;
    const run = this.survivalRun;
    run.ended = true; run.score = survivalScore(run);
    const old = this.progress.survival || { bestScore: 0, bestTime: 0, bestKills: 0, bestWave: 0, runs: 0 };
    const record = {
      bestScore: Math.max(old.bestScore || 0, run.score),
      bestTime: Math.max(old.bestTime || 0, Math.floor(run.elapsed)),
      bestKills: Math.max(old.bestKills || 0, run.kills || 0),
      bestWave: Math.max(old.bestWave || 0, run.wave || 0),
      runs: (old.runs || 0) + 1,
    };
    this.progress.survival = record;
    this.lastSurvival = { elapsed: Math.floor(run.elapsed), activeElapsed: Math.floor(run.activeElapsed), wave: run.wave, kills: run.kills, score: run.score, spawned: run.spawned || 0, expired: run.expired || 0, by: this.killedBy || 'as trevas', record };
    this.state = 'dead'; this.paused = false; this.modal = null; this.interactable = null;
    this.survivalGuardian = null; this.ui.bossBar(null);
    this.ui.closeModal(true); this.ui.showSurvivalResults(this.lastSurvival);
    this.save('survival-result', true);
    return true;
  },
};
