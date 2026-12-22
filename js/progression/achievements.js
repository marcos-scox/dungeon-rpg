/**
 * Missões e conquistas (sem recompensas) e verificação de progresso.
 */
import { BOSSES } from '../combat/bosses.js';
import { DUNGEONS } from '../dungeon/dungeons.js';
import { SLOTS } from '../inventory/items.js';

// ---------------------------------------------------------------- missões e conquistas (sem recompensas: não alteram o balanceamento)
export const hasRarity = (p, r) => p.bag.items.some(i => i.rarity >= r && i.kind === 'equip') || SLOTS.some(s => p.equip[s] && p.equip[s].rarity >= r);

export const QUESTS = [0, 1, 2, 3, 4].map(i => ({
  id: 'purify_' + i, name: 'Purificar: ' + DUNGEONS[i].name, desc: `Derrote ${BOSSES[DUNGEONS[i].boss].name.replace(/^O /, 'o ')} no último andar.`,
  available: g => g.progress.unlocked >= i, done: g => !!g.progress.bosses[i],
})).concat([{
  id: 'abyss_10', name: 'Desafio do Abismo Eterno', desc: 'Alcance o andar 10 do Abismo Eterno.',
  available: g => g.progress.unlocked >= 5, done: g => g.progress.endlessBest >= 10, prog: g => `${Math.min(10, g.progress.endlessBest)}/10`,
}]);

export const ACHIEVEMENTS = [
  { id: 'first_blood', name: 'Primeiro Sangue', desc: 'Derrote seu primeiro inimigo.', test: g => g.stats.kills >= 1 },
  { id: 'slayer_100', name: 'Ceifador', desc: 'Derrote 100 inimigos.', test: g => g.stats.kills >= 100 },
  { id: 'slayer_500', name: 'Flagelo das Trevas', desc: 'Derrote 500 inimigos.', test: g => g.stats.kills >= 500 },
  { id: 'champions_10', name: 'Caçador de Campeões', desc: 'Derrote 10 inimigos Campeões.', test: g => g.stats.elites >= 10 },
  { id: 'first_boss', name: 'Regicida', desc: 'Derrote seu primeiro chefe.', test: g => g.stats.bosses >= 1 || g.progress.bosses.some(Boolean) },
  { id: 'liberator', name: 'Libertador de Umbra', desc: 'Derrote os cinco chefes das masmorras.', test: g => g.progress.bosses.every(Boolean) },
  { id: 'level_10', name: 'Veterano', desc: 'Alcance o nível 10.', test: g => g.player.level >= 10 },
  { id: 'level_20', name: 'Lenda Viva', desc: 'Alcance o nível 20.', test: g => g.player.level >= 20 },
  { id: 'chests_25', name: 'Saqueador', desc: 'Abra 25 baús.', test: g => g.stats.chests >= 25 },
  { id: 'gold_1000', name: 'Tesouro do Dragão', desc: 'Tenha 1.000 de ouro de uma só vez.', test: g => g.player.gold >= 1000 },
  { id: 'legendary', name: 'Relíquia Lendária', desc: 'Possua um equipamento lendário.', test: g => hasRarity(g.player, 4) },
  { id: 'full_gear', name: 'Armado até os Dentes', desc: 'Ocupe os cinco espaços de equipamento.', test: g => SLOTS.every(s => g.player.equip[s]) },
  { id: 'explorer', name: 'Cartógrafo', desc: 'Explore 95% de um andar.', test: g => g.state === 'play' && !!g.dungeon && g.dungeon.exploredPct() >= 0.95 },
  { id: 'abyss_10', name: 'Abismo Sem Fim', desc: 'Alcance o andar 10 do Abismo Eterno.', test: g => g.progress.endlessBest >= 10 },
  { id: 'ultimate_1', name: 'Poder Desperto', desc: 'Descubra sua primeira Ultimate.', test: g => g.progress.ultimates.found.length >= 1 },
  { id: 'ultimate_all', name: 'Mestre das Ultimates', desc: 'Descubra as cinco Ultimates da sua classe.', test: g => g.progress.ultimates.found.length >= 5 },
  { id: 'secret_1', name: 'Olhos Atentos', desc: 'Encontre uma passagem secreta.', test: g => (g.stats.secrets || 0) >= 1 },
  { id: 'phoenix', name: 'Fênix', desc: 'Volte a explorar depois de cair em combate.', test: g => g.stats.deaths >= 1 && g.state === 'play' },
];

export const ACH_BY_ID = Object.fromEntries(ACHIEVEMENTS.map(a => [a.id, a]));

export const QUEST_BY_ID = Object.fromEntries(QUESTS.map(q => [q.id, q]));

// métodos de Game definidos neste módulo (instalados na classe com mixin())
export const progressionMethods = {
  // missões e conquistas: avaliadas em eventos e a cada segundo; não dão recompensas
  checkProgress(silent) {
    const r = { changed: false, ach: 0, quests: 0 };
    if (!this.player) return r;
    const now = Date.now();
    for (const q of QUESTS) {
      let st = this.quests[q.id];
      if (!st && q.available(this)) { st = this.quests[q.id] = { state: 'active', startedAt: now }; r.changed = true; if (!silent) this.toast('Nova missão: ' + q.name, 'good'); }
      if (st && st.state === 'active' && q.done(this)) { st.state = 'done'; st.doneAt = now; r.changed = true; r.quests++; if (!silent) this.toast('Missão concluída: ' + q.name, 'good'); }
    }
    const have = new Set(this.achievements.map(a => a.id));
    for (const a of ACHIEVEMENTS) {
      if (have.has(a.id)) continue;
      let ok = false; try { ok = !!a.test(this); } catch (e) { ok = false; }
      if (ok) { this.achievements.push({ id: a.id, at: now }); r.changed = true; r.ach++; if (!silent) this.toast('★ Conquista desbloqueada: ' + a.name, 'boss'); }
    }
    if (!silent && (r.ach || r.quests)) this.sound.play('rare');
    return r;
  },
};
