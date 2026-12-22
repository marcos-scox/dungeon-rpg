/**
 * Dados das 15 Ultimates (cinco por classe) e das formas de descoberta.
 */
// source: como a Ultimate é conquistada (ver progression/ultimate-discovery.js). A raça não importa; a classe, sim.
export const ULTIMATES = {
  // ---------------------------------------------------------------- Cavaleiro
  relentless: { cls: 'warrior', source: 'fragments', name: 'Modo Implacável', cost: 45, cd: 90, dur: 10, dmgUp: 0.5, dr: 0.35, regen: 0.025, desc: 'Fúria por 10 s: +50% de dano, −35% de dano recebido e 2,5% da vida máxima por segundo.' },
  last_bastion: { cls: 'warrior', source: 'secret', name: 'Último Bastião', cost: 45, cd: 90, dur: 6, dr: 0.7, heal: 0.35, desc: 'Muralha de luz por 6 s: −70% de dano recebido, nenhum empurrão e recupera 35% da vida.' },
  blade_judgement: { cls: 'warrior', source: 'trial', name: 'Julgamento da Lâmina', cost: 45, cd: 75, mult: 8, r: 200, hit: 'em grande área', desc: 'Uma espada colossal cai do céu sobre os inimigos à frente.' },
  colossal_charge: { cls: 'warrior', source: 'relic', name: 'Investida Colossal', cost: 40, cd: 60, mult: 6, hit: 'em quem estiver no caminho', desc: 'Avança como um aríete, invulnerável durante a corrida, atravessando e atordoando os inimigos.' },
  guardian_wrath: { cls: 'warrior', source: 'abyss', name: 'Ira do Guardião', cost: 45, cd: 75, mult: 3.5, r: 230, stun: 2.5, dur: 6, dr: 0.4, hit: 'ao redor', desc: 'Onda de energia que atordoa por 2,5 s e reduz em 40% o dano recebido por 6 s.' },
  // ---------------------------------------------------------------- Mago
  drain_circle: { cls: 'mage', source: 'fragments', name: 'Círculo de Drenagem', cost: 85, cd: 80, mult: 0.8, r: 150, range: 340, dur: 7, tick: 0.5, heal: 0.2, healCap: 0.02, hit: 'a cada 0,5 s', desc: 'Círculo no chão por 7 s que suga a vida dos inimigos e passa parte dela para você.' },
  meteor_rain: { cls: 'mage', source: 'relic', name: 'Chuva de Meteoros', cost: 95, cd: 85, mult: 2, r: 190, blast: 80, range: 380, count: 12, dur: 3, hit: 'por meteoro (12)', desc: 'Doze meteoros caem em uma grande área e deixam os inimigos em chamas.' },
  arcane_collapse: { cls: 'mage', source: 'trial', name: 'Colapso Arcano', cost: 95, cd: 80, mult: 8.5, r: 230, stun: 1, hit: 'ao redor', desc: 'A magia em volta se comprime e explode, atordoando por 1 s.' },
  dimensional_abyss: { cls: 'mage', source: 'abyss', name: 'Abismo Dimensional', cost: 90, cd: 85, mult: 0.75, r: 200, range: 360, dur: 5, tick: 0.4, hit: 'a cada 0,4 s', desc: 'Rasga uma fenda por 5 s que puxa os inimigos e os fere sem parar.' },
  elemental_avatar: { cls: 'mage', source: 'secret', name: 'Avatar Elemental', cost: 85, cd: 100, dur: 12, dmgUp: 0.35, desc: 'Transforma você por 12 s: +35% de dano e as magias alternam entre fogo (queima), gelo (lentidão) e raio (atordoa).' },
  // ---------------------------------------------------------------- Arqueiro
  arrow_storm: { cls: 'archer', source: 'fragments', name: 'Tempestade de Flechas', cost: 50, cd: 70, mult: 0.9, waves: 10, arrows: 14, dur: 2, hit: 'por flecha', desc: 'Gira por 2 s disparando 140 flechas em todas as direções.' },
  extermination_rain: { cls: 'archer', source: 'relic', name: 'Chuva do Extermínio', cost: 55, cd: 85, mult: 0.55, r: 190, range: 400, dur: 4, tick: 0.2, hit: 'por impacto', desc: 'O céu escurece: uma quantidade enorme de flechas cai sobre a área escolhida por 4 s.' },
  horizon_shot: { cls: 'archer', source: 'trial', name: 'Disparo do Horizonte', cost: 50, cd: 70, mult: 9, hit: 'em linha', desc: 'Uma única flecha de luz que atravessa todos os inimigos em linha reta.' },
  phantom_hunter: { cls: 'archer', source: 'abyss', name: 'Caçador Fantasma', cost: 50, cd: 90, dur: 10, echo: 0.45, copies: 2, desc: 'Duas cópias espectrais repetem por 10 s todos os seus disparos com 45% do dano.' },
  perfect_execution: { cls: 'archer', source: 'secret', name: 'Execução Perfeita', cost: 55, cd: 80, mult: 4, range: 480, max: 8, hit: 'por flecha (8)', desc: 'Marca até 8 inimigos e dispara uma flecha certeira para cada marca.' },
};

for (const id in ULTIMATES) { ULTIMATES[id].id = id; ULTIMATES[id].icon = 'ul_' + id; }

export const ultimatesOf = cls => Object.keys(ULTIMATES).filter(id => ULTIMATES[id].cls === cls);

// O sistema de Ultimates é exclusivo do modo Masmorras: tanto a descoberta quanto o uso.
export const ultimateAllowedIn = mode => mode !== 'survival';

export const FRAGMENTS_NEEDED = 8;

export const TRIAL_WAVES = 3;

// formas de descoberta: nome curto, dica exibida enquanto a Ultimate não foi encontrada e texto da conquista
export const ULTIMATE_SOURCES = {
  relic: { name: 'Relíquia perdida', hint: ctx => `Uma relíquia repousa em alguma sala de ${ctx.relicDungeon}.`, via: 'relíquia encontrada na exploração' },
  secret: { name: 'Sala secreta', hint: () => 'Um pergaminho foi escondido atrás das paredes rachadas. Procure salas secretas.', via: 'pergaminho de uma sala secreta' },
  fragments: { name: 'Fragmentos', hint: ctx => `Campeões das masmorras carregam fragmentos (${ctx.fragments}/${FRAGMENTS_NEEDED}).`, via: 'fragmentos reunidos' },
  trial: { name: 'Provação', hint: () => `Um selo despertou no covil de cada chefe. Vença ${TRIAL_WAVES} ondas para romper um deles.`, via: 'provação vencida' },
  abyss: { name: 'Recompensa do Abismo', hint: () => 'Derrote um chefe do Abismo Eterno.', via: 'recompensa de um chefe do Abismo' },
};

export const defaultUltimateProgress = () => ({ found: [], fragments: 0, misses: 0, announced: false });
