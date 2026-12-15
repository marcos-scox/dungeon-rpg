/**
 * Rotinas do Modo Sobrevivência: ondas, spawn por distância de fluxo e placar.
 */
import { Enemy } from '../combat/enemies.js';
import { dist } from '../core/utils.js';
import { TS } from '../dungeon/tiles.js';
import { SURVIVAL_CONFIG } from './world-data.js';

const ENEMIES_BY_THREAT = {
  1: ['goblin', 'spider'],
  2: ['goblin', 'spider', 'skeleton'],
  3: ['spider', 'skeleton', 'orc'],
  4: ['skeleton', 'orc', 'demon'],
  5: ['orc', 'demon', 'knight'],
};

export function survivalScore(run) {
  return Math.max(0, Math.floor(run.activeElapsed || 0) + (run.kills || 0) * 25 + Math.max(0, (run.wave || 0) - 1) * 100);
}

export function survivalDanger(heroLevel, realmDanger, wave) {
  const level = Math.max(1, Number(heroLevel) || 1);
  return SURVIVAL_CONFIG.dangerBase
    + Math.max(0, level - 1) * SURVIVAL_CONFIG.dangerPerHeroLevel
    + Math.max(0, Number(realmDanger) || 0) * SURVIVAL_CONFIG.dangerPerRealm
    + Math.max(0, (Number(wave) || 1) - 1) * SURVIVAL_CONFIG.dangerPerWave;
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
    if (distance < SURVIVAL_CONFIG.spawnMinPath || distance > SURVIVAL_CONFIG.spawnMaxPath || !world.walkable(x, y)) continue;
    const sx = (x + 0.5) * TS, sy = (y + 0.5) * TS;
    if (!world.collides(sx, sy, 15)) out.push({ x: sx, y: sy, tx: x, ty: y, distance });
  }
  return out;
}

export const survivalMethods = {
  updateSurvival(dt) {
    const run = this.survivalRun;
    if (this.mode !== 'survival' || this.state !== 'play' || !run || run.ended || this.player.dead) return;
    run.elapsed += dt;
    if (run.prepRemaining > 0) {
      run.prepRemaining = Math.max(0, run.prepRemaining - dt);
      if (run.prepRemaining === 0) {
        run.wave = 1; run.spawnTimer = 1.2;
        this.toast('A preparação terminou. A primeira onda se aproxima!', 'warn');
        this.save('survival-wave', true);
      }
      run.score = survivalScore(run);
      return;
    }
    run.activeElapsed += dt;
    const wave = Math.floor(run.activeElapsed / SURVIVAL_CONFIG.waveSeconds) + 1;
    if (wave > run.wave) {
      run.wave = wave;
      this.toast(`Onda ${wave} — os inimigos estão mais fortes.`, 'warn');
      this.save('survival-wave', true);
    }
    run.spawnTimer -= dt;
    if (run.spawnTimer <= 0) {
      const alive = this.enemies.reduce((n, enemy) => n + (!enemy.dead ? 1 : 0), 0);
      if (alive >= SURVIVAL_CONFIG.maxEnemies) run.spawnTimer = 0.5;
      else {
        const spawned = this.spawnSurvivalEnemy();
        run.spawnTimer = spawned ? Math.max(SURVIVAL_CONFIG.minSpawnInterval, SURVIVAL_CONFIG.spawnInterval - (run.wave - 1) * 0.1) : 1;
      }
    }
    run.score = survivalScore(run);
  },

  spawnSurvivalEnemy() {
    const world = this.dungeon, player = this.player, run = this.survivalRun;
    if (!world || !world.isOpenWorld || !player || !run || run.ended) return false;
    const tx = Math.floor(player.x / TS), ty = Math.floor(player.y / TS);
    world.computeFlow(tx, ty);
    const candidates = collectSurvivalSpawnCandidates(world, player.x, player.y);
    if (!candidates.length) return false;
    const alive = this.enemies.filter(enemy => !enemy.dead);
    for (let i = 0; i < Math.min(80, candidates.length); i++) {
      const candidate = candidates.splice(Math.floor(Math.random() * candidates.length), 1)[0];
      if (alive.some(enemy => dist(enemy.x, enemy.y, candidate.x, candidate.y) < TS * 2.3)) continue;
      const realm = world.realm(candidate.tx, candidate.ty);
      const danger = survivalDanger(player.level, realm.danger, run.wave);
      // A faixa escolhe um arquétipo disponível; o perigo passado ao inimigo não tem teto.
      const tier = Math.max(1, Math.min(5, Math.ceil(danger)));
      const pool = ENEMIES_BY_THREAT[tier];
      const type = pool[Math.floor(Math.random() * pool.length)];
      const eliteChance = Math.min(0.25, 0.03 + Math.max(0, run.wave - 1) * 0.02);
      const enemy = new Enemy(this, type, candidate.x, candidate.y, danger, Math.random() < eliteChance);
      enemy.survivalSpawnFlow = candidate.distance;
      enemy.active = true;
      this.enemies.push(enemy);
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
    this.lastSurvival = { elapsed: Math.floor(run.elapsed), activeElapsed: Math.floor(run.activeElapsed), wave: run.wave, kills: run.kills, score: run.score, spawned: run.spawned || 0, by: this.killedBy || 'as trevas', record };
    this.state = 'dead'; this.paused = false; this.modal = null; this.interactable = null;
    this.ui.closeModal(true); this.ui.showSurvivalResults(this.lastSurvival);
    this.save('survival-result', true);
    return true;
  },
};
